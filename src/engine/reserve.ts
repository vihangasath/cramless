import {
  EXAM_TRAVEL_BEFORE_MIN, FINAL_REVISION_EVENING_MAX_HOURS, FINAL_REVISION_FRACTION, FINAL_REVISION_MIN_HOURS,
  POST_EXAM_REST_MIN,
} from "./constants";
import { freeOf } from "./calendar";
import { packHU, subtract } from "./intervals";
import type { DayInfo, ExamInfo, Interval } from "./types";
import type { SessionTypeT, ReasonCodeT } from "@/schemas";

/** A concrete block already placed on the clock (final revision, mock, morning-of review). */
export interface Fixed {
  dayIdx: number;
  s: number;
  e: number;
  moduleId: string;
  type: SessionTypeT;
  title: string;
  reasons: ReasonCodeT[];
}

export interface ReserveModule {
  moduleId: string;
  exam: ExamInfo;
  examDay: number;
  needH: number;
  mockMin: number; // 0 if none
  name: string;
}

export interface Reservation {
  fixed: Fixed[];
  free: Interval[][]; // free intervals per day after fixed blocks
  usedMin: number[]; // reserved study minutes per day
  revDay: Map<string, number | null>; // final-revision day per module
  fullRevisionDays: Set<number>;
  mockPlaced: Set<string>;
  revisionHours: Map<string, number>;
}

/** Tile `hu` half-units of one module into free intervals, starting no earlier than `earliest`. */
export function tile(free: Interval[], hu: number, h: number, b: number, earliest: number, latestEnd = Infinity): Interval[] {
  const out: Interval[] = [];
  let left = hu;
  for (const f of free) {
    let cursor = Math.max(f.s, earliest);
    while (left > 0) {
      const units = Math.min(2, left);
      const len = units * h;
      if (cursor + len > Math.min(f.e, latestEnd)) break;
      out.push({ s: cursor, e: cursor + len });
      cursor += len + b;
      left -= units;
    }
    if (left <= 0) break;
  }
  return out;
}

function cut(free: Interval[], placed: Interval[], b: number): Interval[] {
  let f = free;
  for (const p of placed) f = f.flatMap((i) => subtract(i, [{ s: p.s, e: p.e + b }]));
  return f;
}

/** Replan: what frozen blocks already cover. Keys of revisionMin / morningReview are `${dayIdx}|${moduleId}`. */
export interface ReserveDone {
  usedMin: number[];
  revisionMin: Map<string, number>;
  morningReview: Set<string>;
}

