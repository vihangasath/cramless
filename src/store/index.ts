"use client";

import { create } from "zustand";
import { applyCheckIns, type PlanDiff } from "@/engine";
import { isoNow, localParts, todayIn } from "@/engine/time";
import { EngineError, runGenerate, runReplan } from "@/lib/engine-client";
import { defaultModule, defaultProfile } from "@/lib/defaults";
import { examsFromRows, type DraftRow } from "@/lib/exams";
import type { AuthUser, CheckIn, Module, Plan, PlanDocument, Profile, Exam } from "@/schemas";
import {
  exportDocument,
  fetchRemoteProfile,
  parseDocument,
  saveRemoteProfile,
  userScopedRepository,
  type Settings,
  type Snapshot,
} from "./repository";
import { clearOutbox, readOutbox, resolveStartup, writeOutbox } from "./outbox";

type Doc = Omit<PlanDocument, "schemaVersion">;

export interface PendingReplan { plan: Plan; diff: PlanDiff; reason: "manual" | "behind" | "sick" | "edit" }

interface State {
  hydrated: boolean;
  user: AuthUser | null;
  syncStatus: "idle" | "saving" | "saved" | "error";
  lastSyncedAt: string | null;
  draft: Snapshot["draft"];
  profile: Profile;
  modules: Module[];
  exams: Exam[];
  plan: Plan | null;
  checkIns: CheckIn[];
  closedDates: string[];
  history: Doc["history"];
  settings: Settings;
  pending: PendingReplan | null;
  undo: { label: string; snapshot: Doc; until: number } | null;
  dismissedReplanOn: string | null;
  generating: boolean;
  error: string | null;

  hydrate(): Promise<void>;
  applyAuthSession(user: AuthUser, remoteProfile?: Snapshot | null, remoteUpdatedAt?: string | null): Promise<void>;
  setUser(user: AuthUser | null): void;
  signOut(): Promise<void>;
  setDraftRows(rows: DraftRow[], meta?: Partial<Snapshot["draft"]>): void;
  patchDraftRow(id: string, patch: Partial<DraftRow>): void;
  setProfile(patch: Partial<Profile>): void;
  initModulesFromDraft(): void;
  patchModule(id: string, patch: Partial<Module>): void;
  applyToRemaining(fromId: string): void;
  generate(): Promise<boolean>;
  checkIn(blockId: string, status: CheckIn["status"], fraction?: number, understanding?: number, actualMinutes?: number): void;
  previewReplan(reason: PendingReplan["reason"], opts?: { closeToday?: boolean }): Promise<PendingReplan | null>;
  applyPending(): void;
  discardPending(): void;
  sickToday(): Promise<void>;
  undoLast(): Promise<void>;
  dismissReplanBanner(): void;
  setSettings(p: Partial<Settings>): void;
  exportJson(): string;
  importJson(text: string): void;
  reset(): void;
}

const emptySettings: Settings = { theme: "light", palette: "forest-lime", readableFont: false, sounds: false };
const emptyDraft = (): Snapshot["draft"] => ({ rows: [], programme: null, programmes: [], periodLabel: null, ambiguity: null, warnings: [] });

export const nowIso = (tz: string) => isoNow(new Date(), tz);

function buildSnapshot(s: State): Snapshot {
  const hasDoc = s.plan || s.modules.length;
  return {
    version: 1,
    draft: s.draft,
    settings: s.settings,
    doc: hasDoc
      ? {
          profile: s.profile,
          modules: s.modules,
          exams: s.exams,
          plan: s.plan,
          checkIns: s.checkIns,
          closedDates: s.closedDates,
          history: s.history,
        }
      : null,
  };
}

let lastPersistedJson = "";
let saveTimer: ReturnType<typeof setTimeout> | undefined;
/** The server's updatedAt for the copy this device last loaded or saved. */
let serverUpdatedAt: string | null = null;
let pendingSave: { userId: string; snap: Snapshot; json: string } | null = null;

