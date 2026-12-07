"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { cn } from "@/lib/utils";

type Props = {
  variant?: "light" | "dark";
  showLabel?: boolean;
  className?: string;
};

export function ThemeToggle({ variant = "light", showLabel = false, className }: Props) {
  const { resolved, setMode } = useTheme();
  const isDark = resolved === "dark";
  const next = isDark ? "light" : "dark";
  const label = isDark ? "Switch to light theme" : "Switch to dark theme";

  const handleToggle = () => {
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => void;
    };
    if (!reduce && typeof doc.startViewTransition === "function") {
      doc.startViewTransition(() => setMode(next));
    } else {
      setMode(next);
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex h-11 items-center justify-center gap-2 rounded-[12px] border text-[13px] font-semibold transition-colors duration-200",
        showLabel ? "px-3.5" : "w-11 px-0",
        variant === "dark"
          ? "border-white/20 bg-white/5 text-white hover:bg-[var(--brand-lime,#CDFF8C)] hover:text-[var(--brand-ink,#082A1C)] hover:border-transparent"
          : "border-border bg-surface text-text hover:bg-[var(--brand-lime,#CDFF8C)] hover:text-[var(--brand-ink,#082A1C)] hover:border-transparent",
        className,
      )}
    >
      {isDark ? <Sun size={17} aria-hidden /> : <Moon size={17} aria-hidden />}
      {showLabel && <span>{isDark ? "Light" : "Dark"}</span>}
    </button>
  );
}
