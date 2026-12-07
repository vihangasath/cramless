import type { Interval } from "./types";

export function mergeIntervals(list: Interval[]): Interval[] {
  const sorted = list.filter((i) => i.e > i.s).sort((a, b) => a.s - b.s || a.e - b.e);
  const out: Interval[] = [];
  for (const i of sorted) {
    const last = out[out.length - 1];
    if (last && i.s <= last.e) last.e = Math.max(last.e, i.e);
    else out.push({ ...i });
  }
  return out;
}

/** window minus busy → free intervals */
export function subtract(window: Interval, busy: Interval[]): Interval[] {
  let free: Interval[] = [{ ...window }];
  for (const b of mergeIntervals(busy)) {
    const next: Interval[] = [];
    for (const f of free) {
      if (b.e <= f.s || b.s >= f.e) next.push(f);
      else {
        if (b.s > f.s) next.push({ s: f.s, e: b.s });
        if (b.e < f.e) next.push({ s: b.e, e: f.e });
      }
    }
    free = next;
  }
  return free.filter((f) => f.e > f.s);
}

export const overlaps = (a: Interval, b: Interval) => a.s < b.e && b.s < a.e;
export const total = (list: Interval[]) => list.reduce((a, i) => a + (i.e - i.s), 0);

/** How many half-units (h minutes each, b break between blocks) fit in these intervals. */
export function packHU(free: Interval[], h: number, b: number): number {
  let hu = 0;
  for (const f of free) {
    const L = f.e - f.s + b; // virtual: the last block needs no trailing break
    const full = Math.floor(L / (2 * h + b));
    hu += 2 * full;
    const rem = L - full * (2 * h + b);
    if (rem >= h + b) hu += 1;
  }
  return hu;
}
