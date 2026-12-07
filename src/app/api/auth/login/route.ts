import { NextResponse } from "next/server";
import { LoginInputSchema } from "@/schemas";
import { issueSessionCookie, verifyPassword } from "@/server/auth";
import { findUserByEmail, getUserProfileSnapshot, publicUser } from "@/server/db";

export const runtime = "nodejs";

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

  const record = await findUserByEmail(parsed.data.email);
  if (!record || !verifyPassword(parsed.data.password, record.passwordHash)) {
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
  });
  await issueSessionCookie(req, res, user.id);
  return res;
}
