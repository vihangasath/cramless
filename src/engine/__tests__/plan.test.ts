import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { generatePlan } from "../generate";
import { checkInvariants, checkReplanFrozen } from "../invariants";
import { applyCheckIns, replan } from "../replan";
import { studyParts, studyWindow } from "../calendar";
import { addDays, localParts, toIso } from "../time";
import { fixtureInput } from "@/lib/fixture";
import type { CheckIn, PlanDocument, StanceT } from "@/schemas";
import { baseProfile, exam, mod } from "./helpers";
import type { EngineInput } from "../types";

const stances: Array<"ace" | "solid" | "pass" | "drop-if-needed"> = ["ace", "solid", "pass", "drop-if-needed"];
const types = ["theory", "math", "programming", "mixed", "memorization", "practical"] as const;

const inputArb = fc
  .record({
    n: fc.integer({ min: 1, max: 12 }),
    mods: fc.array(
      fc.record({
        credits: fc.integer({ min: 0, max: 4 }), cov: fc.integer({ min: 0, max: 10 }), diff: fc.integer({ min: 0, max: 10 }),
        st: fc.constantFrom(...stances), type: fc.constantFrom(...types), lect: fc.integer({ min: 4, max: 20 }),
        papers: fc.integer({ min: 0, max: 5 }), day: fc.integer({ min: 1, max: 60 }), pm: fc.boolean(), hrs: fc.integer({ min: 1, max: 3 }),
      }),
      { minLength: 12, maxLength: 12 },
    ),
    normal: fc.integer({ min: 2, max: 12 }), crunchExtra: fc.integer({ min: 0, max: 2 }),
    style: fc.constantFrom("pomodoro-25-5", "deep-50-10", "ultradian-90-20" as const),
    chrono: fc.constantFrom("morning", "neutral", "evening" as const),
    // early bird, night owl studying past midnight, a bit past midnight
    hours: fc.constantFrom(["06:30", "23:00"], ["09:00", "02:00"], ["08:00", "00:30"]),
    lectures: fc.boolean(), // weekday lectures push study into the evening / past midnight
  })
  .map(({ n, mods, normal, crunchExtra, style, chrono, hours, lectures }): EngineInput => {
    const profile = baseProfile({
      normalMaxHours: normal, crunchMaxHours: Math.min(13, normal + crunchExtra), blockStyle: style as never, chronotype: chrono as never,
      wakeTime: hours[0], sleepTime: hours[1],
      commitments: lectures ? [{ id: "lec", label: "Lectures", weekdays: [1, 2, 3, 4, 5], start: "09:00", end: "17:00" }] : [],
    });
    const used = new Set<string>();
    const modules = [];
    const exams = [];
    for (let i = 0; i < n; i++) {
      const g = mods[i];
      const m = mod(i + 1, { credits: g.credits, coverage: g.cov, difficulty: g.diff, stance: g.st as StanceT, type: g.type, size: { lectureCount: g.lect, pastPapersAvailable: g.papers } });
      let day = g.day;
      let slot = g.pm ? "13:00" : "09:00";
      while (used.has(`${day}${slot}`)) { slot = slot === "09:00" ? "13:00" : "09:00"; if (used.has(`${day}${slot}`)) day++; }
      used.add(`${day}${slot}`);
      modules.push(m);
      exams.push(exam(m, addDays(profile.planStart, day), slot, g.hrs));
    }
    return { profile, modules, exams, now: toIso(profile.planStart, 480, profile.timezone) };
  });

describe("engine invariants (property tests)", () => {
  it("hold on random inputs", () => {
    fc.assert(
      fc.property(inputArb, (input) => {
        const plan = generatePlan(input);
        const v = checkInvariants(input, plan);
        if (v.length) throw new Error(JSON.stringify(v.slice(0, 3)));
        return true;
      }),
      { numRuns: 300, seed: process.env.SEED ? Number(process.env.SEED) : undefined },
    );
  });
  it("is deterministic", () => {
    fc.assert(fc.property(inputArb, (input) => { expect(generatePlan(input)).toEqual(generatePlan(input)); }), { numRuns: 40 });
  });
  it("more daily capacity never reduces a module's scheduled hours by much", () => {
    fc.assert(
      fc.property(inputArb, (input) => {
        const a = generatePlan(input);
        const b = generatePlan({ ...input, profile: { ...input.profile, normalMaxHours: Math.min(12, input.profile.normalMaxHours + 2), crunchMaxHours: Math.min(13, input.profile.crunchMaxHours + 2) } });
        const sum = (p: typeof a) => p.modules.reduce((x, m) => x + m.scheduledHours, 0);
        return sum(b) + 3 >= sum(a); // allow rounding noise from placement
      }),
      { numRuns: 60 },
    );
  });
});

