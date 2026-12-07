import { z } from "zod";
import { HHmm, IsoDate } from "./common";

export const Chronotype = z.enum(["morning", "neutral", "evening"]);
export const BlockStyle = z.enum(["pomodoro-25-5", "deep-50-10", "ultradian-90-20"]);

export const CommitmentSchema = z.object({
  id: z.string(),
  label: z.string(),
  weekdays: z.array(z.number().int().min(0).max(6)).optional(), // 0 = Sun
  date: IsoDate.optional(),
  start: HHmm,
  end: HHmm,
});

export const ProfileSchema = z.object({
  timezone: z.string(),
  planStart: IsoDate,
  wakeTime: HHmm,
  sleepTime: HHmm,
  chronotype: Chronotype,
  normalMaxHours: z.number().min(1).max(12),
  crunchMaxHours: z.number().min(1).max(13),
  crunchWindowDays: z.number().int().min(0).max(14).default(7),
  blockStyle: BlockStyle,
  mealTimes: z.array(z.object({ start: HHmm, minutes: z.number() })),
  commitments: z.array(CommitmentSchema),
  weeklyRestHalfDay: z.boolean().default(true),
  restWeekday: z.number().int().min(0).max(6).optional(),
  bufferRatio: z.number().min(0).max(0.3).default(0.12),
});

export type Profile = z.infer<typeof ProfileSchema>;
export type Commitment = z.infer<typeof CommitmentSchema>;
export type ChronotypeT = z.infer<typeof Chronotype>;
export type BlockStyleT = z.infer<typeof BlockStyle>;
