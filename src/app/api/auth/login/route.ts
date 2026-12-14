import { NextResponse } from "next/server";
import { LoginInputSchema } from "@/schemas";
import { hashPassword, issueSessionCookie, verifyPassword } from "@/server/auth";
import { findUserByEmail, getUserProfileSnapshot, publicUser } from "@/server/db";
import { clientIp, rateLimit } from "@/server/rate-limit";

export const runtime = "nodejs";

const DUMMY_HASH = hashPassword("timing-equaliser-not-a-real-password");

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad_request", message: "Invalid request body." }, { status: 400 });
  }

  const parsed = LoginInputSchema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0]?.message ?? "Please check your email and password.";
    return NextResponse.json({ error: "validation_error", message: first }, { status: 400 });
  }

  // slow down password guessing: per address, and per account across addresses
  const rl = rateLimit(`login:${clientIp(req)}`, [{ windowMs: 60_000, max: 10 }, { windowMs: 3_600_000, max: 60 }]);
  const rlEmail = rl.ok ? rateLimit(`login-email:${parsed.data.email.trim().toLowerCase()}`, [{ windowMs: 900_000, max: 10 }]) : rl;
  if (!rlEmail.ok) {
    return NextResponse.json(
      { error: "rate_limited", message: "Too many sign-in attempts. Please wait a few minutes and try again." },
      { status: 429, headers: { "Retry-After": String(rlEmail.retryAfterSec) } },
    );
  }

  const record = await findUserByEmail(parsed.data.email);
  // always run the (slow) hash check so the response time doesn't reveal whether the email exists
  const ok = verifyPassword(parsed.data.password, record?.passwordHash ?? DUMMY_HASH);
  if (!record || !ok) {
    return NextResponse.json(
      { error: "invalid_credentials", message: "Incorrect email or password." },
      { status: 401 },
    );
  }

  const user = publicUser(record);
  const stored = await getUserProfileSnapshot(user.id);
  const res = NextResponse.json({
    user,
    hasPlan: Boolean(stored?.snapshot.doc?.plan),
    profile: stored?.snapshot ?? null,
    updatedAt: stored?.updatedAt ?? null,
  });
  await issueSessionCookie(req, res, user.id);
  return res;
}
