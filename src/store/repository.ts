import { del, get, set } from "idb-keyval";
import { PlanDocumentSchema, type AuthUser, type PlanDocument } from "@/schemas";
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

export interface PlanRepository {
  load(): Promise<Snapshot | null>;
  save(s: Snapshot): Promise<void>;
  clear(): Promise<void>;
}

const KEY_PREFIX = "cramless:snapshot:v1";

export function sanitizeSnapshot(raw: Snapshot | undefined): Snapshot | null {
  if (!raw || typeof raw !== "object" || raw.version !== 1) return null;
  if (raw.doc != null) {
    const parsed = PlanDocumentSchema.safeParse({ schemaVersion: 1, ...raw.doc });
    if (!parsed.success) return { ...raw, doc: null };
    const d = parsed.data;
    return {
      ...raw,
      doc: {
        profile: d.profile,
        modules: d.modules,
        exams: d.exams,
        plan: d.plan,
        checkIns: d.checkIns,
        closedDates: d.closedDates,
        history: d.history,
      },
    };
  }
  return raw;
}

export function userScopedRepository(userId?: string): PlanRepository {
  const key = userId ? `${KEY_PREFIX}:${userId}` : KEY_PREFIX;
  return {
    async load() {
      try {
        const raw = (await get(key)) as Snapshot | undefined;
        return sanitizeSnapshot(raw);
      } catch {
        return null;
      }
    },
    async save(s) {
      try {
        await set(key, s);
      } catch {
        /* storage full or blocked: keep working in memory */
      }
    },
    async clear() {
      try {
        await del(key);
      } catch {
        /* ignore */
      }
    },
  };
}

export const indexedDbRepository: PlanRepository = userScopedRepository();

export interface RemoteProfileResponse {
  user: AuthUser;
  profile: Snapshot | null;
  updatedAt: string | null;
}

export async function fetchRemoteProfile(): Promise<RemoteProfileResponse | null> {
  try {
    const res = await fetch("/api/profile", { cache: "no-store" });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      user?: AuthUser;
      profile?: Snapshot | null;
      updatedAt?: string | null;
    };
    if (!json.user) return null;
    return {
      user: json.user,
      profile: json.profile ? sanitizeSnapshot(json.profile) : null,
      updatedAt: json.updatedAt ?? null,
    };
  } catch {
    return null;
  }
}

/** `json` is JSON.stringify(s) when the caller already has it. `keepalive` lets the request outlive the page
 * (browsers cap keepalive bodies at 64 KB in total, so the caller only asks for it when the body is small). */
export async function saveRemoteProfile(s: Snapshot, opts: { json?: string; keepalive?: boolean } = {}): Promise<string | null> {
  const res = await fetch("/api/profile", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: opts.json ?? JSON.stringify(s),
    keepalive: opts.keepalive,
  });
  if (!res.ok) throw new Error(`Save failed (${res.status})`);
  const json = (await res.json()) as { updatedAt?: string };
  return json.updatedAt ?? new Date().toISOString();
}

export function exportDocument(doc: Omit<PlanDocument, "schemaVersion">): string {
  return JSON.stringify({ schemaVersion: 1, ...doc }, null, 2);
}

/** Validates an imported file. Throws a friendly Error when it can't be used. */
export function parseDocument(text: string): PlanDocument {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error("That file isn't valid JSON.");
  }
  const r = PlanDocumentSchema.safeParse(json);
  if (!r.success) throw new Error("That doesn't look like a plan exported from here.");
  return r.data;
}
