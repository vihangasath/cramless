import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  signSessionCookieValue,
  verifySessionCookieValue,
} from "@/lib/session-cookie";
import type { AuthUser } from "@/schemas";
import { createSession, deleteSession, findValidSessionUser } from "./db";

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const actual = scryptSync(password, salt, 64);
    const expected = Buffer.from(keyHex, "hex");
    if (actual.length !== expected.length) return false;
    return timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export function hashSessionToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

export function newUserId(): string {
  return `usr_${randomUUID()}`;
}

function isHttpsRequest(req?: Request): boolean {
  if (!req) return false;
  const proto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (proto) return proto === "https";
  try {
    return new URL(req.url).protocol === "https:";
  } catch {
    return false;
  }
}

export async function issueSessionCookie(req: Request, res: NextResponse, userId: string): Promise<void> {
  const rawToken = randomBytes(32).toString("hex");
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();
  await createSession(userId, tokenHash, expiresAt);
  const signed = await signSessionCookieValue(rawToken);
  res.cookies.set(SESSION_COOKIE_NAME, signed, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
    secure: isHttpsRequest(req),
  });
}

export async function clearSessionAndCookie(req: Request, res: NextResponse): Promise<void> {
  const store = await cookies();
  const raw = await verifySessionCookieValue(store.get(SESSION_COOKIE_NAME)?.value);
  if (raw) {
    await deleteSession(hashSessionToken(raw));
  }
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    secure: isHttpsRequest(req),
  });
}

/** Looks up the active authenticated user from the signed `cramless_session` cookie. */
export async function getAuthenticatedUser(req?: Request): Promise<AuthUser | null> {
  let rawCookie: string | undefined;
  if (req) {
    const header = req.headers.get("cookie") ?? "";
    for (const part of header.split(";")) {
      const idx = part.indexOf("=");
      if (idx === -1) continue;
      if (part.slice(0, idx).trim() === SESSION_COOKIE_NAME) {
        try {
          rawCookie = decodeURIComponent(part.slice(idx + 1).trim());
        } catch {
          return null; // malformed cookie: treat as signed out instead of a 500
        }
        break;
      }
    }
  } else {
    const store = await cookies();
    rawCookie = store.get(SESSION_COOKIE_NAME)?.value;
  }

  const rawToken = await verifySessionCookieValue(rawCookie);
  if (!rawToken) return null;
  return findValidSessionUser(hashSessionToken(rawToken));
}
