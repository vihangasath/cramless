import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthScreen } from "@/components/auth/auth-screen";
import { NOINDEX_FOLLOW_ROBOTS } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your Cramless profile to build and access your personalised exam study schedule.",
  robots: NOINDEX_FOLLOW_ROBOTS,
};

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="grid min-h-dvh place-items-center bg-bg text-muted">Loading…</div>}>
      <AuthScreen mode="login" />
    </Suspense>
  );
}
