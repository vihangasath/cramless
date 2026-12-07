import { del, get, set } from "idb-keyval";
import { PlanDocumentSchema, type PlanDocument } from "@/schemas";
import type { DraftRow } from "@/lib/exams";

export interface Settings {
  theme: "system" | "light" | "dark";
  palette: string;
  readableFont: boolean;
  sounds: boolean;
}

/** Everything we persist locally: the exportable document plus onboarding draft + settings. */
export interface Snapshot {
  version: 1;
  draft: { rows: DraftRow[]; programme: string | null; programmes: string[]; periodLabel: string | null; ambiguity: string | null; warnings: string[] };
  doc: Omit<PlanDocument, "schemaVersion"> | null;
  settings: Settings;
}

/** Swap this for a SupabaseRepository later (docs/02 §2). */
export interface PlanRepository {
  load(): Promise<Snapshot | null>;
  save(s: Snapshot): Promise<void>;
  clear(): Promise<void>;
}

const KEY = "cramless:snapshot:v1";

export const indexedDbRepository: PlanRepository = {
  async load() {
    try {
      const raw = (await get(KEY)) as Snapshot | undefined;
      if (!raw || typeof raw !== "object" || raw.version !== 1) return null;
      if (raw.doc != null) {
        const parsed = PlanDocumentSchema.safeParse({ schemaVersion: 1, ...raw.doc });
        if (!parsed.success) return { ...raw, doc: null };
        const d = parsed.data;
        return { ...raw, doc: { profile: d.profile, modules: d.modules, exams: d.exams, plan: d.plan, checkIns: d.checkIns, closedDates: d.closedDates, history: d.history } };
      }
      return raw;
    } catch { return null; }
  },
  async save(s) {
    try { await set(KEY, s); } catch { /* storage full or blocked: keep working in memory */ }
  },
  async clear() {
    try { await del(KEY); } catch { /* ignore */ }
  },
};

export function exportDocument(doc: Omit<PlanDocument, "schemaVersion">): string {
  return JSON.stringify({ schemaVersion: 1, ...doc }, null, 2);
}

/** Validates an imported file. Throws a friendly Error when it can't be used. */
export function parseDocument(text: string): PlanDocument {
  let json: unknown;
  try { json = JSON.parse(text); } catch { throw new Error("That file isn't valid JSON."); }
  const r = PlanDocumentSchema.safeParse(json);
  if (!r.success) throw new Error("That doesn't look like a plan exported from here.");
  return r.data;
}
