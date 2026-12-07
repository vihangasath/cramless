import { z } from "zod";
import { IsoDate, IsoDateTime } from "./common";

export const SessionType = z.enum(["learn", "practice", "review", "mock", "final-revision", "buffer"]);

export const ReasonCode = z.enum([
  "EXAM_SOON", "HIGH_WEIGHT", "SPACED_REVIEW", "INTERLEAVE", "PEAK_ENERGY",
  "CLUSTER_PRELOAD", "FINAL_REVISION", "MOCK", "HIGH_YIELD", "BUFFER",
]);

export const BlockSchema = z.object({
  id: z.string(),
  moduleId: z.string().nullable(),
  type: SessionType,
  start: IsoDateTime,
  end: IsoDateTime,
  topicIds: z.array(z.string()).optional(),
  title: z.string(),
  reasons: z.array(ReasonCode),
  locked: z.boolean().default(false),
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
  needHours: z.number(),
  scheduledHours: z.number(),
  floorHours: z.number(),
  triaged: z.boolean(),
  distinctDays: z.number(),
});

export const PlanSchema = z.object({
  id: z.string(),
  engineVersion: z.string(),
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

export type SessionTypeT = z.infer<typeof SessionType>;
export type ReasonCodeT = z.infer<typeof ReasonCode>;
export type Block = z.infer<typeof BlockSchema>;
export type Day = z.infer<typeof DaySchema>;
export type Plan = z.infer<typeof PlanSchema>;
