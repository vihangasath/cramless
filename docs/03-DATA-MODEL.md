# 03 — Data Model

All types are defined as **Zod schemas** in `src/schemas/` and exported types are `z.infer<>`.
Below is the reference shape. Times are stored as ISO strings with offset; engine math happens in the
profile's IANA timezone (`profile.timezone`, e.g. `Asia/Colombo`).

```ts
// src/schemas/common.ts
export const IsoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);          // 2026-12-28
export const IsoDateTime = z.string().datetime({ offset: true });        // 2026-12-28T09:00:00+05:30
export const HHmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);        // "09:00"
export const Score010 = z.number().int().min(0).max(10);
```

## Exam

```ts
export const ExamSchema = z.object({
  id: z.string(),                       // nanoid
  moduleId: z.string(),
  start: IsoDateTime,
  end: IsoDateTime,
  venue: z.string().optional(),
  source: z.enum(["extracted", "manual"]),
  confidence: z.number().min(0).max(1).optional(), // from extraction
});
```

## Module

```ts
export const ModuleType = z.enum([
  "theory",        // reading/understanding heavy (e.g. Management Information Systems)
  "math",          // problem solving / derivations (e.g. Applied Numerical Methods, Automata Theory)
  "programming",   // code-heavy (e.g. Network Programming)
  "mixed",         // e.g. Artificial Intelligence
  "memorization",  // definitions/facts heavy (e.g. Organizational Behaviour)
  "practical",     // design/case-study heavy (e.g. HCI, Project Management)
]);

export const Stance = z.enum(["ace", "solid", "pass", "drop-if-needed"]);

export const ContentSize = z.object({
  lectureCount: z.number().int().min(0).max(100).optional(),
  slideCount: z.number().int().min(0).max(5000).optional(),
  pageCount: z.number().int().min(0).max(5000).optional(),
  tutorialCount: z.number().int().min(0).max(100).optional(),
  pastPapersAvailable: z.number().int().min(0).max(30).optional(),
  hoursOverride: z.number().min(0).max(300).optional(),   // "I know it needs ~20 h"
  topics: z.array(z.object({                              // from notes extraction or manual (v1.1)
    id: z.string(), title: z.string(), weight: z.number().min(1).max(5),
    coverage: Score010.optional(),
  })).optional(),
});

export const ModuleSchema = z.object({
  id: z.string(),
  code: z.string(),                     // "CM3311"
  name: z.string(),                     // "Artificial Intelligence"
  credits: z.number().min(0).max(20),   // GPA weight; 0 = non-GPA
  type: ModuleType,
  size: ContentSize,
  coverage: Score010,                   // 0 = not started … 10 = exam-ready
  difficulty: Score010,                 // 0 = very easy for me … 10 = very hard for me
  stance: Stance,
  colorIndex: z.number().int().min(0).max(11), // index into module color scale
});
```

## Profile (availability & preferences)

```ts
export const Chronotype = z.enum(["morning", "neutral", "evening"]);
export const BlockStyle = z.enum(["pomodoro-25-5", "deep-50-10", "ultradian-90-20"]);

export const CommitmentSchema = z.object({
  id: z.string(), label: z.string(),
  // either recurring weekly or one-off
  weekdays: z.array(z.number().int().min(0).max(6)).optional(), // 0=Sun
  date: IsoDate.optional(),
  start: HHmm, end: HHmm,
});

export const ProfileSchema = z.object({
  timezone: z.string(),                 // IANA
  planStart: IsoDate,                   // usually today
  wakeTime: HHmm,                       // "06:30"
  sleepTime: HHmm,                      // "23:00" (engine protects ≥ 7h sleep)
  chronotype: Chronotype,
  normalMaxHours: z.number().min(1).max(12),     // per day, before exam period
  crunchMaxHours: z.number().min(1).max(13),     // per day, within crunchWindowDays of an exam
  crunchWindowDays: z.number().int().min(0).max(14).default(7),
  blockStyle: BlockStyle,
  mealTimes: z.array(z.object({ start: HHmm, minutes: z.number() })), // lunch, dinner
  commitments: z.array(CommitmentSchema),
  weeklyRestHalfDay: z.boolean().default(true),  // before exam period only
  restWeekday: z.number().int().min(0).max(6).optional(),
  bufferRatio: z.number().min(0).max(0.3).default(0.12),
});
```