/** Sends the pending change now. `keepalive` lets the request finish after the page closes. */
async function flushSave(keepalive = false): Promise<void> {
  clearTimeout(saveTimer);
  saveTimer = undefined;
  const p = pendingSave;
  pendingSave = null;
  if (!p || useApp.getState().user?.id !== p.userId) return;
  void userScopedRepository(p.userId).save(p.snap);
  useApp.setState({ syncStatus: "saving" });
  try {
    const updatedAt = await saveRemoteProfile(p.snap, { json: p.json, keepalive: keepalive && p.json.length < 60_000 });
    if (useApp.getState().user?.id !== p.userId) return;
    serverUpdatedAt = updatedAt;
    // nothing newer since → the server has everything; otherwise the newer changes now sit on top of this save
    if (lastPersistedJson === p.json) clearOutbox(p.userId);
    else writeOutbox(p.userId, lastPersistedJson, updatedAt);
    useApp.setState({ syncStatus: "saved", lastSyncedAt: updatedAt });
  } catch {
    // the unsaved copy stays in the outbox and is restored on the next load
    if (useApp.getState().user?.id === p.userId) useApp.setState({ syncStatus: "error" });
  }
}

/** Server copy + any changes this device hadn't saved yet (closed tab, offline, failed save). */
function startupSnapshot(userId: string, remote: Snapshot | null, remoteUpdatedAt: string | null) {
  serverUpdatedAt = remoteUpdatedAt;
  const outbox = readOutbox(userId);
  const r = resolveStartup(remote, remoteUpdatedAt, outbox);
  if (outbox && !r.needsSave) clearOutbox(userId);
  return r;
}

