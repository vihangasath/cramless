/* Runs the real provider against fixtures and reports row F1 + field accuracy (docs/06 §7).
   Usage: pnpm eval:extract   (needs GEMINI_API_KEY or ANTHROPIC_API_KEY, e.g. in .env) */
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { extractWithRepair } from "../src/server/extract";
import { geminiProvider } from "../src/server/llm/gemini";
import { anthropicProvider } from "../src/server/llm/anthropic";
import { configuredProvider, type ExtractInput } from "../src/server/llm/provider";

interface Row { date: string | null; startTime: string | null; endTime: string | null; courseCode: string | null; courseName: string | null }
const dir = join(process.cwd(), "fixtures");
const which = configuredProvider();
if (!which) { console.error("No LLM key configured."); process.exit(1); }
const provider = which === "gemini" ? geminiProvider() : anthropicProvider();
const key = (r: Row) => `${(r.courseCode ?? "").trim().toUpperCase()}|${r.date}`;

function score(expected: Row[], got: Row[]) {
  const e = new Map(expected.map((r) => [key(r), r])), g = new Map(got.map((r) => [key(r), r]));
  const tp = [...e.keys()].filter((k) => g.has(k)).length;
  const p = g.size ? tp / g.size : 0, r = e.size ? tp / e.size : 0;
  let fields = 0, total = 0;
  for (const [k, x] of e) { const y = g.get(k); if (!y) continue; for (const f of ["date", "startTime", "endTime"] as const) { total++; if (x[f] === y[f]) fields++; } }
  return { f1: p + r ? (2 * p * r) / (p + r) : 0, precision: p, recall: r, fieldAcc: total ? fields / total : 0, missing: [...e.keys()].filter((k) => !g.has(k)), extra: [...g.keys()].filter((k) => !e.has(k)) };
}

async function run(name: string, input: ExtractInput, expected: Row[]) {
  const t = Date.now();
  try {
    const { result } = await extractWithRepair(provider, input);
    const s = score(expected, result.rows as Row[]);
    console.log(`${name}: F1 ${(s.f1 * 100).toFixed(1)}%  P ${(s.precision * 100).toFixed(0)}%  R ${(s.recall * 100).toFixed(0)}%  date/time ${(s.fieldAcc * 100).toFixed(1)}%  (${Date.now() - t} ms)`);
    if (s.missing.length) console.log("  missing:", s.missing.join(", "));
    if (s.extra.length) console.log("  extra:", s.extra.join(", "));
    return s.f1 >= 0.95 && s.fieldAcc >= 0.98;
  } catch (e) { console.log(`${name}: FAILED (${e instanceof Error ? e.name : "error"})`); return false; }
}

(async () => {
  let ok = true, n = 0;
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".extracted.json"))) {
    const base = f.replace(".extracted.json", "");
    const expected = (JSON.parse(readFileSync(join(dir, f), "utf8")).rows ?? []) as Row[];
    // 1) synthetic pasted table built from the golden rows (always available)
    const text = expected.map((r) => `${r.courseCode}\t${r.courseName}\t${r.date}\t${r.startTime}-${r.endTime}`).join("\n");
    ok = (await run(`${base} [text]`, { kind: "text", text: `Programme: all\n${text}` }, expected)) && ok; n++;
    // 2) real file fixtures if present
    for (const ext of ["pdf", "png", "jpg"]) {
      const p = join(dir, `${base}.${ext}`);
      if (!existsSync(p)) continue;
      const b64 = readFileSync(p).toString("base64");
      const input: ExtractInput = ext === "pdf" ? { kind: "pdf", base64: b64 } : { kind: "image", base64: b64, mediaType: ext === "png" ? "image/png" : "image/jpeg" };
      ok = (await run(`${base} [${ext}]`, input, expected)) && ok; n++;
    }
  }
  console.log(`\n${n} case(s). Target: F1 ≥ 95%, date/time ≥ 98%. ${ok ? "PASS" : "BELOW TARGET"}`);
  process.exit(ok ? 0 : 1);
})();
