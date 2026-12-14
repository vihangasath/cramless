import type { Metadata } from "next";
import { NOINDEX_NOFOLLOW_ROBOTS } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Design tokens",
  robots: NOINDEX_NOFOLLOW_ROBOTS,
};

export default function DevTokensLayout({ children }: { children: React.ReactNode }) {
  return children;
}
