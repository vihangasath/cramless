import type { Block, Day, Module, Plan, ReasonCodeT } from "@/schemas";
import { allocate, type AllocJob } from "./allocate";
import { buildDays, examInfos, sleepHours, studyParts } from "./calendar";
import {
  CLUSTER_PRELOAD_SHARE, CLUSTER_SIZE, CLUSTER_WINDOW_DAYS, ENGINE_VERSION, LONG_BREAK_MIN, MIN_BUFFER_RATIO, MIN_SLEEP_HOURS, STYLE, energyAt,
} from "./constants";
import { STANCE_LABEL } from "./explain";
import { firstDeficit, triage, type FeasModule } from "./feasibility";
import { floorHours, priorityWeights } from "./priority";
import { placeDay } from "./place";
import { capacityHU, reserve, type ReserveDone, type ReserveModule } from "./reserve";
import { sessionize, splitHU, type BlockSpec } from "./sessions";
import { daysBetween, hashOf, minToHHmm, minuteOn, round15h, toIso } from "./time";
import { EngineInputError, type EngineInput } from "./types";
import { estimateWorkload } from "./workload";

export { EngineInputError } from "./types";
export type { EngineInput } from "./types";

const stepsToText = (stance: string) =>
  stance === "drop-if-needed" ? "You marked this “drop if needed”, so it gives way first when time is short."
    : stance === "pass" ? "Goal is to pass, so it gives way before modules you want to do well in."
      : "Not enough time for everything — this had the lowest priority per hour.";