/** A random moment in the plan, random check-ins on past sessions and on a few future ones, maybe a sick day. */
const replanArb = fc.record({
  input: inputArb,
  dayFrac: fc.double({ min: 0, max: 1, noNaN: true }),
  minute: fc.integer({ min: 6 * 60, max: 26 * 60 }), // up to 02:00 the next morning
  past: fc.array(fc.integer({ min: 0, max: 4 }), { minLength: 1, maxLength: 20 }), // 0 none · 1 done · 2 partial · 3 skipped · 4 done+low understanding
  ahead: fc.array(fc.integer({ min: 0, max: 400 }), { maxLength: 4 }), // future sessions checked in early
  sick: fc.boolean(),
});

describe("replan (property tests)", () => {
  it("never moves frozen sessions, never breaks the rules, never duplicates a session", () => {
    fc.assert(
      fc.property(replanArb, ({ input, dayFrac, minute, past, ahead, sick }) => {
        const plan = generatePlan(input);
        if (!plan.days.length) return true;
        const tz = input.profile.timezone;
        const date = plan.days[Math.min(plan.days.length - 1, Math.floor(dayFrac * plan.days.length))].date;
        const now = toIso(date, minute, tz);
        const blocks = plan.days.flatMap((d) => d.blocks).filter((b) => b.type !== "buffer");
        const checkIns: CheckIn[] = [];
        blocks.filter((b) => b.end <= now).forEach((b, i) => {
          const k = past[i % past.length];
          if (k === 0) return;
          const status = k === 3 ? "skipped" : k === 2 ? "partial" : "done";
          checkIns.push({ blockId: b.id, at: now, status, completedFraction: k === 3 ? 0 : k === 2 ? 0.5 : 1, understanding: k === 4 ? 1 : undefined });
        });
        const future = blocks.filter((b) => b.start > now);
        for (const [j, n] of ahead.entries()) {
          if (!future.length) break;
          const b = future[n % future.length];
          if (!checkIns.some((c) => c.blockId === b.id)) checkIns.push({ blockId: b.id, at: now, status: j % 2 ? "skipped" : "done", completedFraction: j % 2 ? 0 : 1 });
        }
        const before = applyCheckIns(plan, checkIns);
        const doc: PlanDocument = { schemaVersion: 1, profile: input.profile, modules: input.modules, exams: input.exams, plan: before, checkIns, closedDates: [], history: [] };
        const { plan: next } = replan(doc, now, { closeToday: sick });

        // the same `from` replan uses
        const sp = studyParts(now, input.profile);
        let from = { date: sp.date, minute: Math.ceil(sp.minute / 15) * 15 };
        if (from.minute >= studyWindow(input.profile).e) from = { date: addDays(sp.date, 1), minute: 0 };
        const problems = [
          ...checkReplanFrozen(before, next, now),
          ...checkInvariants({ ...input, now, from, closedDates: sick ? [localParts(now, tz).date] : [] }, next, { replan: true }),
        ];
        const ids = next.days.flatMap((d) => d.blocks.map((b) => b.id));
        if (new Set(ids).size !== ids.length) problems.push({ rule: 0, message: "duplicate block id" });
        const dates = next.days.map((d) => d.date);
        if (new Set(dates).size !== dates.length || dates.some((d, i) => i > 0 && d < dates[i - 1])) problems.push({ rule: 0, message: "days out of order" });
        if (problems.length) throw new Error(`${now}: ${JSON.stringify(problems.slice(0, 3))}`);
        return true;
      }),
      { numRuns: 200, seed: process.env.SEED ? Number(process.env.SEED) : undefined },
    );
  });
});

