import { describe, expect, it } from "vitest";
import { generatePlan } from "../generate";
import { checkInvariants, checkReplanFrozen } from "../invariants";
import { applyCheckIns, replan } from "../replan";
import { sleepHours, studyParts, studyWindow } from "../calendar";
import { addDays, localParts, toIso } from "../time";
import { fixtureInput } from "@/lib/fixture";
import type { Block, PlanDocument } from "@/schemas";

const tz = "Asia/Colombo";
const mins = (b: Block) => (new Date(b.end).getTime() - new Date(b.start).getTime()) / 60000;
const isRevision = (b: Block) => b.type === "final-revision" || b.reasons.includes("FINAL_REVISION");

describe("replan during the exam period", () => {
  const input = fixtureInput();
  const plan = generatePlan(input);
  const doc: PlanDocument = { schemaVersion: 1, profile: input.profile, modules: input.modules, exams: input.exams, plan, checkIns: [], closedDates: [], history: [] };

  // every day of the plan, morning / afternoon / evening, with all past sessions checked in (done, then skipped)
  for (const status of ["done", "skipped"] as const) {
    it(`keeps every daily cap and never re-reserves final revision (past sessions ${status})`, () => {
      const problems: string[] = [];
      for (let i = 0; i < 38; i++) {
        const date = addDays(input.profile.planStart, i);
        for (const minute of [10 * 60, 14 * 60 + 30, 18 * 60]) {
          const now = toIso(date, minute, tz);
          const checkIns = plan.days.flatMap((d) => d.blocks).filter((b) => b.moduleId && b.end <= now)
            .map((b) => ({ blockId: b.id, at: now, status, completedFraction: status === "done" ? 1 : 0 }));
          const next = replan({ ...doc, checkIns }, now).plan;
          const v = checkInvariants({ ...input, now, from: { date, minute: Math.ceil(minute / 15) * 15 } }, next, { replan: true });
          problems.push(...v.map((x) => `${date} ${minute}: rule ${x.rule} ${x.message}`));
          const before = plan.days.find((d) => d.date === date)?.blocks.filter(isRevision).reduce((a, b) => a + mins(b), 0) ?? 0;
          const after = next.days.find((d) => d.date === date)?.blocks.filter(isRevision).reduce((a, b) => a + mins(b), 0) ?? 0;
          if (status === "done" && after > before + 1) problems.push(`${date} ${minute}: final revision grew ${before} → ${after} min`);
        }
      }
      expect(problems).toEqual([]);
    });
  }

  it("keeps the exam-day cap after the exam has finished", () => {
    const now = toIso("2027-01-12", 14 * 60 + 30, tz); // CM3131 exam 09:00–12:00 is over
    const next = replan(doc, now).plan;
    const day = next.days.find((d) => d.date === "2027-01-12")!;
    expect(day.blocks.reduce((a, b) => a + mins(b), 0)).toBeLessThanOrEqual(5 * 60);
  });
});

describe("replan keeps sessions checked in ahead of time", () => {
  const input = fixtureInput();
  const plan = generatePlan(input);
  const now = toIso("2026-12-10", 12 * 60, tz);
  const study = (date: string) => plan.days.find((d) => d.date === date)!.blocks.filter((b) => b.moduleId && b.type !== "buffer");
  const early = [...study("2026-12-12").slice(0, 2), study("2026-12-13")[0]];
  const checkIns = early.map((b, i) => ({ blockId: b.id, at: now, status: i < 2 ? ("done" as const) : ("skipped" as const), completedFraction: i < 2 ? 1 : 0 }));
  const before = applyCheckIns(plan, checkIns);
  const doc: PlanDocument = { schemaVersion: 1, profile: input.profile, modules: input.modules, exams: input.exams, plan: before, checkIns, closedDates: [], history: [] };
  const next = replan(doc, now).plan;
  const after = new Map(next.days.flatMap((d) => d.blocks).map((b) => [b.id, b]));

  it("never drops or moves them", () => {
    expect(checkReplanFrozen(before, next, now)).toEqual([]);
    for (const b of early) expect(after.get(b.id)).toMatchObject({ start: b.start, end: b.end, locked: true });
    expect(after.get(early[2].id)?.status).toBe("skipped");
  });
  it("plans around them without overlaps or breaking the rules", () => {
    expect(checkInvariants({ ...input, now, from: { date: "2026-12-10", minute: 720 } }, next, { replan: true })).toEqual([]);
  });
  it("counts work done early, so it isn't planned twice", () => {
    const fresh = replan({ ...doc, plan, checkIns: [] }, now).plan;
    // study time that is done or still to do (a session skipped ahead of time stays visible but isn't study)
    const hours = (p: typeof plan, id: string) =>
      p.days.flatMap((d) => d.blocks).filter((b) => b.moduleId === id && b.status !== "skipped").reduce((a, b) => a + mins(b), 0) / 60;
    const id = early[0].moduleId!;
    expect(hours(next, id)).toBeLessThanOrEqual(hours(fresh, id) + 0.5); // one 25-min unit of rounding
  });
});

