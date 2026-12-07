import { z } from "zod";
import { HHmm, IsoDate } from "./common";

export const ExtractedRow = z.object({
  date: IsoDate.nullable(),
  startTime: HHmm.nullable(),
  endTime: HHmm.nullable(),
  courseCode: z.string().nullable(),
  courseName: z.string().nullable(),
  programmes: z.array(z.object({ name: z.string(), studentCount: z.number().int().nullable() })),
  venue: z.string().nullable(),
  confidence: z.number().min(0).max(1),
  issues: z.array(z.string()),
});

export const ExtractionResultSchema = z.object({
  documentTitle: z.string().nullable(),
  institution: z.string().nullable(),
  examPeriodLabel: z.string().nullable(),
  programmes: z.array(z.string()),
  dateFormatDetected: z.enum(["dd/mm/yyyy", "mm/dd/yyyy", "iso", "unknown"]),
  timezoneGuess: z.string().nullable(),
  rows: z.array(ExtractedRow).max(300),
  warnings: z.array(z.string()),
});

export type ExtractedRowT = z.infer<typeof ExtractedRow>;
export type ExtractionResult = z.infer<typeof ExtractionResultSchema>;