describe("golden fixture: UoM B23S5, IT student", () => {
  const input = fixtureInput();
  const plan = generatePlan(input);
  const idOf = (code: string) => input.modules.find((m) => m.code === code)!.id;
  const dayOf = (date: string) => plan.days.find((d) => d.date === date)!;
  const revOn = (date: string, code: string) => dayOf(date).blocks.some((b) => b.moduleId === idOf(code) && b.type === "final-revision");

  it("passes every invariant and is fast", () => {
    expect(checkInvariants(input, plan, { minDays: 3 })).toEqual([]);
    const t = performance.now(); generatePlan(input); expect(performance.now() - t).toBeLessThan(300);
  });
  it("places final revision where the docs say", () => {
    expect(revOn("2026-12-27", "CM3311")).toBe(true);
    expect(revOn("2026-12-29", "IN3510")).toBe(true);
    expect(revOn("2026-12-31", "IS3610")).toBe(true);
    expect(revOn("2027-01-03", "CM3211")).toBe(true);
    expect(revOn("2027-01-06", "IN3101")).toBe(true);
    expect(revOn("2027-01-07", "IN3210")).toBe(true); // back-to-back: evening after the previous exam
    expect(revOn("2027-01-10", "IN3111")).toBe(true);
    expect(revOn("2027-01-11", "CM3131")).toBe(true);
    expect(revOn("2027-01-13", "IN3700")).toBe(true);
  });
  it("adds a light morning review before the 1 Jan afternoon exam", () => {
    const morning = dayOf("2027-01-01").blocks.filter((b) => b.moduleId === idOf("IS3610") && b.type === "review");
    expect(morning.length).toBeGreaterThan(0);
    expect(morning.every((b) => b.end.slice(11, 16) <= "13:00")).toBe(true);
  });
  it("never studies a module after its exam starts", () => {
    expect(checkInvariants(input, plan).filter((v) => v.rule === 2)).toEqual([]);
  });
  it("limits daily hours: ≤ 10 h always, ≤ 8 h outside the crunch window, rest day on 13 & 20 Dec", () => {
    const hours = (d: (typeof plan.days)[number]) => d.blocks.reduce((a, b) => a + (new Date(b.end).getTime() - new Date(b.start).getTime()) / 3.6e6, 0);
    for (const d of plan.days) {
      expect(hours(d)).toBeLessThanOrEqual(10.01);
      if (d.date < "2026-12-21") expect(hours(d)).toBeLessThanOrEqual(8.01);
    }
    expect(dayOf("2026-12-13").kind).toBe("rest-half");
    expect(dayOf("2026-12-20").kind).toBe("rest-half");
    expect(hours(dayOf("2026-12-13"))).toBeLessThanOrEqual(4.01);
    expect(dayOf("2026-12-27").kind).toBe("final-revision");
  });
  it("covers each module on ≥3 days (first exam module on ≥8)", () => {
    for (const s of plan.modules) expect(s.distinctDays).toBeGreaterThanOrEqual(3);
    expect(plan.modules.find((s) => s.moduleId === idOf("CM3311"))!.distinctDays).toBeGreaterThanOrEqual(8);
  });
  it("pre-loads the 11–14 Jan cluster", () => {
    for (const code of ["IN3111", "CM3131", "IN3700"]) {
      const id = idOf(code);
      const need = plan.modules.find((s) => s.moduleId === id)!.needHours;
      const done = plan.days.filter((d) => d.date <= "2027-01-10").flatMap((d) => d.blocks).filter((b) => b.moduleId === id && b.type !== "final-revision")
        .reduce((a, b) => a + (new Date(b.end).getTime() - new Date(b.start).getTime()) / 3.6e6, 0);
      expect(done).toBeGreaterThanOrEqual(need * 0.7 - 0.5);
    }
  });
  it("keeps 60 min before and 2 h after every exam free of study", () => {
    const blocks = plan.days.flatMap((d) => d.blocks);
    for (const e of input.exams) {
      const s = new Date(e.start).getTime() - 3600000, en = new Date(e.end).getTime() + 7200000;
      for (const b of blocks) expect(new Date(b.start).getTime() < en && new Date(b.end).getTime() > s).toBe(false);
    }
  });
  it("reports triage when capacity is short", () => {
    const tight = generatePlan(fixtureInput({ normalMaxHours: 3, crunchMaxHours: 3 }));
    expect(tight.health.status).toBe("over-capacity");
    expect(tight.triage.length).toBeGreaterThan(0);
  });
});

describe("replan", () => {
  const input = fixtureInput();
  const plan = generatePlan(input);
  const doc: PlanDocument = { schemaVersion: 1, profile: input.profile, modules: input.modules, exams: input.exams, plan, checkIns: [], closedDates: [], history: [] };
  const now = toIso("2026-12-10", 12 * 60, "Asia/Colombo");

  it("keeps past blocks identical and changes nothing material without check-ins", () => {
    const { plan: next } = replan(doc, now);
    expect(checkReplanFrozen(plan, next, now)).toEqual([]);
    const v = checkInvariants({ ...input, now, from: { date: "2026-12-10", minute: 720 } }, next, { replan: true });
    expect(v).toEqual([]);
  });
  it("adds work back after skipped sessions and still never moves the past", () => {
    const past = plan.days.filter((d) => d.date <= "2026-12-10").flatMap((d) => d.blocks).filter((b) => b.moduleId && b.end < now);
    const checkIns = past.slice(0, 8).map((b) => ({ blockId: b.id, at: now, status: "skipped" as const, completedFraction: 0 }));
    const { plan: next, diff } = replan({ ...doc, checkIns }, now);
    expect(checkReplanFrozen(plan, next, now)).toEqual([]);
    expect(diff.added.length + diff.moved.length).toBeGreaterThan(0);
  });
  it("sick day clears today and shifts the plan", () => {
    const { plan: next } = replan(doc, toIso("2026-12-10", 8 * 60, "Asia/Colombo"), { closeToday: true });
    const today = next.days.find((d) => d.date === "2026-12-10")!;
    expect(today.blocks.filter((b) => !b.locked && b.start > toIso("2026-12-10", 8 * 60, "Asia/Colombo"))).toEqual([]);
  });
});
