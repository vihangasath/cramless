import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { ExtractionResultSchema } from "@/schemas";
import type { ExtractInput, LlmProvider } from "./provider";
import { EXTRACT_TIMETABLE_PROMPT } from "./prompts";

const DEFAULT_MODEL = "claude-sonnet-5-5";

export function anthropicProvider(): LlmProvider {
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  const model = process.env.LLM_MODEL || DEFAULT_MODEL;
  const schema = z.toJSONSchema(ExtractionResultSchema) as Record<string, unknown>;

  return {
    async extractTimetable(input: ExtractInput, opts) {
      const content: Anthropic.Messages.ContentBlockParam[] = [];
      if (input.kind === "text") content.push({ type: "text", text: `Timetable text:\n\n${input.text}` });
      else if (input.kind === "pdf") content.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data: input.base64 } });
      else content.push({ type: "image", source: { type: "base64", media_type: input.mediaType, data: input.base64 } });
      if (opts?.repairErrors) content.push({ type: "text", text: `Your previous answer failed validation:\n${opts.repairErrors}\nReturn a corrected result.` });
      else content.push({ type: "text", text: "Extract the exam timetable." });

      const res = await client.messages.create({
        model, max_tokens: 16000, system: `${EXTRACT_TIMETABLE_PROMPT}\nCall the submit_timetable tool with the result.`,
        tools: [{ name: "submit_timetable", description: "Submit the extracted exam timetable.", input_schema: schema as Anthropic.Messages.Tool.InputSchema }],
        tool_choice: { type: "tool", name: "submit_timetable" },
        messages: [{ role: "user", content }],
      });
      const tool = res.content.find((b) => b.type === "tool_use");
      return tool && tool.type === "tool_use" ? tool.input : null;
    },
  };
}
