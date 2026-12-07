import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthScreen } from "@/components/auth/auth-screen";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: `Sign in — ${site.name}`,
  description: "Sign in to your Cramless profile to build and access your personalised exam study schedule.",
};

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="grid min-h-dvh place-items-center bg-bg text-muted">Loading…</div>}>
      <AuthScreen mode="login" />
    </Suspense>
  );
}
