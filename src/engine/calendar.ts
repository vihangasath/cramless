import type { Exam, Module, Profile } from "@/schemas";
import {
  EXAM_DAY_MAX_HOURS, EXAM_TRAVEL_BEFORE_MIN, POST_EXAM_REST_MIN, WAKE_BUFFER_MIN, WIND_DOWN_MIN,
} from "./constants";
import { addDays, daysBetween, hhmmToMin, localParts, weekdayOf } from "./time";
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

export function studyWindow(profile: Profile): Interval {
  return { s: hhmmToMin(profile.wakeTime) + WAKE_BUFFER_MIN, e: hhmmToMin(profile.sleepTime) - WIND_DOWN_MIN };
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
