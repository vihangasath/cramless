"use client";
import { useEffect, useState } from "react";

/** Current time, refreshed every `everyMs`. Starts null on the server so markup matches on hydration. */
export function useNow(everyMs = 30_000): Date | null {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const id = setInterval(tick, everyMs);
    return () => clearInterval(id);
  }, [everyMs]);
  return now;
}
