import type { Exam, Module, Profile } from "@/schemas";
import { hhmmToMin, toIso, addDays } from "../time";
import type { EngineInput } from "../types";

export const baseProfile = (over: Partial<Profile> = {}): Profile => ({
  timezone: "Asia/Colombo", planStart: "2026-12-07", wakeTime: "06:30", sleepTime: "23:00", chronotype: "neutral",
  normalMaxHours: 8, crunchMaxHours: 10, crunchWindowDays: 7, blockStyle: "deep-50-10",
  mealTimes: [{ start: "12:30", minutes: 45 }, { start: "19:30", minutes: 45 }], commitments: [],
  weeklyRestHalfDay: true, restWeekday: 0, bufferRatio: 0.12, ...over,
});

export const mod = (i: number, over: Partial<Module> = {}): Module => ({
  id: `m${i}`, code: `MOD${i}`, name: `Module ${i}`, credits: 3, type: "mixed", size: { lectureCount: 10, pastPapersAvailable: 2 },
  coverage: 3, difficulty: 5, stance: "solid", colorIndex: i % 12, ...over,
});

export const exam = (m: Module, date: string, start = "09:00", hours = 3, tz = "Asia/Colombo"): Exam => ({
  id: `e-${m.id}`, moduleId: m.id, source: "manual",
  start: toIso(date, hhmmToMin(start), tz), end: toIso(date, hhmmToMin(start) + hours * 60, tz),
});

export const simple = (n: number, firstOffset = 20, over: Partial<Profile> = {}): EngineInput => {
  const profile = baseProfile(over);
  const modules = Array.from({ length: n }, (_, i) => mod(i + 1));
  const exams = modules.map((m, i) => exam(m, addDays(profile.planStart, firstOffset + i * 2)));
  return { profile, modules, exams, now: toIso(profile.planStart, 480, profile.timezone) };
};
