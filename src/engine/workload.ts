import type { Module } from "@/schemas";
import { CREDITS_FALLBACK_HOURS, WORKLOAD } from "./constants";
import { round15h } from "./time";

export interface Workload {
  base: number;
  learn: number;
  practice: number;
  review: number;
  mock: number;
  need: number;
  lowConfidence: boolean;
}

/** Estimated hours still required for a module (docs/04 §2). */
export function estimateWorkload(m: Module, examHours: number): Workload {
  const w = WORKLOAD[m.type];
  const s = m.size;
  let base: number;
  let lowConfidence = false;
  if (s.hoursOverride !== undefined) base = s.hoursOverride;
  else {
    const est: number[] = [];
    if (s.lectureCount) est.push(s.lectureCount * w.hPerLecture);
    if (s.slideCount) est.push((s.slideCount * w.minPerSlide) / 60);
    if (s.pageCount) est.push((s.pageCount * w.minPerPage) / 60);
    if (est.length) base = est.reduce((a, b) => a + b, 0) / est.length;
    else { base = Math.max(m.credits, 1) * CREDITS_FALLBACK_HOURS; lowConfidence = true; }
  }
  const coverageLeft = 1 - m.coverage / 10;
  const difficultyFactor = 0.75 + 0.05 * m.difficulty;
  const papers = s.pastPapersAvailable ?? 0;
  const pastPaperFactor = papers > 0 ? 1.0 : 0.7;

  const learn = base * coverageLeft * difficultyFactor;
  const practice = base * w.practice * pastPaperFactor * difficultyFactor * (0.5 + 0.5 * coverageLeft);
  const review = Math.max(1.5, base * w.review);
  const mock = (m.stance === "ace" || m.stance === "solid") && papers > 0 ? examHours : 0;
  const need = round15h(learn + practice + review + mock);
  return { base, learn, practice, review, mock, need, lowConfidence };
}
