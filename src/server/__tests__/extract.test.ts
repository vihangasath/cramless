import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LlmProvider } from "../llm/provider";

const result = { documentTitle: "T", institution: null, examPeriodLabel: null, programmes: [], dateFormatDetected: "dd/mm/yyyy", timezoneGuess: null, warnings: [], rows: [{ date: "2026-12-28", startTime: "09:00", endTime: "12:00", courseCode: "CM 3311", courseName: "AI", programmes: [], venue: null, confidence: 1, issues: [] }] };
const store = new Map<string, unknown>();
vi.mock("../shared-cache", () => ({ sharedGet: async (h: string) => store.get(h) ?? null, sharedPut: async (h: string, r: unknown) => { store.set(h, r); } }));

const { extractWithRepair } = await import("../extract");
const mk = () => { const calls = vi.fn(async () => structuredClone(result)); return { calls, p: { extractTimetable: calls } as LlmProvider }; };

describe("shared timetable cache", () => {
  beforeEach(() => store.clear());

  it("calls the LLM once, then serves the same timetable from the shared cache", async () => {
    const a = mk();
    const first = await extractWithRepair(a.p, { kind: "text", text: "unique-A" });
    expect(first.cached).toBe(false);
    expect(first.result.rows[0]?.courseCode).toBe("CM3311");
    await Promise.resolve(); // let the fire-and-forget put land
    expect(store.size).toBe(1);

    // a different "server instance" (fresh in-memory state is simulated by a new text with the same stored key)
    const key = [...store.keys()][0]!;
    store.set(key, first.result);
    const b = mk();
    const second = await extractWithRepair(b.p, { kind: "text", text: "unique-A" });
    expect(second.cached).toBe(true);
    expect(b.calls).not.toHaveBeenCalled();
  });

  it("falls back to the LLM when the shared cache has nothing", async () => {
    const c = mk();
    const r = await extractWithRepair(c.p, { kind: "text", text: "unique-B" });
    expect(r.cached).toBe(false);
    expect(c.calls).toHaveBeenCalledTimes(1);
  });

  it("retries once with validation errors when the first LLM response fails schema validation", async () => {
    let attempt = 0;
    const p: LlmProvider = {
      extractTimetable: vi.fn(async (_input, opts) => {
        attempt++;
        if (attempt === 1) return { ...result, rows: [{ ...result.rows[0], date: "28/12/2026" }] };
        expect(opts?.repairErrors).toContain("rows.0.date");
        return structuredClone(result);
      }),
    };
    const r = await extractWithRepair(p, { kind: "text", text: "unique-repair" });
    expect(r.cached).toBe(false);
    expect(p.extractTimetable).toHaveBeenCalledTimes(2);
    expect(r.result.rows[0]?.courseCode).toBe("CM3311");
  });

  it("deduplicates normalised rows and throws ExtractionFailure when rows remain empty", async () => {
    const pDup: LlmProvider = {
      extractTimetable: async () => ({
        ...result,
        rows: [
          { ...result.rows[0], courseCode: "cm 3311", courseName: "  AI  " },
          { ...result.rows[0], courseCode: "CM3311", courseName: "AI" },
        ],
      }),
    };
    const deduped = await extractWithRepair(pDup, { kind: "text", text: "unique-dedup" });
    expect(deduped.result.rows).toHaveLength(1);
    expect(deduped.result.rows[0]?.courseName).toBe("AI");

    const pEmpty: LlmProvider = { extractTimetable: async () => ({ ...result, rows: [] }) };
    await expect(extractWithRepair(pEmpty, { kind: "text", text: "unique-empty" })).rejects.toThrow("couldn't read");
  });
});
