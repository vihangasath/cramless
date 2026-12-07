import { describe, expect, it } from "vitest";
import { generatePlan } from "@/engine";
import { defaultModule, defaultProfile } from "@/lib/defaults";
import { planToIcs } from "@/lib/ics";
import { planToTaskListPdf } from "@/lib/task-list-pdf";
import { buildSampleTimetable } from "@/lib/sample-timetable";
import { examsFromRows, rowsFromExtraction, selectForProgramme } from "@/lib/exams";

function makeSamplePlan() {
  const today = "2026-12-07";
  const res = buildSampleTimetable(today);
  const rows = selectForProgramme(rowsFromExtraction(res), "BSc Computer Science").filter((r) => r.selected);
  const mods = rows.map((r, i) => defaultModule(`m-${i}`, r.code, r.name, i));
  const byCode = new Map(mods.map((m) => [m.code, m.id]));
  const exams = examsFromRows(rows, (r) => byCode.get(r.code)!, "UTC");
  const profile = { ...defaultProfile("UTC"), planStart: today };
  const plan = generatePlan({ profile, modules: mods, exams, checkIns: [], closedDates: [], now: `${today}T09:00:00Z` });
  return { plan, mods, exams };
}

describe("calendar and task-list.pdf exports", () => {
  it("produces a valid iCalendar feed with exams and study sessions", () => {
    const { plan, mods, exams } = makeSamplePlan();
    const ics = planToIcs(plan, mods, exams, "Cramless");
    expect(ics.startsWith("BEGIN:VCALENDAR")).toBe(true);
    expect(ics).toContain("BEGIN:VEVENT");
    expect(ics).toContain("EXAM: CS201");
    expect(ics).toContain("END:VCALENDAR");
  });

  it("produces a valid multi-page PDF 1.4 task-list document", () => {
    const { plan, mods, exams } = makeSamplePlan();
    const bytes = planToTaskListPdf(plan, mods, exams, "Cramless");
    const text = new TextDecoder("latin1").decode(bytes);
    expect(text.startsWith("%PDF-1.4\n")).toBe(true);
    expect(text).toContain("Cramless - Study Task List");
    expect(text).toContain("CS201");
    expect(text).toContain("UPCOMING EXAMS");
    expect(text.trimEnd().endsWith("%%EOF")).toBe(true);
  });
});
