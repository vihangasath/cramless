/** Earliest-deadline-first prefix check + triage (docs/04 §5). Units are half-units (HU). */
export interface FeasModule {
  id: string;
  needHU: number;
  floorHU: number;
  deadline: number; // day index, exclusive
  weight: number;
  stance: string;
}

export interface TriageStep { id: string; fromHU: number; toHU: number; stage: 1 | 2 | 3 | 4 }

export const cumulative = (avail: number[]): number[] => {
  const c = [0];
  for (const a of avail) c.push(c[c.length - 1] + a);
  return c;
};

export function firstDeficit(mods: FeasModule[], avail: number[]): { prefix: FeasModule[]; deficit: number } | null {
  const cum = cumulative(avail);
  const sorted = [...mods].sort((a, b) => a.deadline - b.deadline || a.id.localeCompare(b.id));
  let demand = 0;
  for (let k = 0; k < sorted.length; k++) {
    demand += sorted[k].needHU;
    const cap = cum[Math.min(Math.max(sorted[k].deadline, 0), avail.length)];
    if (demand > cap) return { prefix: sorted.slice(0, k + 1), deficit: demand - cap };
  }
  return null;
}

/** Reduce needs (in place on the copy) until the EDF check passes. Returns the steps taken. */
export function triage(mods: FeasModule[], avail: number[]): { mods: FeasModule[]; steps: TriageStep[] } {
  const work = mods.map((m) => ({ ...m }));
  const steps: TriageStep[] = [];
  const byId = new Map(work.map((m) => [m.id, m]));
  let guard = 0;
  while (guard++ < 500) {
    const v = firstDeficit(work, avail);
    if (!v) break;
    let deficit = v.deficit;
    const order = v.prefix
      .map((p) => byId.get(p.id)!)
      .filter((m) => m.needHU > 0)
      .sort((a, b) => a.weight / Math.max(1, a.needHU) - b.weight / Math.max(1, b.needHU) || a.id.localeCompare(b.id));
    const reduce = (m: FeasModule, minHU: number, stage: TriageStep["stage"]) => {
      if (deficit <= 0 || m.needHU <= minHU) return;
      const take = Math.min(deficit, m.needHU - minHU);
      steps.push({ id: m.id, fromHU: m.needHU, toHU: m.needHU - take, stage });
      m.needHU -= take;
      deficit -= take;
    };
    for (const m of order) reduce(m, Math.ceil(m.floorHU), 1); // stage 1: down to floors, lowest weight/hour first
    for (const m of order.filter((x) => x.stance !== "ace")) reduce(m, Math.ceil(m.floorHU * 0.5), 2); // stage 2: below floors, not ace
    for (const m of order) reduce(m, Math.ceil(m.floorHU * 0.5), 3); // stage 3: ace to half of floor
    for (const m of order) reduce(m, 0, 4); // stage 4: guarantee termination
  }
  return { mods: work, steps };
}