export function reserve(days: DayInfo[], mods: ReserveModule[], h: number, b: number, done?: ReserveDone): Reservation {
  const free = days.map((d) => freeOf(d));
  const usedMin = days.map((_, i) => done?.usedMin[i] ?? 0);
  const fixed: Fixed[] = [];
  const revDay = new Map<string, number | null>();
  const fullRevisionDays = new Set<number>();
  const mockPlaced = new Set<string>();
  const revisionHours = new Map<string, number>();
  const capMin = (d: number) => days[d].capH * 60;

  const put = (d: number, ivs: Interval[], m: ReserveModule, type: SessionTypeT, title: string, reasons: ReasonCodeT[]) => {
    for (const iv of ivs) {
      fixed.push({ dayIdx: d, s: iv.s, e: iv.e, moduleId: m.moduleId, type, title, reasons });
      usedMin[d] += iv.e - iv.s;
    }
    free[d] = cut(free[d], ivs, b);
  };

  // 1) final revision windows, grouped by revision day (so back-to-back exams share fairly)
  const byRev = new Map<number, ReserveModule[]>();
  for (const m of mods) {
    const rd = m.examDay - 1;
    if (rd < 0) { revDay.set(m.moduleId, null); continue; }
    revDay.set(m.moduleId, rd);
    byRev.set(rd, [...(byRev.get(rd) ?? []), m]);
  }
  for (const [rd, group] of [...byRev.entries()].sort((a, c) => a[0] - c[0])) {
    group.sort((x, y) => x.exam.startMin - y.exam.startMin || x.moduleId.localeCompare(y.moduleId));
    const day = days[rd];
    const evening = day.exams.length > 0;
    const earliest = evening ? Math.max(...day.exams.map((e) => e.endMin)) + POST_EXAM_REST_MIN : 0;
    if (!evening) fullRevisionDays.add(rd);
    // split what the day can really hold (cap and free time, e.g. after lectures) so every exam gets its share
    const fits = packHU(free[rd].map((f) => ({ s: Math.max(f.s, earliest), e: f.e })).filter((f) => f.e > f.s), h, b);
    const share = Math.floor(Math.min((capMin(rd) * 0.9) / h, fits) / group.length);
    for (const m of group) {
      const alreadyH = (done?.revisionMin.get(`${rd}|${m.moduleId}`) ?? 0) / 60;
      const wantH = Math.max(0, Math.min(
        evening ? FINAL_REVISION_EVENING_MAX_HOURS : day.capH,
        Math.max(FINAL_REVISION_MIN_HOURS, m.needH * FINAL_REVISION_FRACTION),
      ) - alreadyH);
      let hu = Math.min(Math.round((wantH * 60) / h), share);
      const room = Math.floor((capMin(rd) - usedMin[rd]) / h);
      hu = Math.max(0, Math.min(hu, room));
      const ivs = tile(free[rd], hu, h, b, earliest);
      if (!ivs.length) continue;
      put(rd, ivs, m, "final-revision", `Final revision: ${m.name}`, ["FINAL_REVISION"]);
      revisionHours.set(m.moduleId, (revisionHours.get(m.moduleId) ?? 0) + ivs.reduce((a, i) => a + (i.e - i.s), 0) / 60);
    }
  }

  // 2) afternoon exams get a light review on the morning of the exam
  for (const m of mods) {
    if (m.exam.startMin < 12 * 60 || m.examDay < 0) continue;
    const d = m.examDay;
    if (days[d].closed || done?.morningReview.has(`${d}|${m.moduleId}`)) continue;
    const room = Math.floor((capMin(d) - usedMin[d]) / h);
    const hu = Math.min(Math.max(1, Math.round(75 / h)), room);
    if (hu < 1) continue;
    const ivs = tile(free[d].filter((f) => f.s < m.exam.startMin), hu, h, b, 0, m.exam.startMin - EXAM_TRAVEL_BEFORE_MIN);
    if (ivs.length) put(d, ivs, m, "review", `Light review before ${m.name} exam`, ["FINAL_REVISION"]);
  }

  // 3) mock exams: one contiguous timed block 2-4 days before the exam, at the real time of day if possible
  for (const m of [...mods].sort((x, y) => x.examDay - y.examDay)) {
    if (m.mockMin <= 0) continue;
    let best: { d: number; start: number; score: number } | null = null;
    for (let d = m.examDay - 4; d <= m.examDay - 2; d++) {
      if (d < 0 || d >= days.length || days[d].closed) continue;
      if (capMin(d) - usedMin[d] < m.mockMin + 60) continue;
      const fit = free[d].find((f) => f.e - f.s >= m.mockMin);
      if (!fit) continue;
      const atExam = free[d].find((f) => f.s <= m.exam.startMin && f.e >= m.exam.startMin + m.mockMin);
      const start = atExam ? m.exam.startMin : fit.s;
      const score = capMin(d) - usedMin[d] + (atExam ? 1000 : 0) - d * 0.01;
      if (!best || score > best.score) best = { d, start, score };
    }
    if (best) {
      put(best.d, [{ s: best.start, e: best.start + m.mockMin }], m, "mock", `Mock exam: ${m.name} (timed past paper)`, ["MOCK"]);
      mockPlaced.add(m.moduleId);
    }
  }
  return { fixed, free, usedMin, revDay, fullRevisionDays, mockPlaced, revisionHours };
}

/** Remaining capacity (in half-units) of each day once fixed blocks are placed. */
export function capacityHU(days: DayInfo[], res: Reservation, h: number, b: number): number[] {
  return days.map((d, i) => {
    if (d.closed) return 0;
    const byCap = Math.floor((d.capH * 60 - res.usedMin[i]) / h);
    return Math.max(0, Math.min(byCap, packHU(res.free[i], h, b)));
  });
}
