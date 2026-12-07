import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { AuthUser, PlanTier, ProfileSnapshotPayload, SubscriptionStatus } from "@/schemas";
import { ProfileSnapshotPayloadSchema } from "@/schemas";

export interface UserRecord extends AuthUser {
  passwordHash: string;
}

export interface StoredProfileRecord {
  snapshot: ProfileSnapshotPayload;
  updatedAt: string;
}

const TIMEOUT_MS = 4500;

function supabaseConfig() {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  // Ignore publishable/anon keys so RLS-protected app tables fail cleanly to local SQLite
  if (!url || !key || key.startsWith("sb_publish")) return null;
  return { url, key };
}

function supabaseHeaders(key: string) {
  return {
    apikey: key,
    authorization: `Bearer ${key}`,
    "content-type": "application/json",
  };
}

type DbMode = "sqlite" | "supabase";
let cachedMode: DbMode | null = null;
let cachedModePath = "";

function getDbPath(): string {
  return process.env.CRAMLESS_DB_PATH || path.join(process.cwd(), ".data", "cramless.db");
}

let sqliteInstance: DatabaseSync | null = null;
let sqlitePath = "";

function getSqlite(): DatabaseSync {
  const target = getDbPath();
  if (sqliteInstance && sqlitePath === target) return sqliteInstance;
  if (target !== ":memory:") {
    mkdirSync(path.dirname(target), { recursive: true });
  }
  const db = new DatabaseSync(target);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS app_users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      plan_tier TEXT NOT NULL DEFAULT 'free',
      subscription_status TEXT NOT NULL DEFAULT 'inactive',
      billing_customer_id TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS app_sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_app_sessions_user_id ON app_sessions(user_id);

    CREATE TABLE IF NOT EXISTS study_profiles (
      user_id TEXT PRIMARY KEY REFERENCES app_users(id) ON DELETE CASCADE,
      draft_json TEXT NOT NULL,
      doc_json TEXT,
      settings_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);
  sqliteInstance = db;
  sqlitePath = target;
  return db;
}

/** Reset cached handles/mode (useful for tests switching CRAMLESS_DB_PATH). */
export function resetDbCacheForTests() {
  cachedMode = null;
  cachedModePath = "";
  if (sqliteInstance) {
    try {
      sqliteInstance.close();
    } catch {
      /* ignore */
    }
  }
  sqliteInstance = null;
  sqlitePath = "";
}

