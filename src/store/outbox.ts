import { applyCheckIns } from "@/engine";
import type { CheckIn } from "@/schemas";
import { sanitizeSnapshot, type Snapshot } from "./repository";

/**
 * Changes not yet confirmed by the server. Written synchronously to localStorage on every change, so a reload,
 * closed tab, crash or failed save can't lose them; cleared once the server confirms the save.
 * `base` is the server's updatedAt the changes were made on top of.
 */
export interface Outbox {
  snapshot: Snapshot;
  base: string | null;
}

const KEY_PREFIX = "cramless:unsaved:v1";
const key = (userId: string) => `${KEY_PREFIX}:${userId}`;

export function readOutbox(userId: string): Outbox | null {
  try {
    const raw = localStorage.getItem(key(userId));
    if (!raw) return null;
    const o = JSON.parse(raw) as Partial<Outbox>;
    const snapshot = sanitizeSnapshot(o.snapshot);
    if (!snapshot) return null;
    return { snapshot, base: typeof o.base === "string" ? o.base : null };
  } catch {
    return null;
  }
}

/** `snapshotJson` is JSON.stringify(snapshot), passed in because the caller already has it. */
export function writeOutbox(userId: string, snapshotJson: string, base: string | null): void {
  try {
    localStorage.setItem(key(userId), `{"base":${JSON.stringify(base)},"snapshot":${snapshotJson}}`);
  } catch {
    /* storage full or blocked: IndexedDB + server save still run */
  }
}

export function clearOutbox(userId: string): void {
  try {
    localStorage.removeItem(key(userId));
  } catch {
    /* ignore */
  }
}

/**
 * Decides what to load at startup from the server copy and any unsaved local changes.
 * - Server unchanged since the local changes were made → the local copy wins (it's strictly newer).
 * - Server changed (another device saved) → keep the server copy, and add the local check-ins it doesn't have yet
 *   for sessions that still exist in its plan. Check-ins are the one thing that can't be redone from memory.
 * `needsSave` says whether the result differs from the server and should be saved.
 */
export function resolveStartup(
  remote: Snapshot | null,
  remoteUpdatedAt: string | null,
  outbox: Outbox | null,
): { snapshot: Snapshot | null; needsSave: boolean } {
  if (!outbox) return { snapshot: remote, needsSave: false };
  if (!remote || outbox.base === remoteUpdatedAt) return { snapshot: outbox.snapshot, needsSave: true };

  const doc = remote.doc, local = outbox.snapshot.doc;
  if (!doc?.plan || !local?.checkIns.length) return { snapshot: remote, needsSave: false };
  const blockIds = new Set(doc.plan.days.flatMap((d) => d.blocks.map((b) => b.id)));
  const byBlock = new Map<string, CheckIn>(doc.checkIns.map((c) => [c.blockId, c]));
  let added = 0;
  for (const c of local.checkIns) {
    const theirs = byBlock.get(c.blockId);
    if (!blockIds.has(c.blockId) || (theirs && Date.parse(theirs.at) >= Date.parse(c.at))) continue;
    byBlock.set(c.blockId, c);
    added++;
  }
  if (!added) return { snapshot: remote, needsSave: false };
  const checkIns = [...byBlock.values()];
  return { snapshot: { ...remote, doc: { ...doc, checkIns, plan: applyCheckIns(doc.plan, checkIns) } }, needsSave: true };
}