export function generatePlan(input: EngineInput): Plan {
  const { profile, modules } = input;
  const tz = profile.timezone;
  if (sleepHours(profile) < MIN_SLEEP_HOURS) throw new EngineInputError("Your wake and sleep times leave less than 7 hours of sleep.", "SLEEP");
  const { h, b } = STYLE[profile.blockStyle];
  const startDate = input.from?.date ?? profile.planStart;
  const fromMinute = input.from?.minute ?? 0;

  // exams: drop finished ones, detect clashes
  const allExams = examInfos(input.exams, modules, tz);
  for (let i = 0; i < allExams.length; i++)
    for (let j = i + 1; j < allExams.length; j++) {
      const a = allExams[i], c = allExams[j];
      if (a.date === c.date && a.startMin < c.endMin && c.startMin < a.endMin)
        throw new EngineInputError(`Two exams overlap on ${a.date}.`, "CLASH");
    }
  const exams = allExams.filter((e) => e.date > startDate || (e.date === startDate && e.endMin > fromMinute));
  const nowIso = input.now;
  const inputsHash = hashOf({ profile, modules, exams: input.exams, closed: input.closedDates ?? [], from: input.from ?? null, credit: input.creditHours ?? {}, extra: input.extraHours ?? {}, frozen: (input.frozen ?? []).map((f) => f.id) });
  const empty = (): Plan => ({
    id: `plan-${inputsHash}`, engineVersion: ENGINE_VERSION, generatedAt: nowIso, inputsHash, days: [], modules: [],
    health: { status: "comfortable", totalNeedHours: 0, totalCapacityHours: 0, deficitHours: 0 }, triage: [], warnings: [],
  });
  if (!exams.length) return empty();

  // replan: frozen blocks (started, checked in or pinned — today or on later days) are fixed busy time.
  // Ones still ahead get a long break on both sides so new blocks never chain onto them (rule 8).
  const extraBusy: Record<string, { s: number; e: number }[]> = {};
  for (const f of input.frozen ?? []) {
    const s = studyParts(f.start, profile), e = { minute: minuteOn(f.end, s.date, tz) };
    if (s.date < startDate) continue;
    const ahead = s.date > startDate || s.minute >= fromMinute;
    (extraBusy[s.date] ??= []).push(ahead ? { s: s.minute - LONG_BREAK_MIN, e: e.minute + LONG_BREAK_MIN } : { s: s.minute, e: e.minute + b });
  }
  // an exam that already finished today still shapes today (exam-day cap, post-exam rest), it just needs no study
  const calendarExams = allExams.filter((e) => e.date >= startDate);
  const days = buildDays(profile, calendarExams, input.closedDates ?? [], startDate, extraBusy, fromMinute);
  const warnings: Plan["warnings"] = [];

  // module contexts (first upcoming exam per module)
  const active: Module[] = [];
  const examOf = new Map<string, (typeof exams)[number]>();
  for (const e of exams) if (!examOf.has(e.moduleId)) examOf.set(e.moduleId, e);
  for (const m of [...modules].sort((x, y) => x.id.localeCompare(y.id))) if (examOf.has(m.id)) active.push(m);
  const weights = priorityWeights(active);
  const frozenMock = new Set((input.frozen ?? []).filter((f) => f.type === "mock" && f.status !== "skipped").map((f) => f.moduleId));

  interface Ctx { m: Module; exam: (typeof exams)[number]; examDay: number; needH: number; mockMin: number; breakdown: { learn: number; practice: number; review: number }; w: ReturnType<typeof estimateWorkload> }
  const ctx = new Map<string, Ctx>();
  for (const m of active) {
    const exam = examOf.get(m.id)!;
    const w = estimateWorkload(m, exam.hours);
    const credit = input.creditHours?.[m.id] ?? 0;
    const needH = round15h(Math.max(0, w.need - credit + (input.extraHours?.[m.id] ?? 0)));
    const mockMin = w.mock > 0 && !frozenMock.has(m.id) && needH >= w.mock + 1 ? Math.round((w.mock * 60) / 5) * 5 : 0;
    const scale = w.need > 0 ? Math.min(1, needH / w.need) : 0;
    ctx.set(m.id, { m, exam, examDay: daysBetween(startDate, exam.date), needH, mockMin, w, breakdown: { learn: w.learn * scale, practice: w.practice * scale, review: w.review * scale } });
    if (w.lowConfidence) warnings.push({ code: "ESTIMATE", message: `${m.code}: no lecture count or hours given — using an estimate. Add details for a better plan.`, moduleId: m.id });
  }

  // reservations: final revision, morning-of reviews, mocks
  const reserveMods: ReserveModule[] = active.map((m) => {
    const c = ctx.get(m.id)!;
    return { moduleId: m.id, exam: c.exam, examDay: c.examDay, needH: c.needH, mockMin: c.mockMin, name: m.name };
  });
  // replan: frozen blocks already use their day's cap, and final revision / morning reviews already done or
  // checked in must not be reserved a second time
  const done: ReserveDone = { usedMin: days.map(() => 0), revisionMin: new Map(), morningReview: new Set() };
  for (const f of input.frozen ?? []) {
    const d = days.findIndex((x) => x.date === studyParts(f.start, profile).date);
    if (d < 0) continue;
    const len = (new Date(f.end).getTime() - new Date(f.start).getTime()) / 60000;
    done.usedMin[d] += len;
    if (!f.moduleId || f.status === "skipped") continue;
    const key = `${d}|${f.moduleId}`;
    if (f.type === "final-revision") done.revisionMin.set(key, (done.revisionMin.get(key) ?? 0) + len);
    else if (f.type === "review" && f.reasons.includes("FINAL_REVISION")) done.morningReview.add(key);
  }
  const res = reserve(days, reserveMods, h, b, done);
  const capHU = capacityHU(days, res, h, b);
  const bufferFor = (d: number, ratio: number) => (days[d].exams.length || capHU[d] <= 0 ? 0 : Math.round(capHU[d] * ratio));

  const deadline = new Map<string, number>();
  for (const m of active) {
    const c = ctx.get(m.id)!;
    const rd = res.revDay.get(m.id);
    deadline.set(m.id, rd !== null && rd !== undefined ? rd : c.examDay);
    if (deadline.get(m.id)! <= 0 && c.needH > 0) warnings.push({ code: "EXAM_TOO_SOON", message: `${m.code} is too close to plan study for — only a light review fits.`, moduleId: m.id });
  }

  // clusters (>= 3 exams within 4 days) → pre-load
  const clusterMods = new Map<string, { startDay: number; size: number }>();
  for (const e of exams) {
    const win = exams.filter((x) => { const d = daysBetween(e.date, x.date); return d >= 0 && d < CLUSTER_WINDOW_DAYS; });
    if (win.length >= CLUSTER_SIZE) {
      const startDay = Math.min(...win.map((x) => daysBetween(startDate, x.date)));
      for (const x of win) if (!clusterMods.has(x.moduleId) || clusterMods.get(x.moduleId)!.size < win.length) clusterMods.set(x.moduleId, { startDay, size: win.length });
    }
  }

  const shrink = days.map(() => 0);
  const schedule = (bufRatio: number) => {
    const avail = days.map((_, d) => Math.max(0, capHU[d] - bufferFor(d, bufRatio) - shrink[d]));
    const mockHU = (id: string) => (res.mockPlaced.has(id) ? Math.ceil(ctx.get(id)!.mockMin / h) : 0);
    const fm: FeasModule[] = active.map((m) => {
      const c = ctx.get(m.id)!;
      const needAfterMock = Math.max(0, c.needH - (res.mockPlaced.has(m.id) ? c.mockMin / 60 : 0));
      const dl = deadline.get(m.id)!;
      return { id: m.id, needHU: dl <= 0 ? 0 : Math.ceil((needAfterMock * 60) / h), floorHU: Math.ceil((floorHours(m, needAfterMock) * 60) / h), deadline: dl, weight: weights[m.id], stance: m.stance };
    });
    void mockHU;
    const tri = triage(fm, avail);
    // pre-load: 70% of a clustered module before the cluster starts (only if still feasible)
    const buildJobs = (split: boolean): AllocJob[] =>
      tri.mods.flatMap((m) => {
        const cl = clusterMods.get(m.id);
        if (!split || !cl || m.needHU < 4) return [{ moduleId: m.id, needHU: m.needHU, deadline: m.deadline }];
        const soon = Math.min(m.deadline, Math.min(...[...clusterMods.entries()].map(([id]) => deadline.get(id)!)));
        if (soon >= m.deadline || soon <= 0) return [{ moduleId: m.id, needHU: m.needHU, deadline: m.deadline, boost: [Math.max(0, cl.startDay - 10), cl.startDay] as [number, number] }];
        const a = Math.ceil(m.needHU * CLUSTER_PRELOAD_SHARE);
        return [
          { moduleId: m.id, needHU: a, deadline: soon, boost: [Math.max(0, cl.startDay - 10), cl.startDay] as [number, number] },
          { moduleId: m.id, needHU: m.needHU - a, deadline: m.deadline },
        ];
      });
    let jobs = buildJobs(true);
    if (firstDeficit(jobs.map((j, i) => ({ id: `${j.moduleId}#${i}`, needHU: j.needHU, deadline: j.deadline, floorHU: 0, weight: 1, stance: "" })), avail)) jobs = buildJobs(false);
    const alloc = allocate(days, avail, jobs, weights);

    // sessionize + place
    const perModule = new Map<string, Array<{ day: number; hu: number }>>();
    alloc.perDay.forEach((m, d) => m.forEach((hu, id) => perModule.set(id, [...(perModule.get(id) ?? []), { day: d, hu }])));
    const specsByDay: BlockSpec[][] = days.map(() => []);
    for (const m of active) {
      const rows = perModule.get(m.id);
      if (!rows) continue;
      const c = ctx.get(m.id)!;
      const t = tri.steps.some((s) => s.id === m.id);
      const map = sessionize({ module: m, days: rows, deadline: deadline.get(m.id)!, horizonStart: 0, breakdown: c.breakdown, triaged: t });
      map.forEach((specs, d) => specsByDay[d].push(...specs));
    }
    const placedByDay: Array<ReturnType<typeof placeDay>["placed"]> = [];
    let changed = false;
    days.forEach((day, d) => {
      const specs = [...specsByDay[d]];
      const bhu = bufferFor(d, bufRatio);
      if (bhu > 0) for (const hu of splitHU(bhu)) specs.push({ moduleId: null, type: "buffer", hu, title: "Flex time", reasons: ["BUFFER"], demand: -1 });
      const r = placeDay(res.free[d], specs, h, b, profile.chronotype, day.winE);
      placedByDay.push(r.placed);
      const lost = r.unplaced.filter((s) => s.type !== "buffer").reduce((a, s) => a + s.hu, 0);
      if (lost > 0) { shrink[d] += lost; changed = true; }
    });
    return { avail, tri, alloc, placedByDay, changed, specsByDay };
  };

  let bufRatio = profile.bufferRatio;
  let out = schedule(bufRatio);
  if (out.tri.steps.some((s) => s.stage >= 2) && bufRatio > MIN_BUFFER_RATIO) { shrink.fill(0); bufRatio = MIN_BUFFER_RATIO; out = schedule(bufRatio); }
  for (let i = 0; i < 12 && out.changed; i++) out = schedule(bufRatio);
  // anything still unplaced after the last pass is dropped (reported via module summary)

  // ---- assemble ----
  const cluster = (id: string) => clusterMods.get(id);
  const blocksByDay: Block[][] = days.map(() => []);
  const addBlock = (d: number, s: number, e: number, spec: { moduleId: string | null; type: Block["type"]; title: string; reasons: ReasonCodeT[]; demand?: number }) => {
    const day = days[d];
    const m = spec.moduleId ? ctx.get(spec.moduleId) : undefined;
    const reasons = new Set<ReasonCodeT>(spec.reasons);
    if (m) {
      const left = m.examDay - d;
      if (left <= 7 && spec.type !== "final-revision" && spec.type !== "mock") reasons.add("EXAM_SOON");
      if (weights[m.m.id] >= 1.15 && (spec.type === "learn" || spec.type === "practice")) reasons.add("HIGH_WEIGHT");
      const cl = cluster(m.m.id);
      if (cl && d < cl.startDay && (spec.type === "learn" || spec.type === "practice")) reasons.add("CLUSTER_PRELOAD");
      if ((spec.demand ?? 0) >= 3 && energyAt(profile.chronotype, s) === 2) reasons.add("PEAK_ENERGY");
    }
    blocksByDay[d].push({
      id: `${day.date}-${minToHHmm(s).replace(":", "")}-${spec.moduleId ?? "flex"}-${spec.type}`,
      moduleId: spec.moduleId, type: spec.type, start: toIso(day.date, s, tz), end: toIso(day.date, e, tz),
      title: spec.title, reasons: [...reasons].slice(0, 4), locked: false, status: "planned",
    });
  };
  for (const f of res.fixed) addBlock(f.dayIdx, f.s, f.e, f);
  out.placedByDay.forEach((placed, d) => {
    const mods = new Set(placed.filter((p) => p.spec.moduleId).map((p) => p.spec.moduleId));
    for (const p of placed) {
      const reasons = [...p.spec.reasons];
      if (mods.size >= 2 && p.spec.moduleId) reasons.push("INTERLEAVE");
      addBlock(d, p.s, p.e, { ...p.spec, reasons });
    }
  });
  for (const f of input.frozen ?? []) {
    const d = days.findIndex((x) => x.date === studyParts(f.start, profile).date);
    if (d >= 0) blocksByDay[d].push(f);
  }

  const planDays: Day[] = days.map((d, i) => ({
    date: d.date,
    kind: d.exams.length ? "exam" : res.fullRevisionDays.has(i) ? "final-revision" : d.crunch ? "crunch" : d.rest ? "rest-half" : "study",
    capacityMinutes: Math.round(d.capH * 60),
    blocks: blocksByDay[i].sort((a, c) => a.start.localeCompare(c.start)),
  }));

  const needOf = (id: string) => ctx.get(id)!.needH;
  const triageList: Plan["triage"] = [];
  const reduced = new Map<string, number>();
  for (const s of out.tri.steps) reduced.set(s.id, (reduced.get(s.id) ?? 0) + (s.fromHU - s.toHU));
  for (const [id, hu] of reduced) {
    const c = ctx.get(id)!;
    const after = out.tri.mods.find((m) => m.id === id)!.needHU;
    triageList.push({ moduleId: id, fromHours: round15h(((after + hu) * h) / 60), toHours: round15h((after * h) / 60), why: stepsToText(c.m.stance) });
  }
  const summaries = active.map((m) => {
    const mins = planDays.flatMap((d) => d.blocks).filter((x) => x.moduleId === m.id).reduce((a, x) => a + (new Date(x.end).getTime() - new Date(x.start).getTime()) / 60000, 0);
    const distinct = new Set(planDays.filter((d) => d.blocks.some((x) => x.moduleId === m.id)).map((d) => d.date)).size;
    return { moduleId: m.id, needHours: needOf(m.id), scheduledHours: round15h(mins / 60), floorHours: round15h(floorHours(m, needOf(m.id))), triaged: reduced.has(m.id), distinctDays: distinct };
  });

  const totalNeed = active.reduce((a, m) => a + needOf(m.id), 0);
  const totalCap = round15h((out.avail.reduce((a, x) => a + x, 0) * h) / 60);
  const slack = totalCap > 0 ? (totalCap - totalNeed) / totalCap : -1;
  const over = triageList.length > 0;
  const health: Plan["health"] = {
    status: over ? "over-capacity" : slack >= 0.15 ? "comfortable" : "tight",
    totalNeedHours: round15h(totalNeed), totalCapacityHours: totalCap, deficitHours: Math.max(0, round15h(totalNeed - totalCap)),
  };
  if (over) {
    const lostH = triageList.reduce((a, t) => a + (t.fromHours - t.toHours), 0);
    const pct = Math.round(((totalNeed - lostH) / Math.max(1, totalNeed)) * 100);
    warnings.push({ code: "OVER_CAPACITY", message: `There's more to do than time available. Your plan covers about ${pct}% of the work — see what's reduced.` });
    const lastDay = Math.max(1, ...active.map((m) => deadline.get(m.id)!));
    warnings.push({ code: "OPTION_HOURS", message: `Add about ${(lostH / Math.min(lastDay, 10)).toFixed(1)} h a day for the next ${Math.min(lastDay, 10)} days to cover more.` });
    const candidate = [...active].filter((m) => m.stance !== "drop-if-needed").sort((a, c) => weights[a.id] - weights[c.id])[0];
    if (candidate) warnings.push({ code: "OPTION_STANCE", message: `Or mark “${candidate.name}” as drop if needed to protect the rest.`, moduleId: candidate.id });
  }
  for (const m of active) if (out.alloc.unmet.get(m.id)) warnings.push({ code: "UNMET", message: `${m.code}: some planned study could not be placed.`, moduleId: m.id });

  return { id: `plan-${inputsHash}`, engineVersion: ENGINE_VERSION, generatedAt: nowIso, inputsHash, days: planDays, modules: summaries, health, triage: triageList, warnings };
}

export { STANCE_LABEL };
