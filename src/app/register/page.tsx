import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthScreen } from "@/components/auth/auth-screen";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: `Create account — ${site.name}`,
  description: "Register a Cramless student profile to personalise and save your deterministic exam study plan.",
};

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="grid min-h-dvh place-items-center bg-bg text-muted">Loading…</div>}>
      <AuthScreen mode="register" />
    </Suspense>
  );
}
