import { describe, expect, it } from "vitest";
import { generatePlan } from "@/engine/generate";
import { replan } from "@/engine/replan";
import { toIso } from "@/engine/time";
import { fixtureInput } from "@/lib/fixture";
import type { Exam, PlanDocument } from "@/schemas";
import { selectNowState, selectReplanTrigger } from "../selectors";

const tz = "Asia/Colombo";

describe("selectReplanTrigger", () => {
  const input = fixtureInput();
  const plan = generatePlan(input);
  const doc: PlanDocument = { schemaVersion: 1, profile: input.profile, modules: input.modules, exams: input.exams, plan, checkIns: [], closedDates: [], history: [] };
  const now = toIso("2026-12-10", 18 * 60, tz);
  const checkIns = plan.days.flatMap((d) => d.blocks).filter((b) => b.moduleId && b.end <= now)
    .map((b) => ({ blockId: b.id, at: now, status: "skipped" as const, completedFraction: 0 }));
  const ctx = (p = plan, at = now) => ({ plan: p, modules: input.modules, exams: input.exams, checkIns, tz, now: new Date(at) });

  it("asks to replan when sessions were skipped", () => {
    expect(selectReplanTrigger(ctx()).should).toBe(true);
  });
  it("stops asking once the plan has been rebuilt", () => {
    const rebuilt = replan({ ...doc, checkIns }, now).plan;
    expect(selectReplanTrigger(ctx(rebuilt, toIso("2026-12-12", 9 * 60, tz))).should).toBe(false);
  });
});

describe("selectNowState on a two-exam day", () => {
  const input = fixtureInput();
  const [a, b] = input.modules;
  const exams: Exam[] = [
    { id: "am", moduleId: a.id, source: "manual", start: toIso("2026-12-28", 9 * 60, tz), end: toIso("2026-12-28", 12 * 60, tz) },
    { id: "pm", moduleId: b.id, source: "manual", start: toIso("2026-12-28", 14 * 60, tz), end: toIso("2026-12-28", 17 * 60, tz) },
  ];
  const at = (m: number) => selectNowState({ plan: null, modules: input.modules, exams, checkIns: [], tz, now: new Date(toIso("2026-12-28", m, tz)) });

  it("shows the morning exam, then the afternoon one", () => {
    expect(at(8 * 60)).toMatchObject({ kind: "exam", exam: { id: "am" } });
    expect(at(13 * 60)).toMatchObject({ kind: "exam", exam: { id: "pm" } });
    expect(at(18 * 60).kind).not.toBe("exam");
  });
});
