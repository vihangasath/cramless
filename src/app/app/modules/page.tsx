"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Ring } from "@/components/ui/ring";
import { moduleVar } from "@/components/session";
import { useCtx } from "@/lib/use-ctx";
import { examClusters, selectReadiness } from "@/store/selectors";

export default function ModulesPage() {
  const c = useCtx(60_000);
  if (!c) return <p className="text-muted" role="status">Loading…</p>;
  const rows = selectReadiness(c);
  const clusters = examClusters(rows);
  return (
    <div className="space-y-6">
      <header className="rounded-[20px] bg-[var(--brand-ink,#082A1C)] p-6 text-white sm:p-8">
        <span className="inline-flex rounded-full bg-[var(--brand-lime,#CDFF8C)] px-3 py-0.5 text-[12px] font-semibold text-[var(--brand-ink,#082A1C)]">
          {rows.length} module{rows.length === 1 ? "" : "s"}
        </span>
        <h1 className="mt-2 font-display text-2xl font-medium tracking-[-0.03em] text-white sm:text-3xl">Modules</h1>
        <p className="mt-1 text-[14px] text-white/75">Inspect hours, readiness, or adjust difficulty and target stance per course.</p>
      </header>

      {/* Cards styled like LegacyBridge /solutions/ .sol-tech + /use-cases/ .blog-card */}
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {rows.map((r) => (
          <li key={r.module.id} className="min-w-0">
            <Link
              href={`/app/modules/${r.module.id}`}
              className="group block w-full min-w-0 overflow-hidden rounded-[16px] border border-border bg-surface transition-transform hover:-translate-y-0.5"
            >
              <div className="h-6 w-full" style={{ background: moduleVar(r.module) }} aria-hidden />
              <div className="-mt-3 flex min-w-0 items-center gap-3.5 rounded-t-[14px] bg-surface p-4 sm:gap-4 sm:p-5">
                <Ring value={r.readiness} colorVar={moduleVar(r.module)} label={`${r.module.name} readiness ${Math.round(r.readiness * 100)} percent`} size={56}>
                  <span className="numeric text-xs font-semibold">{Math.round(r.readiness * 100)}</span>
                </Ring>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 font-semibold leading-snug sm:truncate">{r.module.code} · {r.module.name}</p>
                  <p className="numeric mt-0.5 text-[13px] text-muted">{r.passed ? "Exam done" : `${r.daysLeft} days to exam`} · {Math.round(r.doneH * 10) / 10}/{Math.round(r.scheduledH * 10) / 10} h</p>
                  {clusters.get(r.module.id) && <p className="mt-1 inline-block rounded-full bg-bg px-2.5 py-0.5 text-xs font-medium text-muted">{clusters.get(r.module.id)}</p>}
                </div>
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-bg text-text transition-colors group-hover:bg-[var(--brand-lime,#CDFF8C)] group-hover:text-[var(--brand-ink,#082A1C)]" aria-hidden>
                  <ArrowRight size={16} />
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
