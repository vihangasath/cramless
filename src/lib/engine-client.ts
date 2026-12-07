import type { EngineInput, PlanDiff } from "@/engine";
import { generatePlan, replan } from "@/engine";
import type { Plan, PlanDocument } from "@/schemas";

export type EngineRequest =
  | { id: number; kind: "generate"; input: EngineInput }
  | { id: number; kind: "replan"; doc: PlanDocument; now: string; opts?: { closeToday?: boolean } };
export type EngineResponse =
  | { id: number; ok: true; kind: "generate"; plan: Plan; violations: unknown[] }
  | { id: number; ok: true; kind: "replan"; plan: Plan; diff: PlanDiff }
  | { id: number; ok: false; error: string; code?: string };

export class EngineError extends Error {
  constructor(message: string, public code?: string) { super(message); }
}

let worker: Worker | null | undefined;
let seq = 0;
const pending = new Map<number, { resolve: (r: EngineResponse) => void }>();

function getWorker(): Worker | null {
  if (worker !== undefined) return worker;
  try {
    worker = new Worker(new URL("../workers/engine.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (ev: MessageEvent<EngineResponse>) => { pending.get(ev.data.id)?.resolve(ev.data); pending.delete(ev.data.id); };
    worker.onerror = () => { worker = null; for (const p of pending.values()) p.resolve({ id: -1, ok: false, error: "worker" }); pending.clear(); };
  } catch { worker = null; }
  return worker;
}

function call(req: EngineRequest): Promise<EngineResponse> {
  const w = typeof window !== "undefined" ? getWorker() : null;
  if (!w) return Promise.resolve(runSync(req));
  return new Promise((resolve) => {
    pending.set(req.id, { resolve: (r) => (!r.ok && r.error === "worker" ? resolve(runSync(req)) : resolve(r)) });
    w.postMessage(req);
  });
}

function runSync(req: EngineRequest): EngineResponse {
  try {
    if (req.kind === "generate") return { id: req.id, ok: true, kind: "generate", plan: generatePlan(req.input), violations: [] };
    const r = replan(req.doc, req.now, req.opts);
    return { id: req.id, ok: true, kind: "replan", plan: r.plan, diff: r.diff };
  } catch (e) {
    return { id: req.id, ok: false, error: e instanceof Error ? e.message : String(e), code: (e as { code?: string }).code };
  }
}

export async function runGenerate(input: EngineInput): Promise<Plan> {
  const r = await call({ id: ++seq, kind: "generate", input });
  if (!r.ok) throw new EngineError(r.error, r.code);
  if (r.kind !== "generate") throw new EngineError("Unexpected engine response");
  return r.plan;
}

export async function runReplan(doc: PlanDocument, now: string, opts?: { closeToday?: boolean }) {
  const r = await call({ id: ++seq, kind: "replan", doc, now, opts });
  if (!r.ok) throw new EngineError(r.error, r.code);
  if (r.kind !== "replan") throw new EngineError("Unexpected engine response");
  return { plan: r.plan, diff: r.diff };
}
