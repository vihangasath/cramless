import type { Block, Plan } from "@/schemas";
import { buildDays, dayBusy, examInfos, sleepHours } from "./calendar";
import { LONG_BREAK_MIN, MIN_SLEEP_HOURS, STYLE } from "./constants";
import { daysBetween, minuteOn, toIso } from "./time";
import type { EngineInput } from "./types";

export interface Violation { rule: number; message: string; date?: string }

const mins = (b: Block) => (new Date(b.end).getTime() - new Date(b.start).getTime()) / 60000;

/** docs/04 §11 — run after every generate/replan. Returns [] when everything holds. */
export function checkInvariants(input: EngineInput, plan: Plan, opts: { replan?: boolean; minDays?: number } = {}): Violation[] {
  const v: Violation[] = [];
  const { profile } = input;
  const tz = profile.timezone;
  const startDate = input.from?.date ?? profile.planStart;
  const exams = examInfos(input.exams, input.modules, tz).filter((e) => e.date >= startDate);
  const days = buildDays(profile, exams, input.closedDates ?? [], startDate, {}, input.from?.minute ?? 0);
  const dayOf = new Map(days.map((d) => [d.date, d]));
  const examOf = new Map<string, (typeof exams)[number]>();
  for (const e of exams) if (!examOf.has(e.moduleId)) examOf.set(e.moduleId, e);

  // 3b: sleep
  const sleep = sleepHours(profile);
  if (sleep < MIN_SLEEP_HOURS) v.push({ rule: 3, message: `Sleep window is only ${sleep.toFixed(1)} h` });

  for (const pd of plan.days) {
    const di = dayOf.get(pd.date);
    if (!di) continue;
    // minutes after this day's midnight, so a session after midnight (late bedtime) is 1440+
    const blocks = pd.blocks.map((b) => ({ b, s: minuteOn(b.start, pd.date, tz), e: minuteOn(b.end, pd.date, tz) })).sort((a, c) => a.s - c.s);
    // 1: overlaps, busy time, window
    for (let i = 0; i < blocks.length; i++) {
      const cur = blocks[i];
      if (i > 0 && cur.s < blocks[i - 1].e) v.push({ rule: 1, date: pd.date, message: `Blocks overlap at ${cur.b.start}` });
      if (cur.b.locked || (input.from && pd.date === input.from.date && cur.s < input.from.minute)) continue;
      if (cur.s < di.winS || cur.e > di.winE) v.push({ rule: 1, date: pd.date, message: `Block outside waking window: ${cur.b.id}` });
      for (const busy of dayBusy(profile, pd.date, di.exams)) if (cur.s < busy.e && busy.s < cur.e) v.push({ rule: 1, date: pd.date, message: `Block overlaps a meal, commitment or exam: ${cur.b.id}` });
    }
    // 3: daily cap
    // locked (checked-in) blocks and blocks that had already started when replanning are a record of what
    // happened and may exceed a cap that changed since (a sick day); the engine may only add work up to the cap
    const total = blocks.reduce((a, x) => a + mins(x.b), 0);
    const historyMin = blocks
      .filter((x) => x.b.locked || (input.from && pd.date === input.from.date && x.s < input.from.minute))
      .reduce((a, x) => a + mins(x.b), 0);
    if (total > Math.max(di.capH * 60, historyMin) + 1) v.push({ rule: 3, date: pd.date, message: `${(total / 60).toFixed(2)} h planned, cap ${di.capH} h` });
    // 8: consecutive same module / run length (regular blocks only)
    let run = 0, same = 0;
    for (let i = 0; i < blocks.length; i++) {
      const cur = blocks[i].b;
      const frozenPart = !!input.from && pd.date === input.from.date && blocks[i].s < input.from.minute;
      const regular = !frozenPart && (cur.type === "learn" || cur.type === "practice" || cur.type === "review") && !cur.reasons.includes("FINAL_REVISION");
      const gap = i > 0 ? blocks[i].s - blocks[i - 1].e : Infinity;
      if (!regular || gap >= LONG_BREAK_MIN || i === 0) { run = regular ? 1 : 0; same = regular ? 1 : 0; continue; }
      const prev = blocks[i - 1].b;
      run += 1;
      same = prev.moduleId === cur.moduleId ? same + 1 : 1;
      if (same > 2) v.push({ rule: 8, date: pd.date, message: `More than 2 consecutive blocks of ${cur.moduleId}` });
      if (run > 3) v.push({ rule: 8, date: pd.date, message: `More than 3 blocks without a long break` });
    }
  }

  // 2: nothing after own exam start
  for (const pd of plan.days) for (const b of pd.blocks) {
    if (!b.moduleId || b.locked) continue;
    const ex = examOf.get(b.moduleId);
    if (!ex) continue;
    if (new Date(b.end).getTime() > new Date(toIso(ex.date, ex.startMin, tz)).getTime()) v.push({ rule: 2, date: pd.date, message: `${b.id} is after the exam starts` });
  }

  if (!opts.replan) {
    const overWithWarning = plan.health.status === "over-capacity" && plan.warnings.length > 0;
    for (const s of plan.modules) {
      const m = input.modules.find((x) => x.id === s.moduleId)!;
      const blocks = plan.days.flatMap((d) => d.blocks).filter((x) => x.moduleId === s.moduleId);
      // 4
      const tooSoon = plan.warnings.some((w) => w.moduleId === s.moduleId && (w.code === "EXAM_TOO_SOON" || w.code === "UNMET"));
      if (m.stance === "ace" && !tooSoon && s.scheduledHours + 0.25 < s.floorHours && !overWithWarning) v.push({ rule: 4, message: `${m.code} is below its floor` });
      // 5
      const regularH = blocks.filter((x) => x.type !== "final-revision" && !x.reasons.includes("FINAL_REVISION")).reduce((a, x) => a + mins(x), 0) / 60;
      if (regularH > s.needHours * 1.1 + (2 * STYLE[profile.blockStyle].h) / 60) v.push({ rule: 5, message: `${m.code} is over-allocated: ${regularH.toFixed(2)} h vs need ${s.needHours} h` });
      // 6 — spacing is only guaranteed when the module is not competing with a pile of earlier deadlines
      const ex = examOf.get(s.moduleId);
      if (ex && plan.triage.length === 0 && exams.filter((x) => x.date <= ex.date && x.moduleId !== s.moduleId).length <= 2 && daysBetween(startDate, ex.date) >= 6 && !s.triaged && s.needHours >= 1) {
        const want = Math.min(opts.minDays ?? 2, daysBetween(startDate, ex.date) - 1);
        if (s.distinctDays < want) v.push({ rule: 6, message: `${m.code} appears on only ${s.distinctDays} day(s)` });
      }
      // 7
      if (ex) {
        const rd = daysBetween(startDate, ex.date) - 1;
        const day = days[rd];
        const sharing = exams.filter((x) => daysBetween(startDate, x.date) - 1 === rd).length;
        const roomy = day ? (day.capH * 60 * 0.9) / STYLE[profile.blockStyle].h / sharing >= 2 : false;
        // evening-after-exam windows (back-to-back exams) depend on the shared exam-day cap; the golden test covers them
        if (rd >= 0 && day && day.capH > 0 && !day.closed && roomy && day.exams.length === 0) {
          const pdDay = plan.days.find((d) => d.date === day.date);
          if (!pdDay?.blocks.some((x) => x.moduleId === s.moduleId && x.type === "final-revision")) v.push({ rule: 7, date: day.date, message: `${m.code} has no final-revision window` });
        }
      }
    }
  }
  return v;
}

/** Rule 10: replan never alters blocks that ended before `now` or are locked. */
export function checkReplanFrozen(before: Plan, after: Plan, now: string): Violation[] {
  const v: Violation[] = [];
  const afterById = new Map(after.days.flatMap((d) => d.blocks).map((b) => [b.id, b]));
  for (const b of before.days.flatMap((d) => d.blocks)) {
    if (new Date(b.end).getTime() <= new Date(now).getTime() || b.locked) {
      const a = afterById.get(b.id);
      if (!a || a.start !== b.start || a.end !== b.end) v.push({ rule: 10, message: `Frozen block changed: ${b.id}` });
    }
  }
  return v;
}
