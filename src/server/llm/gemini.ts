import { z } from "zod";
import { ExtractionResultSchema } from "@/schemas";
import type { ExtractInput, LlmProvider } from "./provider";
import { EXTRACT_TIMETABLE_PROMPT } from "./prompts";

const DEFAULT_MODEL = "gemini-flash-latest";
const FALLBACK_MODELS = ["gemini-3.5-flash", "gemini-flash-lite-latest"];
const BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const PER_ATTEMPT_TIMEOUT_MS = 45_000;

export class GeminiProviderError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: "rate_limited" | "auth" | "timeout" | "upstream",
  ) {
    super(`gemini_${code}_${status}`);
    this.name = "GeminiProviderError";
  }
}

const DROP = new Set([
  "$schema",
  "minimum",
  "maximum",
  "pattern",
  "format",
  "minLength",
  "maxLength",
  "minItems",
  "maxItems",
  "additionalProperties",
  "default",
]);

/** Gemini's constrained decoding rejects big schemas, so we describe a stripped schema in the prompt and let Zod validate (with the repair retry). */
function simplify(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(simplify);
  if (v && typeof v === "object") {
    return Object.fromEntries(
      Object.entries(v)
        .filter(([k]) => !DROP.has(k))
        .map(([k, x]) => [k, simplify(x)]),
    );
  }
  return v;
}

function modelChain(primary: string): string[] {
  return [...new Set([primary, ...FALLBACK_MODELS])];
}

function shouldFallback(status: number): boolean {
  return status === 404 || status === 429 || status >= 500;
}

function mapStatusToCode(status: number): GeminiProviderError["code"] {
  if (status === 429) return "rate_limited";
  if (status === 401 || status === 403) return "auth";
  return "upstream";
}

interface GeminiResponsePart {
  text?: string;
  thought?: boolean;
}

/** Gemini via REST (no SDK). Disables thinking overhead for fast structured extraction and falls back cleanly on transient model errors. */
export function geminiProvider(): LlmProvider {
  const key = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "";
  const primaryModel = process.env.LLM_MODEL || DEFAULT_MODEL;
  const schemaText = JSON.stringify(simplify(z.toJSONSchema(ExtractionResultSchema)));
  const systemText = `${EXTRACT_TIMETABLE_PROMPT}\n\nReturn ONLY a JSON object matching this JSON Schema (dates ISO, times HH:mm):\n${schemaText}`;

  async function callModel(
    model: string,
    parts: Record<string, unknown>[],
    useThinkingZero: boolean,
  ): Promise<{ ok: true; data: unknown } | { ok: false; status: number }> {
    const generationConfig: Record<string, unknown> = {
      responseMimeType: "application/json",
      temperature: 0,
      maxOutputTokens: 16384,
      ...(useThinkingZero ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
    };

    const res = await fetch(`${BASE}/${model}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemText }] },
        contents: [{ role: "user", parts }],
        generationConfig,
      }),
      signal: AbortSignal.timeout(PER_ATTEMPT_TIMEOUT_MS),
    });

    if (!res.ok) return { ok: false, status: res.status };

    const body = (await res.json()) as {
      candidates?: { content?: { parts?: GeminiResponsePart[] } }[];
    };
    const responseParts = body.candidates?.[0]?.content?.parts ?? [];
    const textParts = responseParts.filter((p) => !p.thought && typeof p.text === "string");
    const raw = (textParts.length ? textParts : responseParts)
      .map((p) => p.text ?? "")
      .join("");
    const text = raw.trim().replace(/^```(?:json)?\s*|\s*```$/g, "");
    try {
      return { ok: true, data: JSON.parse(text) };
    } catch {
      return { ok: true, data: null };
    }
  }

  return {
    async extractTimetable(input: ExtractInput, opts) {
      const parts: Record<string, unknown>[] = [];
      if (input.kind === "text") parts.push({ text: `Timetable text:\n\n${input.text}` });
      else if (input.kind === "pdf") {
        parts.push({ inline_data: { mime_type: "application/pdf", data: input.base64 } });
      } else {
        parts.push({ inline_data: { mime_type: input.mediaType, data: input.base64 } });
      }
      parts.push({
        text: opts?.repairErrors
          ? `Your previous answer failed validation:\n${opts.repairErrors}\nReturn a corrected result.`
          : "Extract the exam timetable.",
      });

      let lastErr: GeminiProviderError | null = null;

      for (const model of modelChain(primaryModel)) {
        try {
          let result = await callModel(model, parts, true);
          // Some older or lite models reject thinkingConfig with 400; retry without it on that model.
          if (!result.ok && result.status === 400) {
            result = await callModel(model, parts, false);
          }
          if (result.ok) return result.data;

          lastErr = new GeminiProviderError(result.status, mapStatusToCode(result.status));
          if (!shouldFallback(result.status)) {
            throw lastErr;
          }
        } catch (e) {
          if (e instanceof GeminiProviderError) {
            lastErr = e;
            if (!shouldFallback(e.status)) throw e;
            continue;
          }
          const isTimeout = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
          lastErr = new GeminiProviderError(504, isTimeout ? "timeout" : "upstream");
        }
      }

      throw lastErr ?? new GeminiProviderError(502, "upstream");
    },
  };
}
