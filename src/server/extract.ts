import { createHash } from "node:crypto";
import { ExtractionResultSchema, type ExtractionResult } from "@/schemas";
import { limits } from "@/config/site";
import { sharedGet, sharedPut } from "./shared-cache";
import type { ExtractInput, LlmProvider } from "./llm/provider";

const cache = new Map<string, { at: number; value: ExtractionResult }>();
const MAX_MEMORY_CACHE = 500;

function setMemoryCache(key: string, value: ExtractionResult) {
  const now = Date.now();
  if (cache.size >= MAX_MEMORY_CACHE) {
    for (const [k, v] of cache) if (now - v.at >= limits.cacheTtlMs) cache.delete(k);
    if (cache.size >= MAX_MEMORY_CACHE) {
      const oldest = cache.keys().next().value;
      if (oldest !== undefined) cache.delete(oldest);
    }
  }
  cache.set(key, { at: now, value });
}

export const hashInput = (input: ExtractInput) =>
  createHash("sha256").update(input.kind === "text" ? input.text : input.base64).digest("hex");

function normalizeTime(v: unknown): unknown {
  if (typeof v !== "string") return v;
  const s = v.trim();
  const m = s.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!m) return v;
  const hh = Number(m[1]);
  const mm = Number(m[2]);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return v;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

function normalizeDate(v: unknown): unknown {
  return typeof v === "string" ? v.trim() : v;
}

/** Tolerant pre-coercion for minor LLM formatting slips (e.g. "9:00" instead of "09:00") before strict Zod validation. */
function coerceRawExtraction(raw: unknown): unknown {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return raw;
  const obj = raw as Record<string, unknown>;
  const rawRows = Array.isArray(obj.rows) ? obj.rows : [];
  const rows = rawRows.slice(0, 300).map((entry) => {
    if (!entry || typeof entry !== "object") return entry;
    const r = entry as Record<string, unknown>;
    const conf = typeof r.confidence === "number" && Number.isFinite(r.confidence)
      ? Math.min(1, Math.max(0, r.confidence))
      : 0.7;
    const programmes = Array.isArray(r.programmes)
      ? r.programmes
          .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === "object"))
          .map((p) => ({
            name: typeof p.name === "string" ? p.name.trim() : "",
            studentCount:
              typeof p.studentCount === "number" && Number.isFinite(p.studentCount)
                ? Math.round(p.studentCount)
                : null,
          }))
          .filter((p) => p.name.length > 0)
      : [];
    return {
      date: normalizeDate(r.date),
      startTime: normalizeTime(r.startTime),
      endTime: normalizeTime(r.endTime),
      courseCode: typeof r.courseCode === "string" ? r.courseCode.trim() || null : null,
      courseName: typeof r.courseName === "string" ? r.courseName.trim() || null : null,
      programmes,
      venue: typeof r.venue === "string" ? r.venue.trim() || null : null,
      confidence: conf,
      issues: Array.isArray(r.issues) ? r.issues.filter((x): x is string => typeof x === "string") : [],
    };
  });

  const dateFmt = ["dd/mm/yyyy", "mm/dd/yyyy", "iso", "unknown"].includes(String(obj.dateFormatDetected))
    ? obj.dateFormatDetected
    : "unknown";

  return {
    documentTitle: typeof obj.documentTitle === "string" ? obj.documentTitle : null,
    institution: typeof obj.institution === "string" ? obj.institution : null,
    examPeriodLabel: typeof obj.examPeriodLabel === "string" ? obj.examPeriodLabel : null,
    programmes: Array.isArray(obj.programmes)
      ? obj.programmes.filter((p): p is string => typeof p === "string")
      : [],
    dateFormatDetected: dateFmt,
    timezoneGuess: typeof obj.timezoneGuess === "string" ? obj.timezoneGuess : null,
    rows,
    warnings: Array.isArray(obj.warnings)
      ? obj.warnings.filter((w): w is string => typeof w === "string")
      : [],
  };
}

export function normalise(res: ExtractionResult): ExtractionResult {
  const seen = new Set<string>();
  const rows = res.rows
    .map((r) => ({
      ...r,
      courseCode: r.courseCode ? r.courseCode.replace(/\s+/g, "").toUpperCase() : r.courseCode,
      courseName: r.courseName ? r.courseName.replace(/\s+/g, " ").trim() : r.courseName,
    }))
    .filter((r) => {
      const k = `${r.courseCode}|${r.date}|${r.startTime}`;
      if (r.courseCode && seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  return { ...res, rows };
}

export class ExtractionFailure extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** validate → one repair retry → normalise; cached by input hash in memory and in Supabase (stores only the JSON, never the file). */
export async function extractWithRepair(
  provider: LlmProvider,
  input: ExtractInput,
): Promise<{ result: ExtractionResult; cached: boolean }> {
  const key = hashInput(input);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < limits.cacheTtlMs) return { result: hit.value, cached: true };
  const shared = await sharedGet(key); // someone already uploaded this exact timetable: skip the LLM
  if (shared) {
    setMemoryCache(key, shared);
    return { result: shared, cached: true };
  }
  let raw = await provider.extractTimetable(input);
  let parsed = ExtractionResultSchema.safeParse(coerceRawExtraction(raw));
  if (!parsed.success) {
    raw = await provider.extractTimetable(input, {
      repairErrors: parsed.error.issues
        .slice(0, 12)
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("\n"),
    });
    parsed = ExtractionResultSchema.safeParse(coerceRawExtraction(raw));
  }
  if (!parsed.success || parsed.data.rows.length === 0) throw new ExtractionFailure(422, "couldn't read");
  const result = normalise(parsed.data);
  setMemoryCache(key, result);
  await sharedPut(key, result);
  return { result, cached: false };
}
