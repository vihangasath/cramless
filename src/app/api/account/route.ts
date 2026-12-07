import { NextResponse } from "next/server";
import { UpdateAccountInputSchema } from "@/schemas";
import { getAuthenticatedUser } from "@/server/auth";
import { updateUserAccount } from "@/server/db";

export const runtime = "nodejs";

export async function PATCH(req: Request) {
  const user = await getAuthenticatedUser(req);
  if (!user) {
    return NextResponse.json({ error: "unauthorized", message: "Please sign in." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad_request", message: "Invalid request body." }, { status: 400 });
  }

  const parsed = UpdateAccountInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation_error", message: parsed.error.issues[0]?.message ?? "Invalid name." },
      { status: 400 },
    );
  }

  const updated = await updateUserAccount(user.id, { name: parsed.data.name });
  if (!updated) {
    return NextResponse.json({ error: "not_found", message: "Account not found." }, { status: 404 });
  }
  return NextResponse.json({ user: updated });
}
