import { beforeEach, describe, expect, it, vi } from "vitest";
import { generatePlan } from "@/engine/generate";
import { applyCheckIns } from "@/engine/replan";
import { fixtureInput } from "@/lib/fixture";
import type { CheckIn } from "@/schemas";

const mem = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
});
vi.mock("idb-keyval", () => ({ get: vi.fn(async () => undefined), set: vi.fn(async () => {}), del: vi.fn(async () => {}) }));

const { clearOutbox, readOutbox, resolveStartup, writeOutbox } = await import("../outbox");
const { useApp } = await import("../index");
type Snapshot = import("../repository").Snapshot;

const input = fixtureInput();
const plan = generatePlan(input);
const blocks = plan.days.flatMap((d) => d.blocks).filter((b) => b.moduleId);
const snapshot = (checkIns: CheckIn[], p = plan): Snapshot => ({
  version: 1,
  draft: { rows: [], programme: null, programmes: [], periodLabel: null, ambiguity: null, warnings: [] },
  doc: { profile: input.profile, modules: input.modules, exams: input.exams, plan: applyCheckIns(p, checkIns), checkIns, closedDates: [], history: [] },
  settings: { theme: "light", palette: "focus-indigo", readableFont: false, sounds: false },
});
const ci = (i: number, at: string, status: CheckIn["status"] = "done"): CheckIn => ({ blockId: blocks[i].id, at, status, completedFraction: status === "done" ? 1 : 0 });

describe("unsaved-changes outbox", () => {
  beforeEach(() => mem.clear());

  it("round-trips, and ignores corrupt entries", () => {
    const s = snapshot([ci(0, "2026-12-10T08:00:00+05:30")]);
    writeOutbox("u1", JSON.stringify(s), "2026-12-10T02:00:00.000Z");
    expect(readOutbox("u1")).toEqual({ snapshot: s, base: "2026-12-10T02:00:00.000Z" });
    expect(readOutbox("u2")).toBeNull();
    clearOutbox("u1");
    expect(readOutbox("u1")).toBeNull();
    localStorage.setItem("cramless:unsaved:v1:u1", "{not json");
    expect(readOutbox("u1")).toBeNull();
  });

  it("keeps the server copy when nothing is unsaved", () => {
    const remote = snapshot([]);
    expect(resolveStartup(remote, "t1", null)).toEqual({ snapshot: remote, needsSave: false });
  });

  it("restores unsaved changes when the server hasn't changed since", () => {
    const local = snapshot([ci(0, "2026-12-10T08:00:00+05:30")]);
    expect(resolveStartup(snapshot([]), "t1", { snapshot: local, base: "t1" })).toEqual({ snapshot: local, needsSave: true });
    expect(resolveStartup(null, null, { snapshot: local, base: null })).toEqual({ snapshot: local, needsSave: true });
  });

  it("merges unsaved check-ins into a copy another device saved meanwhile", () => {
    const remote = snapshot([ci(1, "2026-12-10T09:00:00+05:30", "skipped"), ci(2, "2026-12-10T09:00:00+05:30")]);
    const local = snapshot([
      ci(0, "2026-12-10T08:00:00+05:30"), // new → added
      ci(1, "2026-12-10T10:00:00+05:30"), // newer than the server's → wins
      ci(2, "2026-12-10T07:00:00+05:30", "skipped"), // older than the server's → dropped
      { blockId: "gone-block", at: "2026-12-10T08:00:00+05:30", status: "done", completedFraction: 1 }, // not in the server plan → dropped
    ]);
    const r = resolveStartup(remote, "t2", { snapshot: local, base: "t1" });
    expect(r.needsSave).toBe(true);
    const doc = r.snapshot!.doc!;
    const status = new Map(doc.checkIns.map((c) => [c.blockId, c.status]));
    expect(status).toEqual(new Map([[blocks[0].id, "done"], [blocks[1].id, "done"], [blocks[2].id, "done"]]));
    const b0 = doc.plan!.days.flatMap((d) => d.blocks).find((b) => b.id === blocks[0].id)!;
    expect(b0).toMatchObject({ status: "done", locked: true });
    expect(doc.history).toBe(remote.doc!.history); // everything else is the server's
  });

  it("keeps the server copy when the unsaved changes add nothing to it", () => {
    const remote = snapshot([ci(0, "2026-12-10T09:00:00+05:30")]);
    const local = snapshot([ci(0, "2026-12-10T08:00:00+05:30", "skipped")]);
    expect(resolveStartup(remote, "t2", { snapshot: local, base: "t1" })).toEqual({ snapshot: remote, needsSave: false });
  });

  it("hydrate restores a check-in that never reached the server", async () => {
    const remote = snapshot([]);
    const user = { id: "u1", email: "a@example.test", name: "A" };
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ user, profile: remote, updatedAt: "t1" }))));
    writeOutbox("u1", JSON.stringify(snapshot([ci(0, "2026-12-10T08:00:00+05:30")])), "t1");
    useApp.setState({ hydrated: false });
    await useApp.getState().hydrate();
    expect(useApp.getState().checkIns.map((c) => c.blockId)).toEqual([blocks[0].id]);
    vi.unstubAllGlobals();
  });
});