async function resolveMode(): Promise<DbMode> {
  if (process.env.CRAMLESS_DB_PATH) return "sqlite";
  const sb = supabaseConfig();
  if (!sb) return "sqlite";
  const signature = `${sb.url}|${sb.key.slice(0, 14)}`;
  if (cachedMode && cachedModePath === signature) return cachedMode;
  try {
    const r = await fetch(`${sb.url}/rest/v1/app_users?select=id&limit=1`, {
      headers: supabaseHeaders(sb.key),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    cachedMode = r.ok ? "supabase" : "sqlite";
  } catch {
    cachedMode = "sqlite";
  }
  cachedModePath = signature;
  return cachedMode;
}

function rowToUserRecord(row: Record<string, unknown>): UserRecord {
  return {
    id: String(row.id),
    email: String(row.email),
    name: String(row.name),
    passwordHash: String(row.password_hash),
    planTier: (row.plan_tier === "pro" ? "pro" : "free") as PlanTier,
    subscriptionStatus: (["inactive", "trialing", "active", "past_due", "canceled"].includes(
      String(row.subscription_status),
    )
      ? String(row.subscription_status)
      : "inactive") as SubscriptionStatus,
    billingCustomerId: row.billing_customer_id ? String(row.billing_customer_id) : null,
    createdAt: String(row.created_at),
  };
}

export function publicUser(u: UserRecord): AuthUser {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    planTier: u.planTier,
    subscriptionStatus: u.subscriptionStatus,
    billingCustomerId: u.billingCustomerId,
    createdAt: u.createdAt,
  };
}

export async function createUser(input: {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
}): Promise<UserRecord> {
  const now = new Date().toISOString();
  const mode = await resolveMode();

  if (mode === "supabase") {
    const sb = supabaseConfig()!;
    const r = await fetch(`${sb.url}/rest/v1/app_users`, {
      method: "POST",
      headers: { ...supabaseHeaders(sb.key), prefer: "return=representation" },
      body: JSON.stringify({
        id: input.id,
        email: input.email.toLowerCase(),
        name: input.name,
        password_hash: input.passwordHash,
        plan_tier: "free",
        subscription_status: "inactive",
        billing_customer_id: null,
        created_at: now,
        updated_at: now,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (r.status === 409) throw new Error("EMAIL_TAKEN");
    if (!r.ok) throw new Error(`DB_ERROR:${r.status}`);
    const rows = (await r.json()) as Record<string, unknown>[];
    return rowToUserRecord(rows[0]!);
  }

  const db = getSqlite();
  try {
    db.prepare(
      `INSERT INTO app_users (id, email, name, password_hash, plan_tier, subscription_status, billing_customer_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'free', 'inactive', NULL, ?, ?)`,
    ).run(input.id, input.email.toLowerCase(), input.name, input.passwordHash, now, now);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (msg.includes("UNIQUE") || msg.includes("PRIMARY")) {
      throw new Error("EMAIL_TAKEN");
    }
    throw e;
  }
  const created = db
    .prepare(`SELECT * FROM app_users WHERE id = ? LIMIT 1`)
    .get(input.id) as Record<string, unknown>;
  return rowToUserRecord(created);
}

export async function findUserByEmail(email: string): Promise<UserRecord | null> {
  const clean = email.trim().toLowerCase();
  const mode = await resolveMode();

  if (mode === "supabase") {
    const sb = supabaseConfig()!;
    const r = await fetch(
      `${sb.url}/rest/v1/app_users?email=eq.${encodeURIComponent(clean)}&limit=1`,
      { headers: supabaseHeaders(sb.key), signal: AbortSignal.timeout(TIMEOUT_MS) },
    );
    if (!r.ok) return null;
    const rows = (await r.json()) as Record<string, unknown>[];
    return rows[0] ? rowToUserRecord(rows[0]) : null;
  }

  const db = getSqlite();
  const row = db
    .prepare(`SELECT * FROM app_users WHERE email = ? LIMIT 1`)
    .get(clean) as Record<string, unknown> | undefined;
  return row ? rowToUserRecord(row) : null;
}

export async function findUserById(userId: string): Promise<UserRecord | null> {
  const mode = await resolveMode();

  if (mode === "supabase") {
    const sb = supabaseConfig()!;
    const r = await fetch(
      `${sb.url}/rest/v1/app_users?id=eq.${encodeURIComponent(userId)}&limit=1`,
      { headers: supabaseHeaders(sb.key), signal: AbortSignal.timeout(TIMEOUT_MS) },
    );
    if (!r.ok) return null;
    const rows = (await r.json()) as Record<string, unknown>[];
    return rows[0] ? rowToUserRecord(rows[0]) : null;
  }

  const db = getSqlite();
  const row = db
    .prepare(`SELECT * FROM app_users WHERE id = ? LIMIT 1`)
    .get(userId) as Record<string, unknown> | undefined;
  return row ? rowToUserRecord(row) : null;
}

export async function updateUserAccount(
  userId: string,
  patch: {
    name?: string;
    planTier?: PlanTier;
    subscriptionStatus?: SubscriptionStatus;
    billingCustomerId?: string | null;
  },
): Promise<AuthUser | null> {
  const now = new Date().toISOString();
  const mode = await resolveMode();

  if (mode === "supabase") {
    const sb = supabaseConfig()!;
    const payload: Record<string, unknown> = { updated_at: now };
    if (patch.name !== undefined) payload.name = patch.name;
    if (patch.planTier !== undefined) payload.plan_tier = patch.planTier;
    if (patch.subscriptionStatus !== undefined) payload.subscription_status = patch.subscriptionStatus;
    if (patch.billingCustomerId !== undefined) payload.billing_customer_id = patch.billingCustomerId;

    const r = await fetch(
      `${sb.url}/rest/v1/app_users?id=eq.${encodeURIComponent(userId)}`,
      {
        method: "PATCH",
        headers: { ...supabaseHeaders(sb.key), prefer: "return=representation" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      },
    );
    if (!r.ok) return null;
    const rows = (await r.json()) as Record<string, unknown>[];
    return rows[0] ? publicUser(rowToUserRecord(rows[0])) : null;
  }

  const db = getSqlite();
  const cur = await findUserById(userId);
  if (!cur) return null;
  db.prepare(
    `UPDATE app_users
     SET name = ?, plan_tier = ?, subscription_status = ?, billing_customer_id = ?, updated_at = ?
     WHERE id = ?`,
  ).run(
    patch.name ?? cur.name,
    patch.planTier ?? cur.planTier,
    patch.subscriptionStatus ?? cur.subscriptionStatus,
    patch.billingCustomerId !== undefined ? patch.billingCustomerId : cur.billingCustomerId,
    now,
    userId,
  );
  const updated = await findUserById(userId);
  return updated ? publicUser(updated) : null;
}

export async function createSession(
  userId: string,
  tokenHash: string,
  expiresAt: string,
): Promise<void> {
  const now = new Date().toISOString();
  const mode = await resolveMode();

  if (mode === "supabase") {
    const sb = supabaseConfig()!;
    const r = await fetch(`${sb.url}/rest/v1/app_sessions`, {
      method: "POST",
      headers: { ...supabaseHeaders(sb.key), prefer: "return=minimal" },
      body: JSON.stringify({
        token_hash: tokenHash,
        user_id: userId,
        expires_at: expiresAt,
        created_at: now,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!r.ok) throw new Error(`SESSION_CREATE_FAILED:${r.status}`);
    return;
  }

  const db = getSqlite();
  db.prepare(
    `INSERT INTO app_sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)`,
  ).run(tokenHash, userId, expiresAt, now);
}

export async function findValidSessionUser(tokenHash: string): Promise<AuthUser | null> {
  const now = new Date().toISOString();
  const mode = await resolveMode();

  if (mode === "supabase") {
    const sb = supabaseConfig()!;
    const r = await fetch(
      `${sb.url}/rest/v1/app_sessions?token_hash=eq.${encodeURIComponent(tokenHash)}&expires_at=gt.${encodeURIComponent(now)}&limit=1`,
      { headers: supabaseHeaders(sb.key), signal: AbortSignal.timeout(TIMEOUT_MS) },
    );
    if (!r.ok) return null;
    const rows = (await r.json()) as { user_id?: string }[];
    const userId = rows[0]?.user_id;
    if (!userId) return null;
    const user = await findUserById(userId);
    return user ? publicUser(user) : null;
  }

  const db = getSqlite();
  const row = db
    .prepare(
      `SELECT u.* FROM app_sessions s
       JOIN app_users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?
       LIMIT 1`,
    )
    .get(tokenHash, now) as Record<string, unknown> | undefined;
  return row ? publicUser(rowToUserRecord(row)) : null;
}

export async function deleteSession(tokenHash: string): Promise<void> {
  const mode = await resolveMode();

  if (mode === "supabase") {
    const sb = supabaseConfig()!;
    await fetch(
      `${sb.url}/rest/v1/app_sessions?token_hash=eq.${encodeURIComponent(tokenHash)}`,
      {
        method: "DELETE",
        headers: supabaseHeaders(sb.key),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      },
    ).catch(() => {});
    return;
  }

  const db = getSqlite();
  db.prepare(`DELETE FROM app_sessions WHERE token_hash = ?`).run(tokenHash);
}

function parseSnapshotFields(
  draftRaw: unknown,
  docRaw: unknown,
  settingsRaw: unknown,
): ProfileSnapshotPayload | null {
  try {
    const draft = typeof draftRaw === "string" ? JSON.parse(draftRaw) : draftRaw;
    const doc =
      docRaw == null ? null : typeof docRaw === "string" ? JSON.parse(docRaw) : docRaw;
    const settings =
      typeof settingsRaw === "string" ? JSON.parse(settingsRaw) : settingsRaw;
    const parsed = ProfileSnapshotPayloadSchema.safeParse({
      version: 1,
      draft,
      doc,
      settings,
    });
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function getUserProfileSnapshot(
  userId: string,
): Promise<StoredProfileRecord | null> {
  const mode = await resolveMode();

  if (mode === "supabase") {
    const sb = supabaseConfig()!;
    const r = await fetch(
      `${sb.url}/rest/v1/study_profiles?user_id=eq.${encodeURIComponent(userId)}&limit=1`,
      { headers: supabaseHeaders(sb.key), signal: AbortSignal.timeout(TIMEOUT_MS) },
    );
    if (!r.ok) return null;
    const rows = (await r.json()) as {
      draft_json: unknown;
      doc_json: unknown;
      settings_json: unknown;
      updated_at: string;
    }[];
    const row = rows[0];
    if (!row) return null;
    const snapshot = parseSnapshotFields(row.draft_json, row.doc_json, row.settings_json);
    if (!snapshot) return null;
    return { snapshot, updatedAt: String(row.updated_at) };
  }

  const db = getSqlite();
  const row = db
    .prepare(
      `SELECT draft_json, doc_json, settings_json, updated_at
       FROM study_profiles WHERE user_id = ? LIMIT 1`,
    )
    .get(userId) as
    | {
        draft_json: string;
        doc_json: string | null;
        settings_json: string;
        updated_at: string;
      }
    | undefined;
  if (!row) return null;
  const snapshot = parseSnapshotFields(row.draft_json, row.doc_json, row.settings_json);
  if (!snapshot) return null;
  return { snapshot, updatedAt: row.updated_at };
}

export async function saveUserProfileSnapshot(
  userId: string,
  snapshot: ProfileSnapshotPayload,
): Promise<string> {
  const now = new Date().toISOString();
  const mode = await resolveMode();

  if (mode === "supabase") {
    const sb = supabaseConfig()!;
    const r = await fetch(`${sb.url}/rest/v1/study_profiles?on_conflict=user_id`, {
      method: "POST",
      headers: {
        ...supabaseHeaders(sb.key),
        prefer: "resolution=merge-duplicates,return=minimal",
      },
      body: JSON.stringify({
        user_id: userId,
        draft_json: snapshot.draft,
        doc_json: snapshot.doc,
        settings_json: snapshot.settings,
        updated_at: now,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!r.ok) throw new Error(`PROFILE_SAVE_FAILED:${r.status}`);
    return now;
  }

  const db = getSqlite();
  db.prepare(
    `INSERT INTO study_profiles (user_id, draft_json, doc_json, settings_json, updated_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       draft_json = excluded.draft_json,
       doc_json = excluded.doc_json,
       settings_json = excluded.settings_json,
       updated_at = excluded.updated_at`,
  ).run(
    userId,
    JSON.stringify(snapshot.draft),
    snapshot.doc ? JSON.stringify(snapshot.doc) : null,
    JSON.stringify(snapshot.settings),
    now,
  );
  return now;
}
