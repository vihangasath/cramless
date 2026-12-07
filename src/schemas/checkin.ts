import { z } from "zod";
import { IsoDateTime } from "./common";

export const CheckInSchema = z.object({
  blockId: z.string(),
  at: IsoDateTime,
  status: z.enum(["done", "partial", "skipped"]),
  completedFraction: z.number().min(0).max(1),
  understanding: z.number().int().min(1).max(5).optional(),
  actualMinutes: z.number().optional(),
  note: z.string().max(500).optional(),
});
export type CheckIn = z.infer<typeof CheckInSchema>;
