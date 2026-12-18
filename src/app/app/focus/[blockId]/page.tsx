"use client";

import { Pause, Play, X } from "lucide-react";
import Link from "next/link";
import { use, useEffect, useRef, useState } from "react";
import { CheckInControl } from "@/components/check-in";
import { SESSION_LABEL, moduleVar } from "@/components/session";
import { Button } from "@/components/ui/button";
import { Ring } from "@/components/ui/ring";
import { STYLE } from "@/engine";
import { allBlocks, blockMinutes } from "@/store/selectors";
import { useApp } from "@/store";

const mmss = (s: number) => `${String(Math.floor(Math.abs(s) / 60)).padStart(2, "0")}:${String(Math.abs(s) % 60).padStart(2, "0")}`;

/** One block, one timer. Calm: no sounds unless enabled, no streak pressure. Ends with a check-in. */
export default function FocusPage({ params }: { params: Promise<{ blockId: string }> }) {
  const { blockId } = use(params);
  const plan = useApp((s) => s.plan);
  const modules = useApp((s) => s.modules);
  const style = useApp((s) => s.profile.blockStyle);
  const block = allBlocks(plan).find((b) => b.id === blockId);
  const total = block ? Math.round(blockMinutes(block) * 60) : 0;
  const [left, setLeft] = useState(total);  // layout guarantees the plan is hydrated before this mounts
  const [running, setRunning] = useState(true);
  const endAt = useRef<number>(0);
  useEffect(() => {
    if (!running) return;
    endAt.current = Date.now() + left * 1000;
    const t = setInterval(() => { const l = Math.round((endAt.current - Date.now()) / 1000); setLeft(l); if (l <= 0) { setRunning(false); setLeft(0); } }, 500);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);
  useEffect(() => { const prev = document.title; document.title = `${mmss(left)} · Focus`; return () => { document.title = prev; }; }, [left]);

  if (!block) return <div className="grid min-h-dvh place-items-center p-6"><p>That session isn&apos;t in your plan anymore. <Link className="text-accent underline" href="/app">Back to today</Link></p></div>;
  const m = modules.find((x) => x.id === block.moduleId) ?? null;
  const finished = left <= 0;
  const brk = STYLE[style].b;
  return (
    <main className="grid min-h-dvh place-items-center bg-[var(--brand-ink,#082A1C)] p-6 pt-[calc(5rem+var(--safe-top))] pb-[calc(1.5rem+var(--safe-bottom))] text-center text-white">
      <div className="w-full max-w-md space-y-6">
        <Link href="/app" aria-label="Leave focus mode" className="fixed right-[calc(1.25rem+var(--safe-right))] top-[calc(1.25rem+var(--safe-top))] inline-flex size-11 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:bg-[var(--brand-lime,#CDFF8C)] hover:text-[var(--brand-ink,#082A1C)] hover:border-transparent"><X size={20} /></Link>
        <div>
          <span className="inline-flex rounded-full bg-white/10 px-3 py-1 text-[12px] font-semibold text-[var(--brand-lime,#CDFF8C)]">{SESSION_LABEL[block.type]}</span>
          <h1 className="mt-3 font-display text-2xl font-medium tracking-[-0.03em] text-white"><span aria-hidden className="mr-2 inline-block size-3 shrink-0 rounded-full align-middle" style={{ background: moduleVar(m) }} />{m?.name ?? "Flex time"}</h1>
          <p className="mt-1 text-[15px] text-white/75">{block.title}</p>
        </div>
        <Ring value={total ? 1 - left / total : 1} size={230} stroke={10} colorVar="var(--brand-lime, #CDFF8C)" label={finished ? "Session complete" : `${mmss(left)} remaining`}>
          <span className="numeric text-5xl font-semibold text-[var(--brand-lime,#CDFF8C)]" role="timer" aria-live="off">{mmss(left)}</span>
        </Ring>
        {!finished ? (
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="inline-flex h-12 items-center gap-2 rounded-[12px] bg-[var(--brand-lime,#CDFF8C)] px-6 text-[15px] font-semibold text-[var(--brand-ink,#082A1C)] transition-colors hover:bg-white"
            >
              {running ? <><Pause size={18} />Pause</> : <><Play size={18} />Resume</>}
            </button>
            <Button size="lg" variant="ghost" className="border border-white/20 text-white hover:bg-white/10" onClick={() => { setRunning(false); setLeft(0); }}>Finish early</Button>
          </div>
        ) : (
          <div className="space-y-3 rounded-[16px] bg-bg p-5 text-left text-text" role="status">
            <p className="font-semibold">Nice. Take your {brk}-minute break first.</p>
            <p className="text-[13px] text-muted">When you&apos;re ready, how did it go?</p>
            <CheckInControl block={block} />
            <Link href="/app" className="inline-flex min-h-11 items-center text-[13px] font-semibold text-accent">Back to today →</Link>
          </div>
        )}
      </div>
    </main>
  );
}