## Plan

```ts
export const SessionType = z.enum(["learn", "practice", "review", "mock", "final-revision", "buffer"]);

// UI text templates for each code: docs/04-SCHEDULING-ENGINE.md §9
export const ReasonCode = z.enum([
  "EXAM_SOON", "HIGH_WEIGHT", "SPACED_REVIEW", "INTERLEAVE", "PEAK_ENERGY",
  "CLUSTER_PRELOAD", "FINAL_REVISION", "MOCK", "HIGH_YIELD", "BUFFER",
]);

export const BlockSchema = z.object({
  id: z.string(),
  moduleId: z.string().nullable(),      // null for buffer/flex
  type: SessionType,
  start: IsoDateTime,
  end: IsoDateTime,
  topicIds: z.array(z.string()).optional(),
  title: z.string(),                    // "Learn: Lectures 4–5" / "Review: Search algorithms"
  reasons: z.array(ReasonCode),         // machine codes → UI explanations (see engine doc)
  locked: z.boolean().default(false),   // user-pinned or completed
  status: z.enum(["planned", "done", "partial", "skipped"]).default("planned"),
});

export const DaySchema = z.object({
  date: IsoDate,
  kind: z.enum(["study", "exam", "rest-half", "final-revision", "crunch"]),
  capacityMinutes: z.number(),
  blocks: z.array(BlockSchema),
});

export const ModulePlanSummary = z.object({
  moduleId: z.string(),
  needHours: z.number(),                // estimated total need
  scheduledHours: z.number(),           // what the plan gives it
  floorHours: z.number(),               // triage floor
  triaged: z.boolean(),                 // scheduled < need
  distinctDays: z.number(),             // spacing metric
});

export const PlanSchema = z.object({
  id: z.string(),
  engineVersion: z.string(),            // "1.0.0" — stored for reproducibility
  generatedAt: IsoDateTime,
  inputsHash: z.string(),
  days: z.array(DaySchema),
  modules: z.array(ModulePlanSummary),
  health: z.object({
    status: z.enum(["comfortable", "tight", "over-capacity"]),
    totalNeedHours: z.number(),
    totalCapacityHours: z.number(),
    deficitHours: z.number(),
  }),
  triage: z.array(z.object({ moduleId: z.string(), fromHours: z.number(), toHours: z.number(), why: z.string() })),
  warnings: z.array(z.object({ code: z.string(), message: z.string(), moduleId: z.string().optional() })),
});
```

## Check-in

```ts
export const CheckInSchema = z.object({
  blockId: z.string(),
  at: IsoDateTime,
  status: z.enum(["done", "partial", "skipped"]),
  completedFraction: z.number().min(0).max(1),   // done=1, skipped=0, partial=slider
  understanding: z.number().int().min(1).max(5).optional(), // "How did it go?" 1–5
  actualMinutes: z.number().optional(),          // from focus timer
  note: z.string().max(500).optional(),
});
```

## Plan document (persistence / export unit)

```ts
export const PlanDocumentSchema = z.object({
  schemaVersion: z.literal(1),
  profile: ProfileSchema,
  modules: z.array(ModuleSchema),
  exams: z.array(ExamSchema),
  plan: PlanSchema.nullable(),
  checkIns: z.array(CheckInSchema),
  history: z.array(z.object({ at: IsoDateTime, summary: z.string() })), // replan log
});
```

## Extraction result

See `docs/06-TIMETABLE-EXTRACTION.md §4`.
