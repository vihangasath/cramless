import { addDays, daysBetween, localParts } from "@/engine/time";
import type { Block, CheckIn, Exam, Module, Plan } from "@/schemas";

export interface Ctx {
  plan: Plan | null;
  modules: Module[];
  exams: Exam[];
  checkIns: CheckIn[];
  tz: string;
  now: Date;
}

export const blockMinutes = (b: Block) => (new Date(b.end).getTime() - new Date(b.start).getTime()) / 60000;
export const allBlocks = (plan: Plan | null): Block[] => (plan ? plan.days.flatMap((d) => d.blocks) : []);
const ms = (iso: string) => new Date(iso).getTime();

const dayMaps = new WeakMap<Plan, Map<string, string>>();
/** The plan day a block belongs to: a session after midnight (late bedtime) belongs to the evening before. */
export function blockDate(plan: Plan | null, b: Block): string {
  if (!plan) return b.start.slice(0, 10);
  let m = dayMaps.get(plan);
  if (!m) dayMaps.set(plan, (m = new Map(plan.days.flatMap((d) => d.blocks.map((x) => [x.id, d.date] as const)))));
  return m.get(b.id) ?? b.start.slice(0, 10);
}

/** Today's date — still yesterday after midnight while yesterday's late sessions are running or ahead. */
export const todayOf = (c: Pick<Ctx, "tz" | "now"> & { plan?: Plan | null }) => {
  const t = localParts(c.now.toISOString(), c.tz).date;
  const prev = c.plan?.days.find((d) => d.date === addDays(t, -1));
  return prev?.blocks.some((b) => b.type !== "buffer" && ms(b.end) > c.now.getTime()) ? prev.date : t;
};
export const minuteOf = (c: Pick<Ctx, "tz" | "now">) => localParts(c.now.toISOString(), c.tz).minute;
export const hhmm = (iso: string) => iso.slice(11, 16);

export const selectTodayBlocks = (c: Ctx): Block[] => {
  const t = todayOf(c);
  return allBlocks(c.plan).filter((b) => blockDate(c.plan, b) === t).sort((a, b) => a.start.localeCompare(b.start));
};

export type NowState =
  | { kind: "now"; block: Block; elapsed: number }
  | { kind: "next"; block: Block; inMinutes: number }
  | { kind: "break"; until: string; next: Block }
  | { kind: "done"; tomorrow: Block | null }
  | { kind: "exam"; exam: Exam }
  | { kind: "none" };

export function selectNowState(c: Ctx): NowState {
  const t = todayOf(c);
  const nowMs = c.now.getTime();
  // the next exam today that hasn't finished (two exams on one day: show the afternoon one after the morning one ends)
  const exam = c.exams
    .filter((e) => localParts(e.start, c.tz).date === t && nowMs < ms(e.end))
    .sort((a, b) => a.start.localeCompare(b.start))[0];
  const blocks = selectTodayBlocks(c);
  // ...unless a session is still planned before it (the light review on the morning of an afternoon exam)
  if (exam && !blocks.some((b) => b.status === "planned" && ms(b.end) > nowMs && ms(b.end) <= ms(exam.start))) return { kind: "exam", exam };
  const cur = blocks.find((b) => ms(b.start) <= nowMs && nowMs < ms(b.end) && b.status === "planned");
  if (cur) return { kind: "now", block: cur, elapsed: (nowMs - ms(cur.start)) / 60000 };
  const next = blocks.find((b) => ms(b.start) > nowMs && b.status === "planned");
  if (next) {
    const gap = (ms(next.start) - nowMs) / 60000;
    const prevEnd = [...blocks].reverse().find((b) => ms(b.end) <= nowMs);
    if (prevEnd && nowMs - ms(prevEnd.end) < 15 * 60000 && gap <= 20) return { kind: "break", until: next.start, next };
    return { kind: "next", block: next, inMinutes: Math.round(gap) };
  }
  const tomorrow = allBlocks(c.plan).filter((b) => blockDate(c.plan, b) > t && b.status === "planned").sort((a, b) => a.start.localeCompare(b.start))[0] ?? null;
  return blocks.length || tomorrow ? { kind: "done", tomorrow } : { kind: "none" };
}

const latestCheckIns = (cs: CheckIn[]) => new Map(cs.map((c) => [c.blockId, c]));

/** Hours of a module actually done (check-ins weighted by completed fraction). */
export function doneHours(c: Ctx): Map<string, number> {
  const ci = latestCheckIns(c.checkIns);
  const out = new Map<string, number>();
  for (const b of allBlocks(c.plan)) {
    if (!b.moduleId || b.type === "buffer") continue;
    const k = ci.get(b.id);
    if (k) out.set(b.moduleId, (out.get(b.moduleId) ?? 0) + (blockMinutes(b) * k.completedFraction) / 60);
  }
  return out;
}

export interface ReadinessRow { module: Module; examStart: string; examDate: string; daysLeft: number; readiness: number; doneH: number; scheduledH: number; needH: number; passed: boolean }