export const useApp = create<State>((set, get) => {
  const doc = (): Doc => {
    const s = get();
    return { profile: s.profile, modules: s.modules, exams: s.exams, plan: s.plan, checkIns: s.checkIns, closedDates: s.closedDates, history: s.history };
  };
  const toDoc = (): PlanDocument => ({ schemaVersion: 1, ...doc() });

  const applySnapshot = (snap: Snapshot | null) => {
    if (!snap) {
      set({
        draft: emptyDraft(),
        profile: defaultProfile(),
        modules: [],
        exams: [],
        plan: null,
        checkIns: [],
        closedDates: [],
        history: [],
        settings: emptySettings,
        pending: null,
        undo: null,
      });
      return;
    }
    set({
      draft: { ...emptyDraft(), ...snap.draft },
      settings: { ...emptySettings, ...snap.settings },
      pending: null,
      undo: null,
      ...(snap.doc
        ? {
            profile: snap.doc.profile,
            modules: snap.doc.modules,
            exams: snap.doc.exams,
            plan: snap.doc.plan,
            checkIns: snap.doc.checkIns,
            closedDates: snap.doc.closedDates ?? [],
            history: snap.doc.history,
          }
        : {
            profile: defaultProfile(),
            modules: [],
            exams: [],
            plan: null,
            checkIns: [],
            closedDates: [],
            history: [],
          }),
    });
  };

  return {
    hydrated: false,
    user: null,
    syncStatus: "idle",
    lastSyncedAt: null,
    draft: emptyDraft(),
    profile: defaultProfile(),
    modules: [],
    exams: [],
    plan: null,
    checkIns: [],
    closedDates: [],
    history: [],
    settings: emptySettings,
    pending: null,
    undo: null,
    dismissedReplanOn: null,
    generating: false,
    error: null,

    async hydrate() {
      if (get().hydrated) return;
      const remote = await fetchRemoteProfile();
      if (!remote) {
        lastPersistedJson = "";
        set({ user: null, hydrated: true });
        return;
      }

      const start = startupSnapshot(remote.user.id, remote.profile, remote.updatedAt);
      applySnapshot(start.snapshot ?? (await userScopedRepository(remote.user.id).load()));
      // "" makes the save subscriber send the restored changes once hydrated
      lastPersistedJson = start.needsSave ? "" : JSON.stringify(buildSnapshot(get()));
      set({
        user: remote.user,
        lastSyncedAt: remote.updatedAt,
        syncStatus: remote.profile ? "saved" : "idle",
        hydrated: true,
      });
    },

    async applyAuthSession(user, remoteProfile, remoteUpdatedAt) {
      let snap = remoteProfile ?? null;
      let updatedAt = remoteUpdatedAt ?? null;
      if (!snap) {
        const fetched = await fetchRemoteProfile();
        if (fetched?.user.id === user.id) {
          snap = fetched.profile;
          updatedAt = fetched.updatedAt;
        }
      }
      const start = startupSnapshot(user.id, snap, updatedAt);
      applySnapshot(start.snapshot);
      lastPersistedJson = start.needsSave ? "" : JSON.stringify(buildSnapshot(get()));
      set({
        user,
        syncStatus: snap ? "saved" : "idle",
        lastSyncedAt: updatedAt ?? new Date().toISOString(),
        hydrated: true,
      });
    },

    setUser(user) {
      set({ user });
    },

    async signOut() {
      await flushSave(); // don't drop the last change
      lastPersistedJson = "";
      serverUpdatedAt = null;
      set({
        user: null,
        syncStatus: "idle",
        lastSyncedAt: null,
        hydrated: true,
        error: null,
      });
      applySnapshot(null);
      try {
        await fetch("/api/auth/logout", { method: "POST" });
      } catch {
        /* ignore network errors */
      }
    },

    setDraftRows(rows, meta) { set({ draft: { ...get().draft, ...meta, rows } }); },
    patchDraftRow(id, patch) { set({ draft: { ...get().draft, rows: get().draft.rows.map((r) => (r.id === id ? { ...r, ...patch } : r)) } }); },
    setProfile(patch) { set({ profile: { ...get().profile, ...patch } }); },

    initModulesFromDraft() {
      const rows = get().draft.rows.filter((r) => r.selected && r.code);
      const existing = new Map(get().modules.map((m) => [m.code, m]));
      const byCode = new Map<string, Module>();
      rows.forEach((r, i) => {
        if (byCode.has(r.code)) return;
        const prev = existing.get(r.code);
        byCode.set(r.code, prev ? { ...prev, name: r.name || prev.name } : defaultModule(`m-${r.id}`, r.code, r.name || r.code, i));
      });
      const modules = [...byCode.values()];
      const exams = examsFromRows(rows, (r) => byCode.get(r.code)!.id, get().profile.timezone);
      // keep module colours stable by exam order
      const sorted = [...modules].sort((a, b) => (rows.find((r) => r.code === a.code)?.date ?? "").localeCompare(rows.find((r) => r.code === b.code)?.date ?? ""));
      set({ modules: sorted.map((m, i) => ({ ...m, colorIndex: i % 12 })), exams });
    },

    patchModule(id, patch) { set({ modules: get().modules.map((m) => (m.id === id ? { ...m, ...patch } : m)) }); },
    applyToRemaining(fromId) {
      const mods = get().modules;
      const src = mods.find((m) => m.id === fromId);
      if (!src) return;
      const idx = mods.findIndex((m) => m.id === fromId);
      set({ modules: mods.map((m, i) => (i > idx ? { ...m, credits: src.credits, type: src.type, coverage: src.coverage, difficulty: src.difficulty, stance: src.stance, size: { ...src.size } } : m)) });
    },

    async generate() {
      set({ generating: true, error: null });
      try {
        const s = get();
        // A start date left over from an earlier session would plan sessions in the past: never start before today.
        const today = todayIn(s.profile.timezone);
        const planStart = !s.profile.planStart || s.profile.planStart < today ? today : s.profile.planStart;
        const profile = { ...s.profile, planStart };
        const now = nowIso(profile.timezone);
        // Starting today: don't schedule sessions in the past; begin at the next quarter hour (late at night that
        // leaves nothing today, which is right).
        const lp = localParts(now, profile.timezone);
        const from = profile.planStart === lp.date ? { date: lp.date, minute: Math.min(1440, Math.ceil((lp.minute + 1) / 15) * 15) } : undefined;
        const plan = await runGenerate({ profile, modules: s.modules, exams: s.exams, closedDates: s.closedDates, now, from });
        set({ plan, profile, checkIns: [], closedDates: s.closedDates, history: [{ at: nowIso(profile.timezone), summary: "Plan created" }], generating: false });
        return true;
      } catch (e) {
        set({ generating: false, error: e instanceof EngineError ? e.message : "Something went wrong building the plan." });
        return false;
      }
    },

    checkIn(blockId, status, fraction, understanding, actualMinutes) {
      const s = get();
      const completedFraction = status === "done" ? 1 : status === "skipped" ? 0 : (fraction ?? 0.5);
      const c: CheckIn = { blockId, at: nowIso(s.profile.timezone), status, completedFraction, understanding, actualMinutes };
      const checkIns = [...s.checkIns.filter((x) => x.blockId !== blockId), c];
      set({ checkIns, plan: s.plan ? applyCheckIns(s.plan, checkIns) : s.plan });
    },

    async previewReplan(reason, opts) {
      const s = get();
      if (!s.plan) return null;
      try {
        const r = await runReplan(toDoc(), nowIso(s.profile.timezone), opts);
        const pending = { ...r, reason };
        set({ pending, error: null });
        return pending;
      } catch (e) {
        set({ error: e instanceof Error ? e.message : "Couldn't update the plan." });
        return null;
      }
    },
    applyPending() {
      const s = get();
      if (!s.pending) return;
      const snapshot = doc();
      const closed = s.pending.reason === "sick" ? [...new Set([...s.closedDates, todayIn(s.profile.timezone)])] : s.closedDates;
      const d = s.pending.diff;
      const summary = `${d.moved.length} moved · ${d.added.length} added · ${d.removed.length} removed`;
      set({
        plan: s.pending.plan, closedDates: closed, pending: null,
        history: [...s.history, { at: nowIso(s.profile.timezone), summary: s.pending.reason === "sick" ? "Sick day: plan shifted" : `Plan updated (${summary})` }],
        undo: { label: s.pending.reason === "sick" ? "Today cleared" : "Plan updated", snapshot, until: Date.now() + 10_000 },
      });
    },
    discardPending() { set({ pending: null }); },
    async sickToday() {
      const p = await get().previewReplan("sick", { closeToday: true });
      if (p) get().applyPending();
    },
    async undoLast() {
      const u = get().undo;
      if (!u) return;
      set({ ...u.snapshot, undo: null });
    },
    dismissReplanBanner() { set({ dismissedReplanOn: todayIn(get().profile.timezone) }); },

    setSettings(p) { set({ settings: { ...get().settings, ...p } }); },
    exportJson() { return exportDocument(doc()); },
    importJson(text) {
      const d = parseDocument(text);
      set({ profile: d.profile, modules: d.modules, exams: d.exams, plan: d.plan, checkIns: d.checkIns, closedDates: d.closedDates, history: d.history, pending: null, error: null, undo: null });
    },
    reset() {
      const snapshot = doc();
      set({
        draft: emptyDraft(), profile: defaultProfile(), modules: [], exams: [], plan: null, checkIns: [], closedDates: [], history: [], pending: null,
        undo: { label: "Plan reset", snapshot, until: Date.now() + 10_000 },
      });
    },
  };
});

// persist after hydration: outbox (localStorage, immediately), then debounced to IndexedDB + database API
if (typeof window !== "undefined") {
  useApp.subscribe((s) => {
    if (!s.hydrated || !s.user) return;
    const snap = buildSnapshot(s);
    const json = JSON.stringify(snap);
    if (json === lastPersistedJson) return;
    lastPersistedJson = json;
    const userId = s.user.id;
    // synchronous, so even a reload in the next millisecond keeps the change
    writeOutbox(userId, json, serverUpdatedAt);
    pendingSave = { userId, snap, json };
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => void flushSave(), 350);
  });
  // closing, reloading or switching away from the tab: send the pending change now instead of waiting
  const flushNow = () => { if (pendingSave) void flushSave(true); };
  window.addEventListener("pagehide", flushNow);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flushNow(); });
}
