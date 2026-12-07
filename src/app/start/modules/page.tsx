"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { OnboardingShell } from "@/components/onboarding/shell";
import { ModuleCard } from "@/components/onboarding/module-card";
import { SmoothView } from "@/components/smooth-view";
import { Button } from "@/components/ui/button";
import { estimateWorkload } from "@/engine";
import { useApp } from "@/store";
import { cn } from "@/lib/utils";

export default function ModulesPage() {
  const router = useRouter();
  const { hydrated, modules, exams, profile } = useApp();
  const patch = useApp((s) => s.patchModule);
  const applyRest = useApp((s) => s.applyToRemaining);
  const [i, setI] = useState(0);
  const [wide, setWide] = useState(false);
  useEffect(() => { const mq = matchMedia("(min-width: 1024px)"); const f = () => setWide(mq.matches); f(); mq.addEventListener("change", f); return () => mq.removeEventListener("change", f); }, []);

  if (hydrated && modules.length === 0) return <OnboardingShell step={3}><p className="text-muted">Pick your exams first.</p><Link href="/start" className="font-semibold text-accent">Add exams</Link></OnboardingShell>;
  const total = modules.reduce((a, m) => { const e = exams.find((x) => x.moduleId === m.id); return a + estimateWorkload(m, e ? (new Date(e.end).getTime() - new Date(e.start).getTime()) / 3.6e6 : 3).need; }, 0);
  const card = (idx: number) => { const m = modules[idx]; return <ModuleCard key={m.id} module={m} exam={exams.find((e) => e.moduleId === m.id)} tz={profile.timezone} onChange={(p) => patch(m.id, p)} onApplyRemaining={() => applyRest(m.id)} isLast={idx === modules.length - 1} />; };

  return (
    <OnboardingShell
      step={3}
      wide={wide}
      eyebrow="Step 3 · Workload & goals"
      title="Tell us about each module"
      subtitle="Rough answers are fine. Every question has a sensible default."
      footer={
        <>
          <p className="numeric shrink-0 whitespace-nowrap rounded-full bg-[var(--brand-lime,#CDFF8C)] px-2.5 py-1 text-[12px] font-semibold text-[var(--brand-ink,#082A1C)] sm:px-3 sm:text-[13px]">
            Total ≈ {Math.round(total)} h
          </p>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {!wide && modules.length > 1 && (
              <>
                <Button variant="secondary" disabled={i === 0} onClick={() => setI(i - 1)} aria-label="Previous module" className="px-2.5 sm:px-4">
                  <ChevronLeft size={16} />
                  Back
                </Button>
                {i < modules.length - 1 ? (
                  <Button onClick={() => { setI(i + 1); window.scrollTo({ top: 0 }); }} className="px-3 sm:px-4">
                    <span>Next<span className="hidden sm:inline"> module</span></span>
                    <ChevronRight size={16} />
                  </Button>
                ) : (
                  <Button onClick={() => router.push("/start/time")} className="px-3.5 sm:px-4">Continue</Button>
                )}
              </>
            )}
            {(wide || modules.length <= 1) && <Button onClick={() => router.push("/start/time")}>Continue</Button>}
          </div>
        </>
      }
    >
      {!wide && modules.length > 1 && (
        <div className="mb-4 flex flex-wrap items-center gap-2" role="group" aria-label="Module progress">
          <p className="numeric text-[13px] font-semibold">{i + 1} of {modules.length}</p>
          <div className="flex flex-wrap gap-0.5">{modules.map((m, idx) => <button key={m.id} aria-label={`Go to ${m.code}`} aria-current={idx === i} onClick={() => setI(idx)} className="grid size-8 place-items-center"><span className={cn("size-2.5 rounded-full", idx === i ? "bg-primary" : idx < i ? "bg-text-muted" : "bg-border")} style={idx < i ? { background: "var(--text-muted)" } : undefined} /></button>)}</div>
        </div>
      )}
      <div className={cn(wide ? "grid grid-cols-2 gap-5" : "")}>
        {wide ? modules.map((_, idx) => card(idx)) : modules.length > 0 && <SmoothView viewKey={String(i)}>{card(Math.min(i, modules.length - 1))}</SmoothView>}
      </div>
    </OnboardingShell>
  );
}
