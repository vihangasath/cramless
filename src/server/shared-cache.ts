import { ExtractionResultSchema, type ExtractionResult } from "@/schemas";
import { limits } from "@/config/site";

/** Level-1 shared cache in Supabase (PostgREST over fetch, no SDK). Fail-open: any error means "no cache", never a failed upload. */
const url = () => process.env.SUPABASE_URL?.replace(/\/$/, "");
const key = () => process.env.SUPABASE_SERVICE_ROLE_KEY;
export const sharedCacheEnabled = () => {
  const k = key();
  return !!(url() && k && !k.startsWith("sb_publish"));
};

const headers = () => ({ apikey: key()!, authorization: `Bearer ${key()!}`, "content-type": "application/json" });
const TIMEOUT = 4000;

export async function sharedGet(hash: string): Promise<ExtractionResult | null> {
  if (!sharedCacheEnabled()) return null;
  try {
    const since = new Date(Date.now() - limits.sharedCacheTtlMs).toISOString();
    const r = await fetch(`${url()}/rest/v1/timetable_cache?select=result&hash=eq.${encodeURIComponent(hash)}&created_at=gte.${encodeURIComponent(since)}&limit=1`, { headers: headers(), signal: AbortSignal.timeout(TIMEOUT) });
    if (!r.ok) return null;
    const rows = (await r.json()) as { result: unknown }[];
    const parsed = ExtractionResultSchema.safeParse(rows[0]?.result); // never trust stored data blindly
    if (!parsed.success) return null;
    void fetch(`${url()}/rest/v1/rpc/bump_timetable_hit`, { method: "POST", headers: headers(), body: JSON.stringify({ h: hash }), signal: AbortSignal.timeout(TIMEOUT) }).catch(() => {});
    return parsed.data;
  } catch { return null; }
}

export async function sharedPut(hash: string, result: ExtractionResult): Promise<void> {
  if (!sharedCacheEnabled()) return;
  const now = new Date().toISOString();
  try {
    await fetch(`${url()}/rest/v1/timetable_cache?on_conflict=hash`, {
      method: "POST",
      headers: { ...headers(), prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({ hash, result, hits: 0, created_at: now, last_hit_at: now }),
      signal: AbortSignal.timeout(TIMEOUT),
    });
  } catch { /* best effort */ }
}
