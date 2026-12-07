"use client";
import { useMemo } from "react";
import { useApp } from "@/store";
import type { Ctx } from "@/store/selectors";
import { useNow } from "./use-now";

/** Selector context (plan + clock). null until the clock is available on the client. */
export function useCtx(everyMs = 30_000): Ctx | null {
  const plan = useApp((s) => s.plan);
  const modules = useApp((s) => s.modules);
  const exams = useApp((s) => s.exams);
  const checkIns = useApp((s) => s.checkIns);
  const tz = useApp((s) => s.profile.timezone);
  const now = useNow(everyMs);
  return useMemo(() => (now ? { plan, modules, exams, checkIns, tz, now } : null), [plan, modules, exams, checkIns, tz, now]);
}
