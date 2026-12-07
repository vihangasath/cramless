import { MAX_MODULES_PER_DAY, MAX_MODULES_PER_DAY_CRUNCH } from "./constants";
import { cumulative } from "./feasibility";
import type { DayInfo } from "./types";

export interface AllocJob {
  moduleId: string;
  needHU: number;
  deadline: number;
  /** extra urgency window (cluster pre-load): [fromDay, toDay) */
  boost?: [number, number];
}

export interface AllocResult {
  perDay: Map<string, number>[]; // half-units per module per day
  unmet: Map<string, number>;
  overflow: boolean;
}

/** docs/04 §6: forced hours (never miss a deadline) + level-loaded fill, 2-3 modules a day. */
export function allocate(days: DayInfo[], avail: number[], jobsIn: AllocJob[], weights: Record<string, number>): AllocResult {
  const n = avail.length;
  const cum = cumulative(avail);
  const jobs = jobsIn.filter((j) => j.needHU > 0).map((j) => ({ ...j, rem: j.needHU }));
  const perDay: Map<string, number>[] = days.map(() => new Map());
  const lastStudied = new Map<string, number>();
  const daysStudied = new Map<string, number>();
  let overflow = false;
  // spread: no module takes more than a third of its total in one day (keeps spacing / ≥ 3 distinct days)
  const totalOf = new Map<string, number>();
  for (const j of jobs) totalOf.set(j.moduleId, (totalOf.get(j.moduleId) ?? 0) + j.needHU);
  const maxPerDay = (id: string) => Math.max(2, 2 * Math.ceil((totalOf.get(id) ?? 0) / 6));
  const maxDeadline = Math.max(0, ...jobs.map((j) => j.deadline));

  for (let d = 0; d < n; d++) {
    const cap = avail[d];
    if (cap <= 0) continue;
    const active = jobs.filter((j) => j.rem > 0 && j.deadline > d).sort((a, b) => a.deadline - b.deadline || a.moduleId.localeCompare(b.moduleId));
    if (!active.length) continue;
    const assign = new Map<(typeof active)[number], number>();
    const got = (j: (typeof active)[number]) => assign.get(j) ?? 0;
    let total = 0;

    // 1) forced: every EDF prefix must still fit into the days after today
    let demand = 0;
    for (let k = 0; k < active.length; k++) {
      demand += active[k].rem;
      const futureCap = cum[Math.min(active[k].deadline, n)] - cum[d + 1];
      const required = Math.max(0, demand - futureCap);
      if (total < required) {
        let extra = required - total;
        for (let j = k; j >= 0 && extra > 0; j--) {
          const take = Math.min(extra, active[j].rem - got(active[j]));
          if (take > 0) { assign.set(active[j], got(active[j]) + take); extra -= take; total += take; }
        }
      }
    }
    if (total > cap) {
      overflow = true;
      for (let j = active.length - 1; j >= 0 && total > cap; j--) {
        const cut = Math.min(total - cap, got(active[j]));
        assign.set(active[j], got(active[j]) - cut);
        total -= cut;
      }
    }

    // 2) level-loaded fill of remaining capacity
    const totalRem = jobs.reduce((a, j) => a + Math.max(0, j.rem - got(j)), 0) + total;
    let futureTotal = 0;
    for (let t = d; t < Math.min(maxDeadline, n); t++) futureTotal += avail[t];
    const fraction = Math.min(1, totalRem / Math.max(1, futureTotal));
    const target = Math.min(cap, Math.max(total, Math.ceil(cap * fraction)));
    let extra = target - total;

    const mods = [...new Set(active.map((j) => j.moduleId))];
    const modRem = (id: string) => active.filter((j) => j.moduleId === id).reduce((a, j) => a + j.rem - got(j), 0);
    const modGot = (id: string) => active.filter((j) => j.moduleId === id).reduce((a, j) => a + got(j), 0);
    const score = (id: string) => {
      const dl = Math.max(...active.filter((j) => j.moduleId === id).map((j) => j.deadline));
      const urgency = modRem(id) / Math.max(1, cum[Math.min(dl, n)] - cum[d]);
      const last = lastStudied.get(id);
      // neglected modules gain priority every day they are skipped (rotation + spacing)
      const spacing = 1 + Math.min(last === undefined ? d + 1 : d - last, 8) * 0.4;
      const boosted = active.some((j) => j.moduleId === id && j.boost && d >= j.boost[0] && d < j.boost[1]);
      // anti-starvation: a module should be touched on at least 3 days, so rush it before time runs out
      const seen = daysStudied.get(id) ?? 0;
      const rush = seen < 3 && dl - d <= 8 ? 4 : 1;
      return Math.pow(Math.max(weights[id] ?? 0.5, 0.05), 0.6) * Math.max(urgency, 1e-6) * spacing * (boosted ? 1.3 : 1) * rush;
    };
    const maxMods = days[d].crunch ? MAX_MODULES_PER_DAY_CRUNCH : MAX_MODULES_PER_DAY;
    const chosen = new Set(mods.filter((id) => modGot(id) > 0));
    for (const id of [...mods].filter((m) => !chosen.has(m)).sort((a, b) => score(b) - score(a) || a.localeCompare(b))) {
      if (chosen.size >= maxMods) break;
      if (modRem(id) > 0) chosen.add(id);
    }
    while (extra > 0) {
      let pick: string | null = null;
      let best = -1;
      for (const id of [...chosen].sort()) {
        if (modRem(id) <= 0) continue;
        const g = modGot(id);
        if (g >= maxPerDay(id)) continue;
        const p = (score(id) / (1 + g / 2)) * (g >= cap * 0.5 ? 0.6 : 1);
        if (p > best) { best = p; pick = id; }
      }
      if (!pick) break;
      const q = Math.min(2, extra, modRem(pick));
      const job = active.filter((j) => j.moduleId === pick && j.rem - got(j) > 0).sort((a, b) => a.deadline - b.deadline)[0];
      assign.set(job, got(job) + q);
      extra -= q;
    }

    for (const j of active) {
      const g = got(j);
      if (g > 0) {
        j.rem -= g;
        perDay[d].set(j.moduleId, (perDay[d].get(j.moduleId) ?? 0) + g);
        if (lastStudied.get(j.moduleId) !== d) daysStudied.set(j.moduleId, (daysStudied.get(j.moduleId) ?? 0) + 1);
        lastStudied.set(j.moduleId, d);
      }
    }
  }
  const unmet = new Map<string, number>();
  for (const j of jobs) if (j.rem > 0) unmet.set(j.moduleId, (unmet.get(j.moduleId) ?? 0) + j.rem);
  return { perDay, unmet, overflow };
}
