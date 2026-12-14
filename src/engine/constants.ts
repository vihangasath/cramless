import type { BlockStyleT, ChronotypeT, ModuleTypeT, StanceT } from "@/schemas";

export const ENGINE_VERSION = "1.0.0";

/** hours per lecture, minutes per slide / page, practice & review ratios */
export const WORKLOAD: Record<ModuleTypeT, { hPerLecture: number; minPerSlide: number; minPerPage: number; practice: number; review: number }> = {
  theory: { hPerLecture: 1.0, minPerSlide: 1.2, minPerPage: 3, practice: 0.15, review: 0.15 },
  math: { hPerLecture: 1.6, minPerSlide: 2.5, minPerPage: 6, practice: 0.35, review: 0.15 },
  programming: { hPerLecture: 1.4, minPerSlide: 2.0, minPerPage: 4, practice: 0.3, review: 0.12 },
  mixed: { hPerLecture: 1.3, minPerSlide: 1.8, minPerPage: 4, practice: 0.25, review: 0.15 },
  memorization: { hPerLecture: 1.1, minPerSlide: 1.5, minPerPage: 3.5, practice: 0.2, review: 0.2 },
  practical: { hPerLecture: 1.2, minPerSlide: 1.5, minPerPage: 3.5, practice: 0.25, review: 0.12 },
};

export const STANCE_MULTIPLIER: Record<StanceT, number> = { ace: 1.35, solid: 1.0, pass: 0.7, "drop-if-needed": 0.35 };
export const FLOOR_RATIO: Record<StanceT, number> = { ace: 1.0, solid: 0.85, pass: 0.55, "drop-if-needed": 0 };

export const CREDITS_FALLBACK_HOURS = 6; // hours per credit when no size information
export const MIN_BUFFER_RATIO = 0.05;
export const MAX_MODULES_PER_DAY = 3;
export const MAX_MODULES_PER_DAY_CRUNCH = 4;
export const WAKE_BUFFER_MIN = 30;
export const WIND_DOWN_MIN = 45;
export const EXAM_TRAVEL_BEFORE_MIN = 60;
export const POST_EXAM_REST_MIN = 120; // includes the 30 min "after" buffer
export const EXAM_DAY_MAX_HOURS = 5;
export const LONG_BREAK_MIN = 30;
export const FINAL_REVISION_FRACTION = 0.25;
export const FINAL_REVISION_MIN_HOURS = 3;
export const FINAL_REVISION_EVENING_MAX_HOURS = 4;
export const CLUSTER_SIZE = 3;
export const CLUSTER_WINDOW_DAYS = 4;
export const CLUSTER_PRELOAD_SHARE = 0.7;
export const MIN_SLEEP_HOURS = 7;

/** study minutes per half-unit (h), break minutes (b). One block = 1 or 2 half-units. */
export const STYLE: Record<BlockStyleT, { h: number; b: number }> = {
  "pomodoro-25-5": { h: 25, b: 5 },
  "deep-50-10": { h: 25, b: 10 },
  "ultradian-90-20": { h: 45, b: 20 },
};

/** relative focus per hour band: 2 high, 1 medium, 0 low. Bands: [from, to) in minutes since midnight. */
export function energyAt(chronotype: ChronotypeT, minute: number): 0 | 1 | 2 {
  const h = Math.min(minute, 1439) / 60; // after midnight (a late bedtime) counts as late evening
  const table: Record<ChronotypeT, Array<[number, number, 0 | 1 | 2]>> = {
    morning: [[0, 11.5, 2], [11.5, 14, 1], [14, 16, 0], [16, 19, 1], [19, 24, 0]],
    neutral: [[0, 11.5, 2], [11.5, 14, 1], [14, 16, 0], [16, 19, 2], [19, 24, 1]],
    evening: [[0, 11.5, 1], [11.5, 14, 1], [14, 16, 1], [16, 19, 2], [19, 24, 2]],
  };
  for (const [a, b, e] of table[chronotype]) if (h >= a && h < b) return e;
  return 1;
}
