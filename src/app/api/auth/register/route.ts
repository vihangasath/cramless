import { NextResponse } from "next/server";
import { RegisterInputSchema } from "@/schemas";
import { hashPassword, issueSessionCookie, newUserId } from "@/server/auth";
import { createUser, publicUser, saveUserProfileSnapshot } from "@/server/db";
import { clientIp, rateLimit } from "@/server/rate-limit";

export const runtime = "nodejs";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad_request", message: "Invalid request body." }, { status: 400 });
  }

  const parsed = RegisterInputSchema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0]?.message ?? "Please check your registration details.";
    return NextResponse.json({ error: "validation_error", message: first }, { status: 400 });
  }

  const rl = rateLimit(`register:${clientIp(req)}`, [{ windowMs: 3_600_000, max: 10 }]);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "rate_limited", message: "Too many new accounts from this network. Please try again later." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } },
    );
  }

  try {
    const userId = newUserId();
    const created = await createUser({
      id: userId,
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash: hashPassword(parsed.data.password),
    });

    await saveUserProfileSnapshot(userId, {
      version: 1,
      draft: { rows: [], programme: null, programmes: [], periodLabel: null, ambiguity: null, warnings: [] },
      doc: null,
      settings: { theme: "light", palette: "forest-lime", readableFont: false, sounds: false },
    });

    const user = publicUser(created);
    const res = NextResponse.json({ user }, { status: 201 });
    await issueSessionCookie(req, res, user.id);
    return res;
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    if (msg === "EMAIL_TAKEN") {
      return NextResponse.json(
        { error: "email_taken", message: "An account with that email already exists. Try signing in instead." },
        { status: 409 },
      );
    }
    return NextResponse.json(
      { error: "server_error", message: "Could not create your account right now. Please try again." },
      { status: 500 },
    );
  }
}
