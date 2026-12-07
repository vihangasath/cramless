/** Single source for the product name and limits. Never hard-code the name elsewhere. */
export const site = {
  name: "Cramless",
  tagline: "Your exam timetable, turned into a plan you can actually follow.",
  defaultPalette: "forest-lime",
  limits: { maxUploadMb: 10, maxPdfPages: 6 },
} as const;

export const limits = { extractPerDay: 10, extractPerMinute: 3, maxFileBytes: 10 * 1024 * 1024, maxPdfPages: 6, cacheTtlMs: 24 * 60 * 60 * 1000, sharedCacheTtlMs: 90 * 24 * 60 * 60 * 1000 } as const;
