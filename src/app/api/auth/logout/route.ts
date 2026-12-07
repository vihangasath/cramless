import { NextResponse } from "next/server";
import { clearSessionAndCookie } from "@/server/auth";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const res = NextResponse.json({ ok: true });
  await clearSessionAndCookie(req, res);
  return res;
}
