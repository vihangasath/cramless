import type { Exam, ExtractionResult, ExtractedRowT } from "@/schemas";
import { addDays, hhmmToMin, toIso, todayIn } from "@/engine/time";

export interface DraftRow {
  id: string;
  code: string;
  name: string;
  date: string | null;
  start: string | null;
  end: string | null;
  selected: boolean;
  confidence: number;
  issues: string[];
  programmes: { name: string; count: number | null }[];
  elective: boolean;
  source: "extracted" | "manual";
}

export const newRowId = () => `r${Math.random().toString(36).slice(2, 9)}`;
export const blankRow = (): DraftRow => ({ id: newRowId(), code: "", name: "", date: null, start: "09:00", end: "12:00", selected: true, confidence: 1, issues: [], programmes: [], elective: false, source: "manual" });

/** Rows from an extraction result, normalised and flagged (docs/06 §5). */
export function rowsFromExtraction(res: ExtractionResult): DraftRow[] {
  const seen = new Set<string>();
  const out: DraftRow[] = [];
  for (const r of res.rows) {
    const code = (r.courseCode ?? "").trim().toUpperCase();
    const key = `${code}|${r.date}|${r.startTime}`;
    if (code && seen.has(key)) continue;
    seen.add(key);
    out.push({
      id: newRowId(), code, name: (r.courseName ?? "").replace(/\s+/g, " ").trim(), date: r.date, start: r.startTime, end: r.endTime,
      selected: false, confidence: r.confidence, issues: [...r.issues], programmes: r.programmes.map((p) => ({ name: p.name, count: p.studentCount })),
      elective: false, source: "extracted",
    });
  }
  return out;
}

/** Heuristic: oldy/repeat columns are separate options (docs/06 §6.4). */
export const isOldProgramme = (name: string) => /\bold\b|repeat|batch\s*20\d\d/i.test(name);

/** Pre-select rows for a programme; small counts relative to the programme's biggest are electives. */
export function selectForProgramme(rows: DraftRow[], programme: string): DraftRow[] {
  const counts = rows.map((r) => r.programmes.find((p) => p.name === programme)?.count ?? 0);
  const max = Math.max(1, ...counts);
  return rows.map((r, i) => {
    const c = counts[i];
    const has = r.programmes.some((p) => p.name === programme && (p.count ?? 0) > 0);
    const elective = has && c < max * 0.35;
    return { ...r, selected: has && !elective, elective };
  });
}

/** Per-row problems shown as amber outlines (docs/06 §5). */
export function flagRow(r: DraftRow, today: string): string[] {
  const f: string[] = [];
  if (r.confidence < 0.8) f.push("We weren't sure about this row — please check it.");
  if (!r.code || !r.name) f.push("Add the module code and name.");
  if (!r.date) f.push("Add the exam date.");
  else {
    if (r.date < addDays(today, -7) || r.date > addDays(today, 365)) f.push("This date looks far from today.");
    if (new Date(`${r.date}T00:00:00Z`).getUTCDay() === 0) f.push("This is a Sunday — double-check the date.");
  }
  if (!r.start || !r.end) f.push("Add start and end times.");
  else {
    const dur = hhmmToMin(r.end) - hhmmToMin(r.start);
    if (dur <= 0) f.push("The end time is before the start.");
    else if (dur < 60 || dur > 240) f.push("Most exams last 1–4 hours — is this right?");
  }
  return f;
}

/** Selected rows whose times overlap on the same date. Returns pairs of row ids. */
export function findClashes(rows: DraftRow[]): Array<[DraftRow, DraftRow]> {
  const sel = rows.filter((r) => r.selected && r.date && r.start && r.end);
  const out: Array<[DraftRow, DraftRow]> = [];
  for (let i = 0; i < sel.length; i++)
    for (let j = i + 1; j < sel.length; j++) {
      const a = sel[i], b = sel[j];
      if (a.date === b.date && hhmmToMin(a.start!) < hhmmToMin(b.end!) && hhmmToMin(b.start!) < hhmmToMin(a.end!)) out.push([a, b]);
    }
  return out;
}

