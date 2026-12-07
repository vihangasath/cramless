/// <reference lib="webworker" />
import { generatePlan } from "@/engine/generate";
import { replan } from "@/engine/replan";
import { checkInvariants } from "@/engine/invariants";
import type { EngineRequest, EngineResponse } from "@/lib/engine-client";

self.onmessage = (ev: MessageEvent<EngineRequest>) => {
  const req = ev.data;
  let res: EngineResponse;
  try {
    if (req.kind === "generate") {
      const plan = generatePlan(req.input);
      res = { id: req.id, ok: true, kind: "generate", plan, violations: checkInvariants(req.input, plan) };
    } else {
      const r = replan(req.doc, req.now, req.opts);
      res = { id: req.id, ok: true, kind: "replan", plan: r.plan, diff: r.diff };
    }
  } catch (e) {
    res = { id: req.id, ok: false, error: e instanceof Error ? e.message : String(e), code: (e as { code?: string }).code };
  }
  (self as DedicatedWorkerGlobalScope).postMessage(res);
};
