import { z } from "zod";
import { IsoDateTime, Score010 } from "./common";

export const ExamSchema = z.object({
  id: z.string(),
  moduleId: z.string(),
  start: IsoDateTime,
  end: IsoDateTime,
  venue: z.string().optional(),
  source: z.enum(["extracted", "manual"]),
  confidence: z.number().min(0).max(1).optional(),
});

export const ModuleType = z.enum(["theory", "math", "programming", "mixed", "memorization", "practical"]);
export const Stance = z.enum(["ace", "solid", "pass", "drop-if-needed"]);

export const ContentSize = z.object({
  lectureCount: z.number().int().min(0).max(100).optional(),
  slideCount: z.number().int().min(0).max(5000).optional(),
  pageCount: z.number().int().min(0).max(5000).optional(),
  tutorialCount: z.number().int().min(0).max(100).optional(),
  pastPapersAvailable: z.number().int().min(0).max(30).optional(),
  hoursOverride: z.number().min(0).max(300).optional(),
  topics: z
    .array(z.object({ id: z.string(), title: z.string(), weight: z.number().min(1).max(5), coverage: Score010.optional() }))
    .optional(),
});

export const ModuleSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  credits: z.number().min(0).max(20),
  type: ModuleType,
  size: ContentSize,
  coverage: Score010,
  difficulty: Score010,
  stance: Stance,
  colorIndex: z.number().int().min(0).max(11),
});

export type Exam = z.infer<typeof ExamSchema>;
export type ModuleTypeT = z.infer<typeof ModuleType>;
export type StanceT = z.infer<typeof Stance>;
export type Module = z.infer<typeof ModuleSchema>;