/** "Is 05/01/2027 the 5th of January or May 1st?" — only when the format is unknown and every day is ≤ 12. */
export function dateAmbiguity(res: ExtractionResult | null, raw?: string[]): string | null {
  if (!res || res.dateFormatDetected !== "unknown") return null;
  const days = res.rows.map((r) => r.date).filter(Boolean) as string[];
  if (!days.length || !days.every((d) => Number(d.slice(8, 10)) <= 12)) return null;
  const sample = days[0];
  void raw;
  return `${sample.slice(8, 10)}/${sample.slice(5, 7)}/${sample.slice(0, 4)}`;
}

/** Swap day and month on every extracted row (used when the user says the format was mm/dd). */
export function swapDayMonth(rows: DraftRow[]): DraftRow[] {
  return rows.map((r) => {
    if (!r.date) return r;
    const [y, m, d] = r.date.split("-");
    return Number(d) <= 12 ? { ...r, date: `${y}-${d}-${m}` } : r;
  });
}

export function examsFromRows(rows: DraftRow[], moduleIdOf: (r: DraftRow) => string, tz: string): Exam[] {
  return rows
    .filter((r) => r.selected && r.date && r.start && r.end)
    .map((r) => ({
      id: `e-${r.id}`, moduleId: moduleIdOf(r), source: r.source, confidence: r.confidence,
      start: toIso(r.date!, hhmmToMin(r.start!), tz), end: toIso(r.date!, hhmmToMin(r.end!), tz),
    }));
}

/**
 * Parse a pasted table (tab / comma / semicolon separated). Columns are detected by content, so
 * "CM3311  Artificial Intelligence  28/12/2026  09:00  12:00" and spreadsheet copies both work.
 */
export function parsePastedTable(text: string, tz: string): { rows: DraftRow[]; skipped: number } {
  const rows: DraftRow[] = [];
  let skipped = 0;
  const today = todayIn(tz);
  const year = Number(today.slice(0, 4));
  for (const line of text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)) {
    const cells = line.split(/\t|;|,|\s{2,}|\s\|\s/).map((c) => c.trim()).filter(Boolean);
    const dateM = /(\d{4})-(\d{2})-(\d{2})|(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/.exec(line);
    const times = [...line.matchAll(/\b(\d{1,2})[:.](\d{2})\s*(am|pm)?\b/gi)].filter((t) => !(dateM && dateM[0].includes(t[0])));
    const codeM = /\b([A-Z]{2,4}\s?\d{3,4}[A-Z]?)\b/.exec(line);
    if (!dateM || times.length < 1 || !codeM) { skipped++; continue; }
    let date: string;
    if (dateM[1]) date = `${dateM[1]}-${dateM[2]}-${dateM[3]}`;
    else {
      const y = dateM[6].length === 2 ? 2000 + Number(dateM[6]) : Number(dateM[6]);
      date = `${y || year}-${dateM[5].padStart(2, "0")}-${dateM[4].padStart(2, "0")}`;
    }
    const toHHmm = (t: RegExpMatchArray) => {
      let h = Number(t[1]);
      if (t[3]?.toLowerCase() === "pm" && h < 12) h += 12;
      if (t[3]?.toLowerCase() === "am" && h === 12) h = 0;
      return `${String(h).padStart(2, "0")}:${t[2]}`;
    };
    const start = toHHmm(times[0]);
    const end = times[1] ? toHHmm(times[1]) : `${String(Math.min(23, Number(start.slice(0, 2)) + 3)).padStart(2, "0")}:${start.slice(3)}`;
    const code = codeM[1].replace(/\s/g, "").toUpperCase();
    const name = cells.find((c) => /[A-Za-z]{3,}/.test(c) && !c.includes(codeM[1]) && !/^\d/.test(c) && !/\d{1,2}[:/.-]\d/.test(c)) ?? cells.filter((c) => c !== codeM[1]).sort((a, b) => b.length - a.length)[0] ?? code;
    rows.push({ id: newRowId(), code, name: name.replace(codeM[1], "").trim() || code, date, start, end, selected: true, confidence: 0.9, issues: [], programmes: [], elective: false, source: "manual" });
  }
  return { rows, skipped };
}

export type { ExtractedRowT };
