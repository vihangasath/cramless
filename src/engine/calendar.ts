import type { Exam, Module, Profile } from "@/schemas";
import {
  EXAM_DAY_MAX_HOURS, EXAM_TRAVEL_BEFORE_MIN, POST_EXAM_REST_MIN, WAKE_BUFFER_MIN, WIND_DOWN_MIN,
} from "./constants";
import { addDays, daysBetween, hhmmToMin, localParts, minuteOn, weekdayOf } from "./time";
import type { DayInfo, ExamInfo, Interval } from "./types";
import { subtract } from "./intervals";

export function examInfos(exams: Exam[], modules: Module[], tz: string): ExamInfo[] {
  const ids = new Set(modules.map((m) => m.id));
  return exams
    .filter((e) => ids.has(e.moduleId))
    .map((e) => {
      const s = localParts(e.start, tz);
      const en = localParts(e.end, tz);
      return {
        examId: e.id,
        moduleId: e.moduleId,
        date: s.date,
        startMin: s.minute,
        endMin: en.date === s.date ? en.minute : 1439,
        hours: Math.max(0.5, (new Date(e.end).getTime() - new Date(e.start).getTime()) / 3600000),
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date) || a.startMin - b.startMin || a.moduleId.localeCompare(b.moduleId));
}

/** Busy intervals of a day that are fixed regardless of study: meals, commitments, exam + travel + rest. */
export function dayBusy(profile: Profile, date: string, exams: ExamInfo[]): Interval[] {
  const busy: Interval[] = [];
  for (const m of profile.mealTimes) busy.push({ s: hhmmToMin(m.start), e: hhmmToMin(m.start) + m.minutes });
  const wd = weekdayOf(date);
  for (const c of profile.commitments) {
    const hit = c.date ? c.date === date : (c.weekdays ?? []).includes(wd);
    if (hit) busy.push({ s: hhmmToMin(c.start), e: hhmmToMin(c.end) });
  }
  for (const e of exams) busy.push({ s: e.startMin - EXAM_TRAVEL_BEFORE_MIN, e: Math.min(1440, e.endMin + POST_EXAM_REST_MIN) });
  return busy;
}

/** Bedtime as minutes after the wake day's midnight: "00:30" with a 08:00 wake is 1470 (next day), not 30. */
export function sleepMinute(profile: Pick<Profile, "wakeTime" | "sleepTime">): number {
  const wake = hhmmToMin(profile.wakeTime);
  const sleep = hhmmToMin(profile.sleepTime);
  return sleep <= wake ? sleep + 1440 : sleep;
}

/** Hours between bedtime and the next wake-up. */
export const sleepHours = (profile: Pick<Profile, "wakeTime" | "sleepTime">): number =>
  24 - (sleepMinute(profile) - hhmmToMin(profile.wakeTime)) / 60;

/** Study window for a day, in minutes after that day's midnight. A bedtime after midnight runs past 1440: with a
 * 02:00 bedtime the day's last session can end at 01:15 (1515) and still belongs to the evening before. */
export function studyWindow(profile: Profile): Interval {
  return { s: hhmmToMin(profile.wakeTime) + WAKE_BUFFER_MIN, e: sleepMinute(profile) - WIND_DOWN_MIN };
}

/**
 * The study day an ISO moment belongs to, and its minute on that day. Between midnight and bedtime (when the
 * bedtime is after midnight) that is the previous day, minute 1440+: 00:30 on Tue → Mon, 1470.
 */
export function studyParts(iso: string, profile: Profile): { date: string; minute: number } {
  const p = localParts(iso, profile.timezone);
  const tail = sleepMinute(profile) - 1440; // minutes after midnight the previous day still runs
  if (tail > 0 && p.minute < tail && p.minute < hhmmToMin(profile.wakeTime)) {
    const date = addDays(p.date, -1);
    return { date, minute: minuteOn(iso, date, profile.timezone) };
  }
  return p;
}

export function buildDays(
  profile: Profile,
  exams: ExamInfo[],
  closedDates: string[],
  startDate: string,
  extraBusy: Record<string, Interval[]> = {},
  firstDayFromMinute = 0,
): DayInfo[] {
  if (!exams.length) return [];
  const last = exams[exams.length - 1].date;
  const n = daysBetween(startDate, last) + 1;
  const win = studyWindow(profile);
  const closed = new Set(closedDates);
  const days: DayInfo[] = [];
  for (let i = 0; i < n; i++) {
    const date = addDays(startDate, i);
    const dayExams = exams.filter((e) => e.date === date);
    const crunch = exams.some((e) => {
      const d = daysBetween(date, e.date);
      return d >= 0 && d <= profile.crunchWindowDays;
    });
    const wd = weekdayOf(date);
    const rest = profile.weeklyRestHalfDay && profile.restWeekday === wd && !crunch && dayExams.length === 0;
    let capH = dayExams.length ? Math.min(profile.crunchMaxHours, EXAM_DAY_MAX_HOURS) : crunch ? profile.crunchMaxHours : profile.normalMaxHours;
    if (rest) capH /= 2;
    const isClosed = closed.has(date);
    if (isClosed) capH = 0;
    days.push({
      idx: i,
      date,
      weekday: wd,
      winS: i === 0 ? Math.max(win.s, firstDayFromMinute) : win.s,
      winE: win.e,
      busy: [...dayBusy(profile, date, dayExams), ...(extraBusy[date] ?? [])],
      exams: dayExams,
      capH,
      crunch,
      rest,
      closed: isClosed,
    });
  }
  return days;
}

export const freeOf = (d: DayInfo): Interval[] => subtract({ s: d.winS, e: d.winE }, d.busy);
