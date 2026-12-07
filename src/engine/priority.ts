import type { Module } from "@/schemas";
import { FLOOR_RATIO, STANCE_MULTIPLIER } from "./constants";

/** creditWeight × stanceMultiplier (docs/04 §3). */
export function priorityWeights(modules: Module[]): Record<string, number> {
  const withCredits = modules.filter((m) => m.credits > 0);
  const mean = withCredits.length ? withCredits.reduce((a, m) => a + m.credits, 0) / withCredits.length : 1;
  const out: Record<string, number> = {};
  for (const m of modules) {
    const creditWeight = m.credits > 0 ? m.credits / mean : 0.5;
    out[m.id] = creditWeight * STANCE_MULTIPLIER[m.stance];
  }
  return out;
}

export const floorHours = (m: Module, need: number): number => need * FLOOR_RATIO[m.stance];
