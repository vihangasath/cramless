import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { POST as registerPost } from "@/app/api/auth/register/route";
import { POST as loginPost } from "@/app/api/auth/login/route";
import { GET as meGet } from "@/app/api/auth/me/route";
import { GET as profileGet, PUT as profilePut } from "@/app/api/profile/route";
import { PATCH as accountPatch } from "@/app/api/account/route";
import { safeNextPath, signSessionCookieValue, verifySessionCookieValue } from "@/lib/session-cookie";
import { defaultModule, defaultProfile } from "@/lib/defaults";
import { generatePlan } from "@/engine";
import { buildSampleTimetable } from "@/lib/sample-timetable";
import { examsFromRows, rowsFromExtraction, selectForProgramme } from "@/lib/exams";
import { hashPassword, verifyPassword } from "../auth";
import { resetDbCacheForTests, updateUserAccount } from "../db";

function extractCookieHeader(res: Response): string {
  const setCookie = res.headers.get("set-cookie");
  if (!setCookie) throw new Error("Missing Set-Cookie header");
  return setCookie.split(";")[0]!;
}

describe("auth, sessions, and per-user profile database", () => {
  let tempDir = "";
  const prevDbPath = process.env.CRAMLESS_DB_PATH;

  beforeAll(() => {
    tempDir = mkdtempSync(path.join(tmpdir(), "cramless-auth-test-"));
    process.env.CRAMLESS_DB_PATH = path.join(tempDir, "test.db");
    resetDbCacheForTests();
  });

  afterAll(() => {
    resetDbCacheForTests();
    if (prevDbPath === undefined) delete process.env.CRAMLESS_DB_PATH;
    else process.env.CRAMLESS_DB_PATH = prevDbPath;
    if (tempDir) rmSync(tempDir, { recursive: true, force: true });
  });

  it("hashes and verifies passwords cleanly", () => {
    const h = hashPassword("StrongPass123!");
    expect(verifyPassword("StrongPass123!", h)).toBe(true);
    expect(verifyPassword("WrongPass!", h)).toBe(false);
  });

  it("signs and verifies session cookies and rejects tampering", async () => {
    const raw = "0123456789abcdef0123456789abcdef";
    const signed = await signSessionCookieValue(raw);
    expect(await verifySessionCookieValue(signed)).toBe(raw);
    expect(await verifySessionCookieValue(`${raw}.0000000000000000000000000000000000000000000000000000000000000000`)).toBeNull();
    expect(await verifySessionCookieValue("not-a-valid-cookie")).toBeNull();
  });

  it("sanitizes post-login next redirects", () => {
    expect(safeNextPath("/start")).toBe("/start");
    expect(safeNextPath("/app/calendar?view=day")).toBe("/app/calendar?view=day");
    expect(safeNextPath("https://evil.example/steal")).toBe("/app");
    expect(safeNextPath("//evil.example")).toBe("/app");
    expect(safeNextPath("/login")).toBe("/app");
  });

  it("registers users, enforces unique email, isolates per-user study plans, and supports profile updates", async () => {
    // 1. Register Student A
    const regA = await registerPost(
      new Request("http://localhost:3100/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Alice Student", email: "alice@example.edu", password: "Password123!" }),
      }),
    );
    expect(regA.status).toBe(201);
    const jsonA = (await regA.json()) as { user: { id: string; email: string; planTier: string; subscriptionStatus: string } };
    expect(jsonA.user.email).toBe("alice@example.edu");
    expect(jsonA.user.planTier).toBe("free");
    expect(jsonA.user.subscriptionStatus).toBe("inactive");
    const cookieA = extractCookieHeader(regA);

    // 2. Duplicate registration fails with 409
    const dupA = await registerPost(
      new Request("http://localhost:3100/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Alice Duplicate", email: "alice@example.edu", password: "Password123!" }),
      }),
    );
    expect(dupA.status).toBe(409);

    // 3. Unauthenticated profile check returns 401
    const unauth = await profileGet(new Request("http://localhost:3100/api/profile"));
    expect(unauth.status).toBe(401);

    // 4. Student A saves a personalized exam plan
    const today = "2026-12-07";
    const rows = selectForProgramme(rowsFromExtraction(buildSampleTimetable(today)), "BSc Computer Science").filter((r) => r.selected);
    const mods = rows.map((r, i) => defaultModule(`m-${i}`, r.code, r.name, i));
    const byCode = new Map(mods.map((m) => [m.code, m.id]));
    const exams = examsFromRows(rows, (r) => byCode.get(r.code)!, "UTC");
    const profile = { ...defaultProfile("UTC"), planStart: today, normalMaxHours: 7 };
    const plan = generatePlan({ profile, modules: mods, exams, checkIns: [], closedDates: [], now: `${today}T09:00:00Z` });

    const putA = await profilePut(
      new Request("http://localhost:3100/api/profile", {
        method: "PUT",
        headers: { "content-type": "application/json", cookie: cookieA },
        body: JSON.stringify({
          version: 1,
          draft: { rows, programme: "BSc Computer Science", programmes: ["BSc Computer Science"], periodLabel: null, ambiguity: null, warnings: [] },
          doc: { profile, modules: mods, exams, plan, checkIns: [], closedDates: [], history: [{ at: `${today}T09:00:00Z`, summary: "Plan created" }] },
          settings: { theme: "dark", palette: "forest-lime", readableFont: false, sounds: false },
        }),
      }),
    );
    expect(putA.status).toBe(200);

    // 5. Register Student B and confirm Student A's plan does not leak into Student B's profile
    const regB = await registerPost(
      new Request("http://localhost:3100/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Bob Student", email: "bob@example.edu", password: "Password123!" }),
      }),
    );
    expect(regB.status).toBe(201);
    const cookieB = extractCookieHeader(regB);

    const profB = await profileGet(
      new Request("http://localhost:3100/api/profile", { headers: { cookie: cookieB } }),
    );
    expect(profB.status).toBe(200);
    const profBJson = (await profB.json()) as { profile: { doc: unknown } | null };
    expect(profBJson.profile?.doc).toBeNull();

    // 6. Login back as Student A & confirm personalized profile persists
    const loginA = await loginPost(
      new Request("http://localhost:3100/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "alice@example.edu", password: "Password123!" }),
      }),
    );
    expect(loginA.status).toBe(200);
    const loginAJson = (await loginA.json()) as { hasPlan: boolean; profile: { doc: { profile: { normalMaxHours: number } } } };
    expect(loginAJson.hasPlan).toBe(true);
    expect(loginAJson.profile.doc.profile.normalMaxHours).toBe(7);

    // 7. Update Student A name + future billing update helper
    const patchRes = await accountPatch(
      new Request("http://localhost:3100/api/account", {
        method: "PATCH",
        headers: { "content-type": "application/json", cookie: cookieA },
        body: JSON.stringify({ name: "Alice Updated" }),
      }),
    );
    expect(patchRes.status).toBe(200);

    await updateUserAccount(jsonA.user.id, { planTier: "pro", subscriptionStatus: "active", billingCustomerId: "cus_test_123" });
    const meA = await meGet(new Request("http://localhost:3100/api/auth/me", { headers: { cookie: cookieA } }));
    const meAJson = (await meA.json()) as { user: { name: string; planTier: string; billingCustomerId: string } };
    expect(meAJson.user.name).toBe("Alice Updated");
    expect(meAJson.user.planTier).toBe("pro");
    expect(meAJson.user.billingCustomerId).toBe("cus_test_123");
  });
});
