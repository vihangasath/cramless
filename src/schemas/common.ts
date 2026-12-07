import { z } from "zod";

export const IsoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/); // 2026-12-28
export const IsoDateTime = z.string().datetime({ offset: true }); // 2026-12-28T09:00:00+05:30
export const HHmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/); // "09:00"
export const Score010 = z.number().int().min(0).max(10);