describe("bedtime after midnight", () => {
  it("counts sleep across midnight and keeps the 45-min wind-down", () => {
    const p = fixtureInput({ wakeTime: "08:00", sleepTime: "00:30" }).profile;
    expect(sleepHours(p)).toBe(7.5);
    expect(studyWindow(p)).toEqual({ s: 8 * 60 + 30, e: 23 * 60 + 45 });
    // later bedtimes run past midnight: a 01:30 bedtime means the day's last session can end at 00:45
    expect(studyWindow({ ...p, sleepTime: "01:30" }).e).toBe(24 * 60 + 45);
  });
  it("produces a normal plan instead of an empty one", () => {
    const input = fixtureInput({ wakeTime: "08:00", sleepTime: "00:30" });
    const plan = generatePlan(input);
    expect(plan.health.totalCapacityHours).toBeGreaterThan(100);
    expect(checkInvariants(input, plan)).toEqual([]);
  });
  it("plans sessions after midnight for a night owl, on the evening's day", () => {
    // awake 09:00–02:00, lectures all day: most study has to happen in the evening and after midnight
    const input = fixtureInput({
      wakeTime: "09:00", sleepTime: "02:00", chronotype: "evening",
      commitments: [{ id: "lec", label: "Lectures", weekdays: [0, 1, 2, 3, 4, 5, 6], start: "09:30", end: "18:00" }],
    });
    const plan = generatePlan(input);
    expect(checkInvariants(input, plan)).toEqual([]);
    const late = plan.days.flatMap((d) => d.blocks.filter((b) => localParts(b.start, tz).date > d.date).map((b) => ({ d, b })));
    expect(late.length).toBeGreaterThan(0);
    for (const { d, b } of late) {
      expect(localParts(b.start, tz).date).toBe(addDays(d.date, 1)); // the morning right after its day
      expect(b.end <= toIso(d.date, 24 * 60 + 75, tz)).toBe(true); // ends by 01:15, 45 min before bed
    }
    // studyParts maps those moments back to the evening they belong to
    expect(studyParts(late[0].b.start, input.profile).date).toBe(late[0].d.date);
    expect(studyParts(toIso("2026-12-11", 3 * 60, tz), input.profile)).toEqual({ date: "2026-12-11", minute: 180 }); // asleep: own day

    // replanning at 00:20 keeps tonight's remaining sessions on tonight
    const { d, b } = late.find((x) => x.d.date > input.profile.planStart)!;
    const now = new Date(new Date(b.start).getTime() - 10 * 60000).toISOString();
    const doc: PlanDocument = { schemaVersion: 1, profile: input.profile, modules: input.modules, exams: input.exams, plan, checkIns: [], closedDates: [], history: [] };
    const next = replan(doc, now).plan;
    expect(checkReplanFrozen(plan, next, now)).toEqual([]);
    const sp = studyParts(now, input.profile);
    const from = { date: sp.date, minute: Math.ceil(sp.minute / 15) * 15 };
    expect(checkInvariants({ ...input, now, from }, next, { replan: true })).toEqual([]);
    expect(next.days.find((x) => x.date === d.date)!.blocks.some((x) => x.start > now)).toBe(true);
  });
  it("still rejects less than 7 hours of sleep across midnight", () => {
    expect(() => generatePlan(fixtureInput({ wakeTime: "06:00", sleepTime: "00:30" }))).toThrow(/7 hours/);
  });
});
