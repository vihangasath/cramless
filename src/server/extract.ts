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

export const hashInput = (input: ExtractInput) => createHash("sha256").update(input.kind === "text" ? input.text : input.base64).digest("hex");

export function normalise(res: ExtractionResult): ExtractionResult {
  const seen = new Set<string>();
  const rows = res.rows
    .map((r) => ({ ...r, courseCode: r.courseCode ? r.courseCode.replace(/\s+/g, "").toUpperCase() : r.courseCode, courseName: r.courseName ? r.courseName.replace(/\s+/g, " ").trim() : r.courseName }))
    .filter((r) => { const k = `${r.courseCode}|${r.date}|${r.startTime}`; if (r.courseCode && seen.has(k)) return false; seen.add(k); return true; });
  return { ...res, rows };
}

export class ExtractionFailure extends Error {
  constructor(public status: number, message: string) { super(message); }
}

/** validate → one repair retry → normalise; cached by input hash in memory and in Supabase (stores only the JSON, never the file). */
export async function extractWithRepair(provider: LlmProvider, input: ExtractInput): Promise<{ result: ExtractionResult; cached: boolean }> {
  const key = hashInput(input);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < limits.cacheTtlMs) return { result: hit.value, cached: true };
  const shared = await sharedGet(key); // someone already uploaded this exact timetable: skip the LLM
  if (shared) { setMemoryCache(key, shared); return { result: shared, cached: true }; }
  let raw = await provider.extractTimetable(input);
  let parsed = ExtractionResultSchema.safeParse(raw);
  if (!parsed.success) {
    raw = await provider.extractTimetable(input, { repairErrors: parsed.error.issues.slice(0, 12).map((i) => `${i.path.join(".")}: ${i.message}`).join("\n") });
    parsed = ExtractionResultSchema.safeParse(raw);
  }
  if (!parsed.success || parsed.data.rows.length === 0) throw new ExtractionFailure(422, "couldn't read");
  const result = normalise(parsed.data);
  setMemoryCache(key, result);
  await sharedPut(key, result);
  return { result, cached: false };
}
