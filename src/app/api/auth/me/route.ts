import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/server/auth";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const user = await getAuthenticatedUser(req);
  if (!user) {
    return NextResponse.json({ error: "unauthorized", message: "Please sign in." }, { status: 401 });
  }
  return NextResponse.json({ user });
}
