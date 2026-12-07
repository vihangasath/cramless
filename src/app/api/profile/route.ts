import { NextResponse } from "next/server";
import { ProfileSnapshotPayloadSchema } from "@/schemas";
import { getAuthenticatedUser } from "@/server/auth";
import { getUserProfileSnapshot, saveUserProfileSnapshot } from "@/server/db";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const user = await getAuthenticatedUser(req);
  if (!user) {
    return NextResponse.json({ error: "unauthorized", message: "Please sign in to access your profile." }, { status: 401 });
  }
  const stored = await getUserProfileSnapshot(user.id);
  return NextResponse.json({
    user,
    profile: stored?.snapshot ?? null,
    updatedAt: stored?.updatedAt ?? null,
  });
}

export async function PUT(req: Request) {
  const user = await getAuthenticatedUser(req);
  if (!user) {
    return NextResponse.json({ error: "unauthorized", message: "Please sign in to save your schedule." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad_request", message: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = ProfileSnapshotPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation_error", message: "Schedule data could not be validated." },
      { status: 400 },
    );
  }

  const updatedAt = await saveUserProfileSnapshot(user.id, parsed.data);
  return NextResponse.json({ ok: true, updatedAt });
}
