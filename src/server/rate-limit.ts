/** Best-effort client address for rate-limit keys (first proxy hop, as set by the hosting platform). */
export const clientIp = (req: Request): string =>
  req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip")?.trim() || "local";

/** In-memory sliding-window limiter. Fine for one server instance; swap for Upstash/Vercel KV in production. */
const hits = new Map<string, number[]>();
const MAX_KEYS = 5000;

export function rateLimit(key: string, limits: Array<{ windowMs: number; max: number }>): { ok: boolean; retryAfterSec: number } {
  if (limits.length === 0) return { ok: true, retryAfterSec: 0 };
  const now = Date.now();
  const longest = Math.max(0, ...limits.map((l) => l.windowMs));
  if (hits.size >= MAX_KEYS) {
    for (const [k, ts] of hits) if (ts.every((t) => now - t >= longest)) hits.delete(k);
  }
  const list = (hits.get(key) ?? []).filter((t) => now - t < longest);
  for (const l of limits) {
    const recent = list.filter((t) => now - t < l.windowMs);
    if (recent.length >= l.max) {
      hits.set(key, list);
      return { ok: false, retryAfterSec: Math.max(1, Math.ceil((l.windowMs - (now - recent[0])) / 1000)) };
    }
  }
  list.push(now);
  hits.set(key, list);
  return { ok: true, retryAfterSec: 0 };
}
