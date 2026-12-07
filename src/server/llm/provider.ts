import type { ExtractionResult } from "@/schemas";

export type ExtractInput =
  | { kind: "text"; text: string }
  | { kind: "pdf"; base64: string }
  | { kind: "image"; base64: string; mediaType: "image/png" | "image/jpeg" | "image/webp" | "image/gif" };

/** Swap providers here; the rest of the app only knows this interface. */
export interface LlmProvider {
  extractTimetable(input: ExtractInput, opts?: { repairErrors?: string; previous?: unknown }): Promise<unknown>;
}

export type { ExtractionResult };

export type ProviderName = "gemini" | "anthropic";

/** Which provider is configured: LLM_PROVIDER wins, else whichever key is present (Gemini first). */
export function configuredProvider(): ProviderName | null {
  const want = process.env.LLM_PROVIDER?.toLowerCase();
  const gem = !!(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY);
  const ant = !!process.env.ANTHROPIC_API_KEY;
  if (want === "anthropic") return ant ? "anthropic" : null;
  if (want === "gemini") return gem ? "gemini" : null;
  return gem ? "gemini" : ant ? "anthropic" : null;
}
