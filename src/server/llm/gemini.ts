import { z } from "zod";
import { ExtractionResultSchema } from "@/schemas";
import type { ExtractInput, LlmProvider } from "./provider";
import { EXTRACT_TIMETABLE_PROMPT } from "./prompts";

const DEFAULT_MODEL = "gemini-flash-latest";
const BASE = "https://generativelanguage.googleapis.com/v1beta/models";

const DROP = new Set(["$schema", "minimum", "maximum", "pattern", "format", "minLength", "maxLength", "minItems", "maxItems", "additionalProperties", "default"]);
/** Gemini's constrained decoding rejects big schemas, so we describe a stripped schema in the prompt and let Zod validate (with the repair retry). */
function simplify(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(simplify);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).filter(([k]) => !DROP.has(k)).map(([k, x]) => [k, simplify(x)]));
  return v;
}

/** Gemini via REST (no SDK). Structured output through responseJsonSchema; the key goes in a header, never the URL. */
export function geminiProvider(): LlmProvider {
  const key = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "";
  const model = process.env.LLM_MODEL || DEFAULT_MODEL;
  const schemaText = JSON.stringify(simplify(z.toJSONSchema(ExtractionResultSchema)));

  return {
    async extractTimetable(input: ExtractInput, opts) {
      const parts: Record<string, unknown>[] = [];
      if (input.kind === "text") parts.push({ text: `Timetable text:\n\n${input.text}` });
      else if (input.kind === "pdf") parts.push({ inline_data: { mime_type: "application/pdf", data: input.base64 } });
      else parts.push({ inline_data: { mime_type: input.mediaType, data: input.base64 } });
      parts.push({ text: opts?.repairErrors ? `Your previous answer failed validation:\n${opts.repairErrors}\nReturn a corrected result.` : "Extract the exam timetable." });

      const res = await fetch(`${BASE}/${model}:generateContent`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: `${EXTRACT_TIMETABLE_PROMPT}\n\nReturn ONLY a JSON object matching this JSON Schema (dates ISO, times HH:mm):\n${schemaText}` }] },
          contents: [{ role: "user", parts }],
          generationConfig: { responseMimeType: "application/json", temperature: 0 },
        }),
        signal: AbortSignal.timeout(50_000),
      });
      if (!res.ok) throw new Error(`gemini ${res.status}`); // never include the body: it may echo file content
      const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
      const raw = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
      const text = raw.trim().replace(/^```(?:json)?\s*|\s*```$/g, "");
      try { return JSON.parse(text); } catch { return null; }
    },
  };
}
