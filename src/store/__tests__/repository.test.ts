import { beforeEach, describe, expect, it, vi } from "vitest";
import { defaultProfile } from "@/lib/defaults";

const idbStore = new Map<string, unknown>();
vi.mock("idb-keyval", () => ({
  get: vi.fn(async (k: string) => idbStore.get(k)),
  set: vi.fn(async (k: string, v: unknown) => { idbStore.set(k, v); }),
  del: vi.fn(async (k: string) => { idbStore.delete(k); }),
}));

const { exportDocument, indexedDbRepository, parseDocument } = await import("../repository");
const { useApp } = await import("../index");

describe("PlanRepository & store", () => {
  beforeEach(() => {
    idbStore.clear();
  });

  it("exports and parses valid PlanDocument JSON and rejects invalid files", () => {
    const doc = {
      profile: defaultProfile("Asia/Colombo", new Date("2026-12-01T00:00:00Z")),
      modules: [],
      exams: [],
      plan: null,
      checkIns: [],
      closedDates: [],
      history: [],
    };
    const json = exportDocument(doc);
    const parsed = parseDocument(json);
    expect(parsed.schemaVersion).toBe(1);
    expect(parsed.profile.timezone).toBe("Asia/Colombo");

    expect(() => parseDocument("{bad json")).toThrow("valid JSON");
    expect(() => parseDocument(JSON.stringify({ schemaVersion: 2 }))).toThrow("exported from here");
  });

  it("ignores corrupted doc payloads in IndexedDB while preserving draft/settings", async () => {
    const snapshot = {
      version: 1 as const,
      draft: { rows: [], programme: null, programmes: [], periodLabel: null, ambiguity: null, warnings: [] },
      doc: { broken: true },
      settings: { theme: "dark" as const, palette: "focus-indigo", readableFont: false, sounds: false },
    };
    await indexedDbRepository.save(snapshot as never);
    const loaded = await indexedDbRepository.load();
    expect(loaded?.version).toBe(1);
    expect(loaded?.settings.theme).toBe("dark");
    expect(loaded?.doc).toBeNull();
  });

  it("deduplicates modules with the same course code in initModulesFromDraft", () => {
    useApp.setState({
      modules: [],
      exams: [],
      draft: {
        rows: [
          { id: "1", code: "CM3311", name: "Artificial Intelligence", date: "2026-12-28", start: "09:00", end: "11:00", selected: true, confidence: 1, issues: [], programmes: [], elective: false, source: "manual" },
          { id: "2", code: "CM3311", name: "Artificial Intelligence Paper 2", date: "2026-12-30", start: "09:00", end: "11:00", selected: true, confidence: 1, issues: [], programmes: [], elective: false, source: "manual" },
        ],
        programme: null,
        programmes: [],
        periodLabel: null,
        ambiguity: null,
        warnings: [],
      },
    });
    useApp.getState().initModulesFromDraft();
    const { modules, exams } = useApp.getState();
    expect(modules).toHaveLength(1);
    expect(exams).toHaveLength(2);
    expect(exams.every((e) => e.moduleId === modules[0]!.id)).toBe(true);
  });
});
