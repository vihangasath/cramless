import type { Module, ReasonCodeT, SessionTypeT } from "@/schemas";

export interface BlockSpec {
  moduleId: string | null;
  type: SessionTypeT;
  hu: number;
  title: string;
  reasons: ReasonCodeT[];
  demand: number;
}

export interface SessionizeInput {
  module: Module;
  /** HU per day index, ascending by day */
  days: Array<{ day: number; hu: number }>;
  deadline: number;
  horizonStart: number;
  /** workload breakdown in hours (mock excluded) */
  breakdown: { learn: number; practice: number; review: number };
  triaged: boolean;
}

type Mix = { learn: number; practice: number; review: number };
const TYPES = ["learn", "practice", "review"] as const;

function phaseMix(t: number, m: Module, highYield: boolean): Mix {
  let mix: Mix = t > 0.6 ? { learn: 0.7, practice: 0.15, review: 0.15 } : t > 0.25 ? { learn: 0.45, practice: 0.35, review: 0.2 } : { learn: 0.15, practice: 0.55, review: 0.3 };
  if (m.type === "math" || m.type === "programming") {
    if (mix.practice < 0.25) { const d = 0.25 - mix.practice; mix = { learn: mix.learn - d, practice: 0.25, review: mix.review }; }
  }
  if (highYield) mix = { learn: mix.learn * 0.4, practice: mix.practice + mix.learn * 0.6, review: mix.review };
  return mix;
}

/** Split blocks of `hu` half-units into 2-unit blocks plus at most one 1-unit block. */
export const splitHU = (hu: number): number[] => {
  const out: number[] = [];
  let left = hu;
  while (left >= 2) { out.push(2); left -= 2; }
  if (left === 1) out.push(1);
  return out;
};

const practiceTitle = (m: Module) =>
  m.type === "math" ? "Practice: problem sets" : m.type === "programming" ? "Practice: coding exercises" : (m.size.pastPapersAvailable ?? 0) > 0 ? "Practice: past-paper questions" : "Practice: exam-style questions";

export function sessionize(inp: SessionizeInput): Map<number, BlockSpec[]> {
  const { module: m } = inp;
  const out = new Map<number, BlockSpec[]>();
  const totalHU = inp.days.reduce((a, d) => a + d.hu, 0);
  if (!totalHU) return out;
  const highYield = inp.triaged && (m.stance === "pass" || m.stance === "drop-if-needed");
  const b = inp.breakdown;
  const sum = Math.max(0.01, b.learn + b.practice + b.review);
  const share: Mix = { learn: b.learn / sum, practice: b.practice / sum, review: b.review / sum };
  if (highYield) { share.practice += share.learn * 0.5; share.learn *= 0.5; }
  const quota: Mix = { learn: totalHU * share.learn, practice: totalHU * share.practice, review: totalHU * share.review };

  const L = m.size.lectureCount ?? 0;
  const startLecture = L ? Math.min(L, Math.floor((m.coverage / 10) * L)) : 0;
  const learnTotal = Math.max(1, quota.learn);
  let learnDone = 0;
  const horizon = Math.max(1, inp.deadline - inp.horizonStart);
  let reviewCycle = 0;

  for (const { day, hu } of inp.days) {
    const t = (inp.deadline - day) / horizon;
    const mix = phaseMix(t, m, highYield);
    // largest remainder split of today's HU
    const raw = TYPES.map((k) => ({ k, v: hu * mix[k] }));
    const counts: Mix = { learn: 0, practice: 0, review: 0 };
    for (const r of raw) counts[r.k] = Math.floor(r.v);
    let left = hu - TYPES.reduce((a, k) => a + counts[k], 0);
    for (const r of [...raw].sort((a, c) => c.v - Math.floor(c.v) - (a.v - Math.floor(a.v)))) {
      if (left <= 0) break;
      counts[r.k]++; left--;
    }
    // respect quotas: move excess to the type with most quota left
    for (const k of TYPES) {
      const cap = Math.max(0, Math.ceil(quota[k]));
      if (counts[k] > cap) {
        let excess = counts[k] - cap;
        counts[k] = cap;
        while (excess > 0) {
          const other = TYPES.filter((o) => o !== k).sort((a, c) => quota[c] - counts[c] - (quota[a] - counts[a]))[0];
          counts[other]++; excess--;
        }
      }
    }
    for (const k of TYPES) quota[k] = Math.max(0, quota[k] - counts[k]);

    const specs: BlockSpec[] = [];
    const demandBase = (m.type === "math" || m.type === "programming" ? 1 : 0) + (m.difficulty >= 7 ? 1 : 0);
    for (const hSize of splitHU(counts.learn)) {
      const from = learnDone / learnTotal;
      const to = Math.min(1, (learnDone + hSize) / learnTotal);
      learnDone += hSize;
      let title = "Learn: new material";
      if (L && startLecture < L) {
        const span = L - startLecture;
        const a = startLecture + Math.floor(from * span) + 1;
        const z = Math.max(a, startLecture + Math.ceil(to * span));
        title = a === z ? `Learn: Lecture ${a}` : `Learn: Lectures ${a}–${z}`;
      } else if (!L) title = `Learn: Part ${Math.floor(from * 6) + 1}`;
      specs.push({ moduleId: m.id, type: "learn", hu: hSize, title, reasons: [], demand: 2 + demandBase });
    }
    for (const hSize of splitHU(counts.practice)) specs.push({ moduleId: m.id, type: "practice", hu: hSize, title: practiceTitle(m), reasons: highYield ? ["HIGH_YIELD"] : [], demand: 2 });
    for (const hSize of splitHU(counts.review)) {
      const upTo = L ? Math.max(1, Math.min(L, startLecture + Math.ceil((learnDone / learnTotal) * (L - startLecture)))) : 0;
      const title = L && upTo > 1 ? `Review: Lectures 1–${upTo}` : "Review: key ideas";
      specs.push({ moduleId: m.id, type: "review", hu: hSize, title: reviewCycle++ % 2 === 0 || !L ? title : `Review: recall without notes`, reasons: ["SPACED_REVIEW"], demand: 0 });
    }
    out.set(day, specs);
  }
  return out;
}
