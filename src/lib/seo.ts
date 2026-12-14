import type { Metadata } from "next";
import { FAQ_ITEMS } from "@/components/landing/landing-data";
import { site } from "@/config/site";

const DEFAULT_SITE_URL = "https://cramless.app";

function normalizeOrigin(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

/**
 * Resolves the canonical public origin for metadataBase, sitemap, robots, and JSON-LD.
 * Checks explicit NEXT_PUBLIC_SITE_URL first, then Vercel production/deployment URLs.
 */
export function getSiteUrl(): string {
  const candidates = [
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.SITE_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_URL,
  ];
  for (const candidate of candidates) {
    if (candidate && candidate.trim().length > 0) {
      return normalizeOrigin(candidate);
    }
  }
  return DEFAULT_SITE_URL;
}

export const SEO_KEYWORDS: string[] = [
  "Cramless",
  "Cramless app",
  "Cramless study planner",
  "Cramless exam planner",
  "exam timetable planner",
  "study schedule generator",
  "university exam revision planner",
  "spaced repetition study schedule",
  "exam timetable PDF to study plan",
  "deterministic study planner",
  "exam revision timetable maker",
  "active recall study scheduler",
];

export const NOINDEX_FOLLOW_ROBOTS: Metadata["robots"] = {
  index: false,
  follow: true,
  googleBot: {
    index: false,
    follow: true,
  },
};

export const NOINDEX_NOFOLLOW_ROBOTS: Metadata["robots"] = {
  index: false,
  follow: false,
  googleBot: {
    index: false,
    follow: false,
  },
};

export function buildHomeJsonLd(baseUrl = getSiteUrl()) {
  const websiteId = `${baseUrl}/#website`;
  const orgId = `${baseUrl}/#organization`;
  const appId = `${baseUrl}/#app`;
  const webpageId = `${baseUrl}/#webpage`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": websiteId,
        name: site.name,
        alternateName: ["Cramless Exam Planner", "Cramless Study Planner"],
        url: baseUrl,
        description: site.description,
        inLanguage: "en",
        publisher: { "@id": orgId },
      },
      {
        "@type": "Organization",
        "@id": orgId,
        name: site.name,
        url: baseUrl,
        logo: {
          "@type": "ImageObject",
          url: `${baseUrl}/icons/icon-512.png`,
          width: 512,
          height: 512,
        },
      },
      {
        "@type": "SoftwareApplication",
        "@id": appId,
        name: site.name,
        alternateName: "Cramless Exam & Study Planner",
        applicationCategory: "EducationalApplication",
        applicationSubCategory: "Exam Timetable & Study Schedule Planner",
        operatingSystem: "Web, PWA, macOS, Windows, Linux, iOS, Android",
        url: baseUrl,
        description: site.description,
        isAccessibleForFree: true,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
        publisher: { "@id": orgId },
        featureList: [
          "PDF, screenshot, and table exam timetable extraction",
          "Deterministic 10-stage TypeScript scheduling engine",
          "Automatic +1, +3, and +7 day spaced repetition reviews",
          "Earliest-Deadline-First (EDF) triage with stance floors",
          "One-tap replanning with diff preview and Undo",
          "Local-first IndexedDB storage and .ics calendar export",
        ],
      },
      {
        "@type": "WebPage",
        "@id": webpageId,
        url: baseUrl,
        name: site.title,
        description: site.description,
        inLanguage: "en",
        isPartOf: { "@id": websiteId },
        about: { "@id": appId },
        primaryImageOfPage: {
          "@type": "ImageObject",
          url: `${baseUrl}/opengraph-image`,
        },
      },
      {
        "@type": "FAQPage",
        "@id": `${baseUrl}/#faq`,
        mainEntity: FAQ_ITEMS.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.a,
          },
        })),
      },
    ],
  };
}

export function buildPrivacyJsonLd(baseUrl = getSiteUrl()) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${baseUrl}/privacy#webpage`,
        url: `${baseUrl}/privacy`,
        name: `Privacy Policy | ${site.name}`,
        description:
          "How Cramless handles your exam timetable and study schedule locally on your device with IndexedDB and memory-only timetable extraction.",
        inLanguage: "en",
        isPartOf: { "@id": `${baseUrl}/#website` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: site.name,
            item: baseUrl,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Privacy Policy",
            item: `${baseUrl}/privacy`,
          },
        ],
      },
    ],
  };
}
