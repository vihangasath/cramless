import { afterEach, describe, expect, it } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { FAQ_ITEMS } from "@/components/landing/landing-data";
import { buildHomeJsonLd, buildPrivacyJsonLd, getSiteUrl } from "@/lib/seo";

const ENV_KEYS = [
  "NEXT_PUBLIC_SITE_URL",
  "SITE_URL",
  "VERCEL_PROJECT_PRODUCTION_URL",
  "VERCEL_URL",
] as const;

const savedEnv: Record<string, string | undefined> = Object.fromEntries(
  ENV_KEYS.map((k) => [k, process.env[k]]),
);

afterEach(() => {
  for (const key of ENV_KEYS) {
    if (savedEnv[key] === undefined) delete process.env[key];
    else process.env[key] = savedEnv[key];
  }
});

describe("SEO configuration, sitemap, robots, and JSON-LD", () => {
  it("resolves canonical site URL with priority order and strips trailing slash", () => {
    for (const k of ENV_KEYS) delete process.env[k];
    expect(getSiteUrl()).toBe("https://cramless.app");

    process.env.VERCEL_URL = "cramless-preview.vercel.app";
    expect(getSiteUrl()).toBe("https://cramless-preview.vercel.app");

    process.env.VERCEL_PROJECT_PRODUCTION_URL = "www.cramless.app";
    expect(getSiteUrl()).toBe("https://www.cramless.app");

    process.env.NEXT_PUBLIC_SITE_URL = "https://cramless.study/";
    expect(getSiteUrl()).toBe("https://cramless.study");
  });

  it("generates robots.txt allowing public pages and blocking private routes", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://cramless.study";
    const result = robots();
    const rules = Array.isArray(result.rules) ? result.rules[0] : result.rules;

    expect(result.sitemap).toBe("https://cramless.study/sitemap.xml");
    expect(result.host).toBe("https://cramless.study");
    expect(rules?.allow).toEqual(expect.arrayContaining(["/", "/privacy"]));
    expect(rules?.disallow).toEqual(
      expect.arrayContaining(["/api/", "/app/", "/start/", "/dev/", "/offline", "/login", "/register"]),
    );
  });

  it("generates sitemap.xml with public indexable URLs", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://cramless.study";
    const entries = sitemap();

    expect(entries.map((e) => e.url)).toEqual([
      "https://cramless.study/",
      "https://cramless.study/privacy",
    ]);
    expect(entries[0]?.priority).toBe(1);
  });

  it("builds valid Schema.org graph for homepage including WebSite, SoftwareApplication, and FAQPage", () => {
    const graph = buildHomeJsonLd("https://cramless.study")["@graph"] as Array<Record<string, unknown>>;
    const types = graph.map((node) => node["@type"]);

    expect(types).toEqual(["WebSite", "Organization", "SoftwareApplication", "WebPage", "FAQPage"]);

    const website = graph[0]!;
    expect(website.name).toBe("Cramless");
    expect(website.url).toBe("https://cramless.study");

    const faq = graph[4] as { mainEntity: Array<{ name: string; acceptedAnswer: { text: string } }> };
    expect(faq.mainEntity).toHaveLength(FAQ_ITEMS.length);
    expect(faq.mainEntity[0]?.name).toBe(FAQ_ITEMS[0]?.q);
  });

  it("builds valid BreadcrumbList JSON-LD for privacy page", () => {
    const graph = buildPrivacyJsonLd("https://cramless.study")["@graph"] as Array<Record<string, unknown>>;
    const breadcrumb = graph.find((node) => node["@type"] === "BreadcrumbList") as {
      itemListElement: Array<{ position: number; name: string; item: string }>;
    };

    expect(breadcrumb.itemListElement).toHaveLength(2);
    expect(breadcrumb.itemListElement[1]?.item).toBe("https://cramless.study/privacy");
  });
});
