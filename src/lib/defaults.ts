import type { Module, Profile } from "@/schemas";
import { todayIn } from "@/engine/time";

export const browserTimezone = (): string => {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Colombo"; } catch { return "Asia/Colombo"; }
};

export function defaultProfile(tz = browserTimezone(), today = new Date()): Profile {
  return {
    timezone: tz, planStart: todayIn(tz, today), wakeTime: "06:30", sleepTime: "23:00", chronotype: "neutral",
    normalMaxHours: 6, crunchMaxHours: 9, crunchWindowDays: 7, blockStyle: "deep-50-10",
    mealTimes: [{ start: "12:30", minutes: 45 }, { start: "19:30", minutes: 45 }], commitments: [],
    weeklyRestHalfDay: true, restWeekday: 0, bufferRatio: 0.12,
  };
}

export function defaultModule(id: string, code: string, name: string, colorIndex: number): Module {
  return {
    id, code, name, credits: 3, type: "mixed", size: { lectureCount: 12, pastPapersAvailable: 2 },
    coverage: 3, difficulty: 5, stance: "solid", colorIndex: colorIndex % 12,
  };
}
