"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

interface ToastState { message: string; action?: { label: string; run: () => void } }
const Ctx = createContext<(t: ToastState) => void>(() => {});
export const useToast = () => useContext(Ctx);

/** One toast at a time; actions (Undo) stay for 10 s. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [t, setT] = useState<ToastState | null>(null);
  const show = useCallback((s: ToastState) => setT(s), []);
  useEffect(() => {
    if (!t) return;
    const id = setTimeout(() => setT(null), t.action ? 10_000 : 4_000);
    return () => clearTimeout(id);
  }, [t]);
  return (
    <Ctx.Provider value={show}>
      {children}
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[calc(5rem+var(--safe-bottom))] z-50 flex justify-center px-4 sm:bottom-[calc(1.5rem+var(--safe-bottom))]">
        {t && (
          <div className="pointer-events-auto flex items-center gap-3 rounded-lg border border-border bg-surface px-4 py-3 shadow-[var(--shadow-md)]">
            <span className="text-[13px] font-medium">{t.message}</span>
            {t.action && <button className="min-h-11 rounded-md px-2 text-[13px] font-semibold text-accent hover:underline" onClick={() => { t.action!.run(); setT(null); }}>{t.action.label}</button>}
          </div>
        )}
      </div>
    </Ctx.Provider>
  );
}
