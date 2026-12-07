import { NextResponse } from "next/server";
import { limits } from "@/config/site";
import { anthropicProvider } from "@/server/llm/anthropic";
import { geminiProvider, GeminiProviderError } from "@/server/llm/gemini";
import { configuredProvider, type ExtractInput } from "@/server/llm/provider";
import { ExtractionFailure, extractWithRepair } from "@/server/extract";
import { rateLimit } from "@/server/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 120;

const err = (status: number, code: string, message: string) => NextResponse.json({ error: code, message }, { status });

function sniff(bytes: Uint8Array): "pdf" | "png" | "jpeg" | "webp" | "gif" | null {
  const s = (a: number[], o = 0) => a.every((v, i) => bytes[o + i] === v);
  if (s([0x25, 0x50, 0x44, 0x46])) return "pdf";
  if (s([0x89, 0x50, 0x4e, 0x47])) return "png";
  if (s([0xff, 0xd8, 0xff])) return "jpeg";
  if (s([0x52, 0x49, 0x46, 0x46]) && s([0x57, 0x45, 0x42, 0x50], 8)) return "webp";
  if (s([0x47, 0x49, 0x46, 0x38])) return "gif";
  return null;
}

/** Counts "/Type /Page" objects — a cheap page estimate that avoids parsing the PDF. */
const pdfPages = (b: Buffer) => (b.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? []).length;

export async function POST(req: Request) {
  if (process.env.EXTRACTION_ENABLED === "false") return err(503, "disabled", "Reading timetables is switched off right now. Typing your exams takes about 2 minutes.");
  const which = configuredProvider();
  if (!which) return err(503, "not_configured", "Reading timetables isn't set up on this server yet. You can type your exams in instead.");

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip")?.trim() || "local";
  const rl = rateLimit(`extract:${ip}`, [{ windowMs: 60_000, max: limits.extractPerMinute }, { windowMs: 86_400_000, max: limits.extractPerDay }]);
  if (!rl.ok) return NextResponse.json({ error: "rate_limited", message: "That's a lot of uploads — try again in a little while.", retryAfterSec: rl.retryAfterSec }, { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } });

  let input: ExtractInput;
  try {
    const ct = req.headers.get("content-type") ?? "";
    if (ct.includes("application/json")) {
      const body = (await req.json()) as unknown;
      const text = body && typeof body === "object" && !Array.isArray(body) ? (body as { text?: unknown }).text : undefined;
      if (typeof text !== "string" || !text.trim()) return err(415, "unsupported", "Paste a table or choose a file.");
      if (text.length > 200_000) return err(413, "too_large", "That text is too long.");
      input = { kind: "text", text };
    } else {
      const file = (await req.formData()).get("file");
      if (!(file instanceof File)) return err(415, "unsupported", "Choose a PDF or an image.");
      if (file.size > limits.maxFileBytes) return err(413, "too_large", "That file is over 10 MB. Try a smaller screenshot.");
      const buf = Buffer.from(await file.arrayBuffer());
      const kind = sniff(buf);
      if (!kind) return err(415, "unsupported", "We can't read this file type. Try a PDF, a screenshot, or type your exams in.");
      if (kind === "pdf") {
        if (pdfPages(buf) > limits.maxPdfPages) return err(413, "too_many_pages", `That PDF has more than ${limits.maxPdfPages} pages. Upload just the pages with your exams.`);
        input = { kind: "pdf", base64: buf.toString("base64") };
      } else input = { kind: "image", base64: buf.toString("base64"), mediaType: kind === "png" ? "image/png" : kind === "webp" ? "image/webp" : kind === "gif" ? "image/gif" : "image/jpeg" };
    }
  } catch {
    return err(400, "bad_request", "We couldn't read that upload.");
  }

  try {
    const { result, cached } = await extractWithRepair(which === "gemini" ? geminiProvider() : anthropicProvider(), input);
    return NextResponse.json({ result, cached });
  } catch (e) {
    if (e instanceof ExtractionFailure) return err(422, "unreadable", "This one's hard to read. Typing the exams takes about 2 minutes.");
    if (e instanceof GeminiProviderError) {
      console.error("extract provider error", e.code, e.status);
      if (e.code === "rate_limited") {
        return err(429, "provider_rate_limited", "The timetable reader is busy right now. Try again in a moment, or paste/type your exams in instead.");
      }
      if (e.code === "timeout") {
        return err(504, "provider_timeout", "Reading that timetable took too long. Try fewer pages or a clearer crop, or type your exams in instead.");
      }
      if (e.code === "auth") {
        return err(502, "provider_auth", "The timetable reader isn't configured properly right now. You can type your exams in instead.");
      }
      return err(502, "provider", "The reader is having trouble right now. You can type your exams in instead.");
    }
    console.error("extract failed", e instanceof Error ? `${e.name}: ${e.message.slice(0, 80)}` : "unknown"); // never log file contents
    return err(502, "provider", "The reader is having trouble right now. You can type your exams in instead.");
  }
}
