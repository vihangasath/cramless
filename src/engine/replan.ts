import type { Block, CheckIn, Plan, PlanDocument } from "@/schemas";
import { studyParts, studyWindow } from "./calendar";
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
  // 00:30 with a 02:00 bedtime is still the previous study day (minute 1470), so tonight's last sessions are kept
  const sp = studyParts(now, doc.profile);
  let from = { date: sp.date, minute: Math.ceil(sp.minute / 15) * 15 };
  if (from.minute >= win.e) from = { date: addDays(sp.date, 1), minute: 0 };

  const old = applyCheckIns(doc.plan, doc.checkIns);
  // the day a block belongs to (a session after midnight belongs to the evening before)
  const dayOf = new Map(old.days.flatMap((d) => d.blocks.map((b) => [b.id, d.date] as const)));
  const blockDay = (b: Block) => dayOf.get(b.id) ?? studyParts(b.start, doc.profile).date;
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
  // started before now (one starting exactly now hasn't started), checked in, or pinned
  const isFrozen = (b: Block) => new Date(b.start).getTime() < nowMs || b.locked || b.status !== "planned";
  // everything from the replan start onwards that must stay put: started already, or checked in / pinned —
  // including sessions on later days that were checked in ahead of time (rule 10)
  const frozen = old.days.flatMap((d) => d.blocks).filter(isFrozen).filter((b) => blockDay(b) >= from.date);

  const input: EngineInput = { ...inputFromDoc(doc, now), closedDates: closed, from, creditHours: credit, extraHours: extra, frozen };
  const fresh = generatePlan(input);

  const keptDays = old.days.filter((d) => d.date < from.date);
  const days = [...keptDays, ...fresh.days];
  // safety net for rule 10: a frozen block the fresh plan has no day for (e.g. nothing left to plan after the
  // last exam) keeps its old day instead of disappearing
  const placed = new Set(fresh.days.flatMap((d) => d.blocks.map((b) => b.id)));
  for (const f of frozen.filter((x) => !placed.has(x.id))) {
    const date = blockDay(f);
    const day = days.find((d) => d.date === date);
    if (day) day.blocks = [...day.blocks, f].sort((a, c) => a.start.localeCompare(c.start));
    else days.push({ ...old.days.find((d) => d.date === date)!, blocks: [f] });
  }
  days.sort((a, c) => a.date.localeCompare(c.date));
  for (let i = 1; i < days.length; i++) if (days[i].date === days[i - 1].date) throw new Error(`replan: duplicate day ${days[i].date}`);
  const modules = old.modules.map((s) => {
    const upd = fresh.modules.find((m) => m.moduleId === s.moduleId);
    const blocks = days.flatMap((d) => d.blocks).filter((b) => b.moduleId === s.moduleId);
    const dayCount = new Set(days.filter((d) => d.blocks.some((b) => b.moduleId === s.moduleId)).map((d) => d.date)).size;
    return { ...s, scheduledHours: round15h(blocks.reduce((a, b) => a + minutes(b), 0) / 60), distinctDays: dayCount, triaged: upd ? upd.triaged : s.triaged };
  });
  const plan: Plan = { ...fresh, days, modules, id: `plan-${hashOf([fresh.inputsHash, now])}` };

  // diff of the not-yet-happened part
  const future = (p: Plan) => p.days.flatMap((d) => d.blocks).filter((b) => b.type !== "buffer" && !isFrozen(b) && blockDay(b) >= from.date);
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
