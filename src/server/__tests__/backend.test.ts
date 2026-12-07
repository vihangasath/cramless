import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { rateLimit } from "../rate-limit";
import { sharedCacheEnabled, sharedGet, sharedPut } from "../shared-cache";
import { POST } from "@/app/api/extract-timetable/route";

const validResult = {
  documentTitle: "Exam Timetable",
  institution: null,
  examPeriodLabel: null,
  programmes: [],
  dateFormatDetected: "dd/mm/yyyy" as const,
  timezoneGuess: null,
  warnings: [],
  rows: [{ date: "2026-12-28", startTime: "09:00", endTime: "12:00", courseCode: "CM3311", courseName: "AI", programmes: [], venue: null, confidence: 1, issues: [] }],
};

describe("rateLimit", () => {
  it("enforces window limits and recovers for empty limit lists", () => {
    expect(rateLimit("empty-limits", [])).toEqual({ ok: true, retryAfterSec: 0 });
    const key = `rl-${Date.now()}-${Math.random()}`;
    expect(rateLimit(key, [{ windowMs: 60_000, max: 2 }]).ok).toBe(true);
    expect(rateLimit(key, [{ windowMs: 60_000, max: 2 }]).ok).toBe(true);
    const blocked = rateLimit(key, [{ windowMs: 60_000, max: 2 }]);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThanOrEqual(1);
  });
});

describe("shared-cache", () => {
  const origUrl = process.env.SUPABASE_URL;
  const origKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const origFetch = globalThis.fetch;

  beforeEach(() => {
    process.env.SUPABASE_URL = "https://example.supabase.co/";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "sb_secret_test_key";
  });

  afterEach(() => {
    process.env.SUPABASE_URL = origUrl;
    process.env.SUPABASE_SERVICE_ROLE_KEY = origKey;
    globalThis.fetch = origFetch;
  });

  it("reports enabled only when URL and key are present", () => {
    expect(sharedCacheEnabled()).toBe(true);
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    expect(sharedCacheEnabled()).toBe(false);
  });

  it("validates rows from Supabase, bumps hit count, and fails open on errors", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const u = String(input);
      if (u.includes("/rest/v1/timetable_cache")) return new Response(JSON.stringify([{ result: validResult }]), { status: 200 });
      return new Response("", { status: 204 });
    });
    globalThis.fetch = fetchMock as typeof fetch;

    const hit = await sharedGet("abc123");
    expect(hit?.rows[0]?.courseCode).toBe("CM3311");
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // Fails open when Supabase returns 401 permission denied
    globalThis.fetch = vi.fn(async () => new Response("permission denied", { status: 401 })) as typeof fetch;
    expect(await sharedGet("abc123")).toBeNull();
  });

  it("sends hits=0 and timestamps in sharedPut without throwing on network error", async () => {
    let bodySent: Record<string, unknown> | null = null;
    globalThis.fetch = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
      bodySent = JSON.parse(String(init?.body ?? "{}"));
      return new Response("", { status: 201 });
    }) as typeof fetch;

    await sharedPut("hash1", validResult);
    expect(bodySent).toMatchObject({ hash: "hash1", hits: 0 });
    expect(typeof bodySent!.created_at).toBe("string");
    expect(typeof bodySent!.last_hit_at).toBe("string");

    globalThis.fetch = vi.fn(async () => { throw new Error("network down"); }) as typeof fetch;
    await expect(sharedPut("hash1", validResult)).resolves.toBeUndefined();
  });
});

describe("POST /api/extract-timetable", () => {
  const origEnabled = process.env.EXTRACTION_ENABLED;
  const origProvider = process.env.LLM_PROVIDER;
  const origGem = process.env.GEMINI_API_KEY;

  beforeEach(() => {
    process.env.EXTRACTION_ENABLED = "true";
    process.env.LLM_PROVIDER = "gemini";
    process.env.GEMINI_API_KEY = "test-key";
  });

  afterEach(() => {
    process.env.EXTRACTION_ENABLED = origEnabled;
    process.env.LLM_PROVIDER = origProvider;
    process.env.GEMINI_API_KEY = origGem;
  });

  it("returns 503 when disabled and 415 for non-object or empty JSON payloads", async () => {
    process.env.EXTRACTION_ENABLED = "false";
    const disabledRes = await POST(new Request("http://localhost/api/extract-timetable", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": "10.0.0.1" }, body: JSON.stringify({ text: "x" }) }));
    expect(disabledRes.status).toBe(503);

    process.env.EXTRACTION_ENABLED = "true";
    const nullBodyRes = await POST(new Request("http://localhost/api/extract-timetable", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": "10.0.0.2" }, body: "null" }));
    expect(nullBodyRes.status).toBe(415);

    const emptyTextRes = await POST(new Request("http://localhost/api/extract-timetable", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": "10.0.0.3" }, body: JSON.stringify({ text: "   " }) }));
    expect(emptyTextRes.status).toBe(415);
  });

  it("rejects unsupported file magic bytes and oversized PDFs", async () => {
    const formBad = new FormData();
    formBad.append("file", new File(["hello"], "bad.txt", { type: "text/plain" }));
    const badRes = await POST(new Request("http://localhost/api/extract-timetable", { method: "POST", headers: { "x-forwarded-for": "10.0.0.4" }, body: formBad }));
    expect(badRes.status).toBe(415);

    const fakePdf = "%PDF-1.4\n" + "/Type /Page\n".repeat(7);
    const formManyPages = new FormData();
    formManyPages.append("file", new File([fakePdf], "big.pdf", { type: "application/pdf" }));
    const pageRes = await POST(new Request("http://localhost/api/extract-timetable", { method: "POST", headers: { "x-forwarded-for": "10.0.0.5" }, body: formManyPages }));
    expect(pageRes.status).toBe(413);
  });

  it("falls back to secondary Gemini models on 429/503, skips thought parts, and coerces 1-digit hour times", async () => {
    const origFetch = globalThis.fetch;
    const calledModels: string[] = [];
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const u = String(input);
      calledModels.push(u);
      if (u.includes("gemini-flash-latest")) {
        return new Response("quota exceeded", { status: 429 });
      }
      return new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  { text: "internal reasoning should be ignored", thought: true },
                  {
                    text: JSON.stringify({
                      ...validResult,
                      rows: [{ ...validResult.rows[0], startTime: "9:00", endTime: "12:00" }],
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200 },
      );
    }) as typeof fetch;

    try {
      const okRes = await POST(
        new Request("http://localhost/api/extract-timetable", {
          method: "POST",
          headers: { "content-type": "application/json", "x-forwarded-for": "10.0.0.6" },
          body: JSON.stringify({ text: "CM3311 AI 28/12/2026 9:00 12:00" }),
        }),
      );
      expect(okRes.status).toBe(200);
      const data = (await okRes.json()) as { result: { rows: { startTime: string }[] } };
      expect(data.result.rows[0]?.startTime).toBe("09:00");
      expect(calledModels.some((m) => m.includes("gemini-flash-latest"))).toBe(true);
      expect(calledModels.some((m) => m.includes("gemini-3.5-flash"))).toBe(true);
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});
