import { z } from "zod";
import { IsoDate, IsoDateTime } from "./common";
import { ExamSchema, ModuleSchema } from "./module";
import { ProfileSchema } from "./profile";
import { PlanSchema } from "./plan";
import { CheckInSchema } from "./checkin";

export const PlanDocumentSchema = z.object({
  schemaVersion: z.literal(1),
  profile: ProfileSchema,
  modules: z.array(ModuleSchema),
  exams: z.array(ExamSchema),
  plan: PlanSchema.nullable(),
  checkIns: z.array(CheckInSchema),
  closedDates: z.array(IsoDate).default([]), // "I'm sick today" days: no study
  history: z.array(z.object({ at: IsoDateTime, summary: z.string() })),
});
export type PlanDocument = z.infer<typeof PlanDocumentSchema>;
