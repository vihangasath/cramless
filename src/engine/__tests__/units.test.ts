import { describe, expect, it } from "vitest";
import { estimateWorkload } from "../workload";
import { priorityWeights } from "../priority";
import { firstDeficit, triage } from "../feasibility";
import { addDays, daysBetween, localParts, toIso, weekdayOf } from "../time";
import { packHU, subtract } from "../intervals";
import { mod } from "./helpers";

describe("time", () => {
  it("round-trips ISO in Asia/Colombo", () => {
    const iso = toIso("2026-12-28", 9 * 60, "Asia/Colombo");
    expect(iso).toBe("2026-12-28T09:00:00+05:30");
    expect(localParts(iso, "Asia/Colombo")).toEqual({ date: "2026-12-28", minute: 540 });
  });
  it("date helpers", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(daysBetween("2026-12-07", "2027-01-14")).toBe(38);
    expect(weekdayOf("2026-12-13")).toBe(0);
  });
});

describe("workload", () => {
  it("matches the docs example (CM3311 ≈ 20.25 h)", () => {
    const m = mod(1, { type: "mixed", size: { lectureCount: 12, pastPapersAvailable: 3 }, coverage: 3, difficulty: 6 });
    const w = estimateWorkload(m, 3);
    expect(w.base).toBeCloseTo(15.6, 1);
    expect(w.need).toBeGreaterThan(19.5);
    expect(w.need).toBeLessThan(21);
  });
  it("falls back to credits × 6 and flags low confidence", () => {
    const w = estimateWorkload(mod(1, { size: {}, credits: 3 }), 3);
    expect(w.lowConfidence).toBe(true);
    expect(w.base).toBe(18);
  });
  it("coverage 10 leaves only review + practice + mock", () => {
    const w = estimateWorkload(mod(1, { coverage: 10 }), 3);
    expect(w.learn).toBe(0);
  });
  it("hoursOverride wins", () => {
    expect(estimateWorkload(mod(1, { size: { hoursOverride: 40 } }), 3).base).toBe(40);
  });
});

describe("priority", () => {
  it("scales by credits and stance", () => {
    const w = priorityWeights([mod(1, { credits: 4, stance: "ace" }), mod(2, { credits: 2, stance: "drop-if-needed" }), mod(3, { credits: 0 })]);
    expect(w.m1).toBeGreaterThan(w.m2);
    expect(w.m3).toBeCloseTo(0.5 * 1.0);
  });
});

describe("feasibility", () => {
  const mods = [
    { id: "a", needHU: 20, floorHU: 20, deadline: 3, weight: 2, stance: "ace" },
    { id: "b", needHU: 20, floorHU: 4, deadline: 3, weight: 0.3, stance: "pass" },
  ];
  it("detects a prefix deficit", () => {
    expect(firstDeficit(mods, [10, 10, 10, 10])?.deficit).toBe(10);
  });
  it("reduces the lowest weight-per-hour module first and records steps", () => {
    const t = triage(mods, [10, 10, 10, 10]);
    expect(firstDeficit(t.mods, [10, 10, 10, 10])).toBeNull();
    expect(t.mods.find((m) => m.id === "a")!.needHU).toBe(20);
    expect(t.steps.every((s) => s.id === "b")).toBe(true);
  });
  it("always terminates, even with zero capacity", () => {
    const t = triage(mods, [0, 0, 0]);
    expect(t.mods.every((m) => m.needHU === 0)).toBe(true);
  });
});

describe("intervals", () => {
  it("subtracts busy time", () => {
    expect(subtract({ s: 0, e: 100 }, [{ s: 20, e: 30 }, { s: 90, e: 120 }])).toEqual([{ s: 0, e: 20 }, { s: 30, e: 90 }]);
  });
  it("packs half-units conservatively", () => {
    expect(packHU([{ s: 0, e: 60 }], 25, 10)).toBe(2); // one 50-min block fits in 60
    expect(packHU([{ s: 0, e: 20 }], 25, 10)).toBe(0);
  });
});
