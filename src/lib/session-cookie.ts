export const SESSION_COOKIE_NAME = "cramless_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

function getSessionSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "cramless-local-dev-session-secret-change-in-prod"
  );
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/** Signs a random session token (`rawToken.hmacHex`) using Web Crypto HMAC-SHA256. */
export async function signSessionCookieValue(rawToken: string): Promise<string> {
  const key = await importHmacKey(getSessionSecret());
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(rawToken));
  return `${rawToken}.${toHex(sig)}`;
}

/** Verifies `rawToken.hmacHex` cleanly in both Edge Middleware and Node route handlers. */
export async function verifySessionCookieValue(cookieValue: string | undefined | null): Promise<string | null> {
  if (!cookieValue) return null;
  const dot = cookieValue.indexOf(".");
  if (dot <= 0) return null;
  const rawToken = cookieValue.slice(0, dot);
  const sigHex = cookieValue.slice(dot + 1);
  if (!/^[a-f0-9]{32,128}$/i.test(rawToken) || !/^[a-f0-9]{64}$/i.test(sigHex)) {
    return null;
  }
  try {
    const key = await importHmacKey(getSessionSecret());
    const expected = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(rawToken));
    return timingSafeHexEqual(sigHex.toLowerCase(), toHex(expected)) ? rawToken : null;
  } catch {
    return null;
  }
}

/** Sanitizes post-login redirect targets to relative on-site paths only. */
export function safeNextPath(nextParam: string | null | undefined, fallback = "/app"): string {
  if (!nextParam) return fallback;
  const trimmed = nextParam.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return fallback;
  }
  if (trimmed === "/login" || trimmed === "/register") return fallback;
  return trimmed;
}
