"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { OnboardingShell } from "@/components/onboarding/shell";
import { TimeForm } from "@/components/onboarding/time-form";
import { Button } from "@/components/ui/button";
import { useApp } from "@/store";

export default function TimePage() {
  const router = useRouter();
  const profile = useApp((s) => s.profile);
  const setProfile = useApp((s) => s.setProfile);
  return (
    <OnboardingShell
      step={4}
      eyebrow="Step 4 · Availability & energy"
      title="Your time"
      subtitle="Tell us when you’re free. Everything here has a default — change what matters."
      footer={<><Link href="/start/modules" className="inline-flex h-11 items-center rounded-[12px] px-4 text-[13px] font-semibold text-muted hover:bg-surface hover:text-text">Back</Link><Button onClick={() => router.push("/start/generating")}>Continue</Button></>}
    >
      <TimeForm profile={profile} onChange={setProfile} />
    </OnboardingShell>
  );
}
