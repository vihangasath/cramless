"use client";

import { RefreshCw, Wifi, WifiOff } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";

function subscribeOnline(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

export function OfflineActions() {
  const router = useRouter();
  const online = useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  );

  const retry = () => {
    if (window.location.pathname === "/offline") {
      router.push("/app");
      return;
    }
    window.location.reload();
  };

  return (
    <div className="space-y-5">
      <div
        role="status"
        className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5 text-[13px] font-medium text-muted"
      >
        {online ? (
          <>
            <Wifi size={15} className="text-success" aria-hidden />
            <span>Back online — ready to reconnect</span>
          </>
        ) : (
          <>
            <WifiOff size={15} className="text-warning" aria-hidden />
            <span>No internet connection detected</span>
          </>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <Button type="button" onClick={retry}>
          <RefreshCw size={16} aria-hidden />
          Try again
        </Button>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center justify-center rounded-[12px] border border-border bg-surface px-5 text-[15px] font-semibold text-text transition-colors hover:bg-surface-2"
        >
          Go to overview
        </Link>
      </div>
    </div>
  );
}
