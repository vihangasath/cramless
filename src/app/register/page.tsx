import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthScreen } from "@/components/auth/auth-screen";
import { NOINDEX_FOLLOW_ROBOTS } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Create account",
  description: "Register a Cramless student profile to personalise and save your deterministic exam study plan.",
  robots: NOINDEX_FOLLOW_ROBOTS,
};

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="grid min-h-dvh place-items-center bg-bg text-muted">Loading…</div>}>
      <AuthScreen mode="register" />
    </Suspense>
  );
}
