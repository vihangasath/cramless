import { LONG_BREAK_MIN, energyAt } from "./constants";
import type { Interval } from "./types";
import type { ChronotypeT } from "@/schemas";
import type { BlockSpec } from "./sessions";

export interface Placed { s: number; e: number; spec: BlockSpec }

/** Greedy clock-time placement for one day (docs/04 §8). Deterministic. */
export function placeDay(
  freeIn: Interval[],
  specs: BlockSpec[],
  h: number,
  b: number,
  chrono: ChronotypeT,
  winE: number,
): { placed: Placed[]; unplaced: BlockSpec[] } {
  const free = [...freeIn].sort((x, y) => x.s - y.s);
  const remaining = specs.map((s, i) => ({ s, i }));
  const placed: Placed[] = [];
  let lastEnd: number | null = null;
  let prev: BlockSpec | null = null;
  let runLen = 0;
  let runSame = 0;

  while (remaining.length) {
    const cands = remaining.map((r) => {
      const len = r.s.hu * h;
      const needLong = prev && (runLen >= 3 || (r.s.moduleId !== null && r.s.moduleId === prev.moduleId && runSame >= 2));
      const e0 = lastEnd === null ? -Infinity : lastEnd + (needLong ? LONG_BREAK_MIN : b);
      const iv = free.find((f) => Math.max(e0, f.s) + len <= f.e);
      return { r, len, start: iv ? Math.max(e0, iv.s) : Infinity };
    });
    const sStar = Math.min(...cands.map((c) => c.start));
    if (!isFinite(sStar)) break;
    const here = cands.filter((c) => c.start === sStar);
    let best = here[0];
    let bestScore = -Infinity;
    const energy = energyAt(chrono, sStar);
    const target = [0.5, 2, 3.5][energy];
    for (const c of here) {
      const sp = c.r.s;
      let sc = -Math.abs(sp.demand - target);
      if (prev) {
        sc += prev.moduleId !== sp.moduleId ? 0.8 : -0.8;
        if (prev.type !== sp.type) sc += 0.3;
      } else if (sp.type === "review" && sp.hu <= 2) sc += 2; // warm-up retrieval first thing
      if (sStar > winE - 60 && (sp.type === "learn" || sp.type === "practice")) sc -= 3;
      if (sp.type === "buffer") sc += sStar >= 15.5 * 60 && sStar <= 17.5 * 60 ? 4 : -5;
      if (sc > bestScore + 1e-9) { bestScore = sc; best = c; }
    }
    const gapped = lastEnd !== null && sStar - lastEnd >= LONG_BREAK_MIN;
    if (gapped || !prev) { runLen = 0; runSame = 0; }
    runSame = prev && prev.moduleId === best.r.s.moduleId && !gapped ? runSame + 1 : 1;
    runLen += 1;
    placed.push({ s: sStar, e: sStar + best.len, spec: best.r.s });
    lastEnd = sStar + best.len;
    prev = best.r.s;
    remaining.splice(remaining.findIndex((x) => x.i === best.r.i), 1);
  }
  return { placed, unplaced: remaining.map((r) => r.s) };
}
