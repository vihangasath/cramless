"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/** Bottom sheet on mobile, side sheet on desktop. Built on <dialog> so focus trapping and Esc come for free. */
export function Sheet({ open, onClose, title, children, className }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className={cn("sheet", className)} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }} aria-label={title}>
      {open && (
        <div className="flex max-h-[inherit] flex-col sm:h-full">
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
            <h2 className="font-display text-xl font-semibold leading-7">{title}</h2>
            <button onClick={onClose} aria-label="Close" className="grid size-11 place-items-center rounded-full hover:bg-surface-2"><X size={20} strokeWidth={1.75} /></button>
          </div>
          <div className="overflow-y-auto px-5 py-4">{children}</div>
        </div>
      )}
    </dialog>
  );
}
