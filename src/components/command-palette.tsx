"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "@/store";

/** Cmd/Ctrl+K — go anywhere, replan, "I'm sick today", export. */
export function CommandPalette() {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const [q, setQ] = useState("");
  const modules = useApp((s) => s.modules);
  const { previewReplan, sickToday, exportJson } = useApp.getState();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setQ(""); ref.current?.showModal(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const items = useMemo(() => [
    { label: "Go to Today", run: () => router.push("/app") },
    { label: "Go to Calendar", run: () => router.push("/app/calendar") },
    { label: "Go to Settings", run: () => router.push("/app/settings") },
    ...modules.map((m) => ({ label: `Go to ${m.code} ${m.name}`, run: () => router.push(`/app/modules/${m.id}`) })),
    { label: "Replan now", run: () => void previewReplan("manual") },
    { label: "I'm sick today", run: () => void sickToday() },
    { label: "Export plan (JSON)", run: () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([exportJson()], { type: "application/json" })); a.download = "study-plan.json"; a.click(); } },
  ].filter((i) => i.label.toLowerCase().includes(q.toLowerCase())), [modules, q, router, previewReplan, sickToday, exportJson]);
  return (
    <dialog ref={ref} aria-label="Command palette" className="sheet !inset-auto !m-auto !h-auto !w-[min(32rem,92vw)] !rounded-xl" onClick={(e) => e.target === ref.current && ref.current.close()}>
      <div className="p-3">
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type a command…" aria-label="Command" className="h-11 w-full rounded-md border border-border bg-surface px-3" onKeyDown={(e) => { if (e.key === "Enter" && items[0]) { items[0].run(); ref.current?.close(); } }} />
        <ul className="mt-2 max-h-72 overflow-y-auto">{items.map((i) => <li key={i.label}><button className="min-h-11 w-full rounded-md px-3 text-left text-[13px] hover:bg-surface-2" onClick={() => { i.run(); ref.current?.close(); }}>{i.label}</button></li>)}</ul>
      </div>
    </dialog>
  );
}