export function selectReadiness(c: Ctx): ReadinessRow[] {
  const done = doneHours(c);
  const today = todayOf(c);
  const rows: ReadinessRow[] = [];
  for (const m of c.modules) {
    const e = c.exams.find((x) => x.moduleId === m.id);
    if (!e) continue;
    const sum = c.plan?.modules.find((s) => s.moduleId === m.id);
    const needH = sum?.needHours ?? 0;
    const d = done.get(m.id) ?? 0;
    const cov = m.coverage / 10;
    const progress = needH > 0 ? Math.min(1, d / needH) : 1;
    const examDate = localParts(e.start, c.tz).date;
    rows.push({ module: m, examStart: e.start, examDate, daysLeft: daysBetween(today, examDate), readiness: cov + (1 - cov) * progress, doneH: d, scheduledH: sum?.scheduledHours ?? 0, needH, passed: ms(e.end) < c.now.getTime() });
  }
  return rows.sort((a, b) => a.examStart.localeCompare(b.examStart));
}

export interface HealthToDate { plannedH: number; doneH: number; skippedH: number; unconfirmedH: number; aheadH: number }

export function selectHealthToDate(c: Ctx): HealthToDate {
  const ci = latestCheckIns(c.checkIns);
  let planned = 0, done = 0, skipped = 0, unconfirmed = 0;
  for (const b of allBlocks(c.plan)) {
    if (b.type === "buffer" || ms(b.end) > c.now.getTime()) continue;
    const m = blockMinutes(b);
    const k = ci.get(b.id);
    planned += m;
    if (k) { done += m * k.completedFraction; skipped += m * (1 - k.completedFraction); } else unconfirmed += m;
  }
  return { plannedH: planned / 60, doneH: done / 60, skippedH: skipped / 60, unconfirmedH: unconfirmed / 60, aheadH: (done - planned + unconfirmed) / 60 };
}

export function selectStreak(c: Ctx): { days: number; focusMinutesWeek: number } {
  const dayOf = (iso: string) => localParts(iso, c.tz).date;
  const active = new Set(c.checkIns.filter((k) => k.status !== "skipped").map((k) => dayOf(k.at)));
  const today = todayOf(c);
  let cursor = active.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (active.has(cursor)) { n++; cursor = addDays(cursor, -1); }
  const weekAgo = c.now.getTime() - 7 * 86400000;
  const ciBy = latestCheckIns(c.checkIns);
  let focus = 0;
  for (const b of allBlocks(c.plan)) {
    const k = ciBy.get(b.id);
    if (k && ms(k.at) >= weekAgo && b.type !== "buffer") focus += k.actualMinutes ?? blockMinutes(b) * k.completedFraction;
  }
  return { days: n, focusMinutesWeek: Math.round(focus) };
}

export interface ReplanTrigger { should: boolean; reason: string }

export function selectReplanTrigger(c: Ctx): ReplanTrigger {
  const t = todayOf(c);
  const ci = latestCheckIns(c.checkIns);
  // only what happened since the plan was last built: a replan has already absorbed anything earlier
  const since = c.plan ? ms(c.plan.generatedAt) : 0;
  const today = selectTodayBlocks(c).filter((b) => ms(b.start) >= since);
  const skippedToday = today.filter((b) => ci.get(b.id)?.status === "skipped").length;
  if (skippedToday >= 2) return { should: true, reason: "A few sessions today didn't happen." };
  const short = new Map<string, number>();
  for (const b of allBlocks(c.plan)) {
    if (!b.moduleId || b.type === "buffer" || ms(b.start) < since || ms(b.end) > c.now.getTime() || blockDate(c.plan, b) > t) continue;
    const k = ci.get(b.id);
    if (k) short.set(b.moduleId, (short.get(b.moduleId) ?? 0) + (blockMinutes(b) * (1 - k.completedFraction)) / 60);
  }
  if ([...short.values()].some((h) => h > 3)) return { should: true, reason: "You're a few hours behind on one module." };
  return { should: false, reason: "" };
}

export const selectUpcomingReviews = (c: Ctx, n = 3): Block[] =>
  allBlocks(c.plan).filter((b) => b.type === "review" && b.status === "planned" && ms(b.start) > c.now.getTime()).sort((a, b) => a.start.localeCompare(b.start)).slice(0, n);

export interface HeatDay { date: string; plannedH: number; doneH: number; exam: boolean; isToday: boolean }
export function selectWeekHeat(c: Ctx, days = 14): HeatDay[] {
  const today = todayOf(c);
  const ci = latestCheckIns(c.checkIns);
  const blocks = allBlocks(c.plan);
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(today, i);
    const bs = blocks.filter((b) => blockDate(c.plan, b) === date && b.type !== "buffer");
    return {
      date, isToday: i === 0, exam: c.exams.some((e) => localParts(e.start, c.tz).date === date),
      plannedH: bs.reduce((a, b) => a + blockMinutes(b), 0) / 60,
      doneH: bs.reduce((a, b) => a + blockMinutes(b) * (ci.get(b.id)?.completedFraction ?? 0), 0) / 60,
    };
  });
}

export function examClusters(rows: ReadinessRow[]): Map<string, string> {
  const out = new Map<string, string>();
  for (const r of rows) {
    const near = rows.filter((x) => { const d = daysBetween(r.examDate, x.examDate); return d >= 0 && d < 4; });
    if (near.length >= 3) out.set(r.module.id, `${near.length} exams in 4 days`);
  }
  return out;
}

export const moduleName = (modules: Module[], id: string | null) => modules.find((m) => m.id === id);
