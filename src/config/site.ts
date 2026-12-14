/** Single source for the product name, SEO metadata defaults, and limits. Never hard-code the name elsewhere. */
export const site = {
  name: "Cramless",
  title: "Cramless — Exam Timetable & Study Schedule Planner",
  tagline: "Your exam timetable, turned into a plan you can actually follow.",
  description:
    "Cramless turns your university exam timetable PDF, screenshot, or table into a deterministic, spaced-repetition study schedule in seconds—with one-tap replanning.",
  defaultPalette: "forest-lime",
  limits: { maxUploadMb: 10, maxPdfPages: 6 },
} as const;

export const limits = { extractPerDay: 10, extractPerMinute: 3, maxFileBytes: 10 * 1024 * 1024, maxPdfPages: 6, cacheTtlMs: 24 * 60 * 60 * 1000, sharedCacheTtlMs: 90 * 24 * 60 * 60 * 1000 } as const;
