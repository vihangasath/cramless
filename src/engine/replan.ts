import type { Block, CheckIn, Plan, PlanDocument } from "@/schemas";
import { studyWindow } from "./calendar";
import { addDays, hashOf, localParts, round15h } from "./time";
import { generatePlan } from "./generate";
import type { EngineInput } from "./types";

export interface PlanDiff {
  moved: Array<{ before: Block; after: Block }>;
  added: Block[];
  removed: Block[];
  triageChanged: Array<{ moduleId: string; fromHours: number; toHours: number }>;
  healthBefore: Plan["health"]["status"];
  healthAfter: Plan["health"]["status"];
}

const minutes = (b: Block) => (new Date(b.end).getTime() - new Date(b.start).getTime()) / 60000;

/** Reflect check-ins on blocks: status + locked (done/partial/skipped blocks never move). */
export function applyCheckIns(plan: Plan, checkIns: CheckIn[]): Plan {
  const latest = new Map<string, CheckIn>();
  for (const c of [...checkIns].sort((a, b) => a.at.localeCompare(b.at))) latest.set(c.blockId, c);
  return {
    ...plan,
    days: plan.days.map((d) => ({
      ...d,
      blocks: d.blocks.map((b) => {
        const c = latest.get(b.id);
        return c ? { ...b, status: c.status, locked: true } : b;
      }),
    })),
  };
}

export function inputFromDoc(doc: PlanDocument, now: string): EngineInput {
  return { profile: doc.profile, modules: doc.modules, exams: doc.exams, checkIns: doc.checkIns, closedDates: doc.closedDates, now };
}

/** Replan from `now`: keep what already happened, rebuild the rest (docs/04 §10). */
export function replan(doc: PlanDocument, now: string, opts: { closeToday?: boolean } = {}): { plan: Plan; diff: PlanDiff } {
  if (!doc.plan) throw new Error("No plan to replan");
  const tz = doc.profile.timezone;
  const win = studyWindow(doc.profile);
  const parts = localParts(now, tz);
  let from = { date: parts.date, minute: Math.min(1440, Math.ceil(parts.minute / 15) * 15) };
  if (from.minute >= win.e) from = { date: addDays(from.date, 1), minute: 0 };

  const old = applyCheckIns(doc.plan, doc.checkIns);
  const closed = [...(doc.closedDates ?? [])];
  if (opts.closeToday && !closed.includes(parts.date)) closed.push(parts.date);

  const credit: Record<string, number> = {};
  const extra: Record<string, number> = {};
  const checkIn = new Map([...doc.checkIns].sort((a, b) => a.at.localeCompare(b.at)).map((c) => [c.blockId, c]));
  for (const b of old.days.flatMap((d) => d.blocks)) {
    const c = checkIn.get(b.id);
    if (!c || !b.moduleId || b.type === "buffer") continue;
    credit[b.moduleId] = (credit[b.moduleId] ?? 0) + (minutes(b) * c.completedFraction) / 60;
    if (c.understanding !== undefined && c.understanding <= 2 && c.status !== "skipped") extra[b.moduleId] = Math.min(2, (extra[b.moduleId] ?? 0) + 0.5);
  }

  const nowMs = new Date(now).getTime();
  const isFrozen = (b: Block) => new Date(b.start).getTime() <= nowMs || b.locked || b.status !== "planned";
  const frozenToday = old.days.filter((d) => d.date === from.date || d.date === parts.date).flatMap((d) => d.blocks).filter(isFrozen).filter((b) => localParts(b.start, tz).date === from.date);

  const input: EngineInput = { ...inputFromDoc(doc, now), closedDates: closed, from, creditHours: credit, extraHours: extra, frozen: frozenToday };
  const fresh = generatePlan(input);

  const keptDays = old.days.filter((d) => d.date < from.date);
  const days = [...keptDays, ...fresh.days];
  const modules = old.modules.map((s) => {
    const upd = fresh.modules.find((m) => m.moduleId === s.moduleId);
    const blocks = days.flatMap((d) => d.blocks).filter((b) => b.moduleId === s.moduleId);
    const dayCount = new Set(days.filter((d) => d.blocks.some((b) => b.moduleId === s.moduleId)).map((d) => d.date)).size;
    return { ...s, scheduledHours: round15h(blocks.reduce((a, b) => a + minutes(b), 0) / 60), distinctDays: dayCount, triaged: upd ? upd.triaged : s.triaged };
  });
  const plan: Plan = { ...fresh, days, modules, id: `plan-${hashOf([fresh.inputsHash, now])}` };

  // diff of the not-yet-happened part
  const future = (p: Plan) => p.days.flatMap((d) => d.blocks).filter((b) => b.type !== "buffer" && !isFrozen(b) && localParts(b.start, tz).date >= from.date);
  const oldF = future(old);
  const newF = future(plan);
  const used = new Set<string>();
  const moved: PlanDiff["moved"] = [];
  const removed: Block[] = [];
  const pick = (b: Block, sameDay: boolean) =>
    newF.find((n) => !used.has(n.id) && n.moduleId === b.moduleId && n.type === b.type && (sameDay ? n.start.slice(0, 10) === b.start.slice(0, 10) : true));
  const unmatched: Block[] = [];
  for (const b of oldF) {
    const n = pick(b, true);
    if (n) { used.add(n.id); if (n.start !== b.start) moved.push({ before: b, after: n }); } else unmatched.push(b);
  }
  for (const b of unmatched) {
    const n = pick(b, false);
    if (n) { used.add(n.id); moved.push({ before: b, after: n }); } else removed.push(b);
  }
  const added = newF.filter((n) => !used.has(n.id));
  const triageChanged = fresh.triage
    .filter((t) => { const o = old.triage.find((x) => x.moduleId === t.moduleId); return !o || o.toHours !== t.toHours; })
    .map((t) => ({ moduleId: t.moduleId, fromHours: t.fromHours, toHours: t.toHours }));
  return { plan, diff: { moved, added, removed, triageChanged, healthBefore: old.health.status, healthAfter: plan.health.status } };
}
