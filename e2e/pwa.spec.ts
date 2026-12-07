import { expect, test } from "@playwright/test";

test("PWA manifest, icons, service worker, and offline fallback work", async ({ page, context, request }) => {
  const manifestRes = await request.get("/manifest.webmanifest");
  expect(manifestRes.status()).toBe(200);
  const manifest = await manifestRes.json();
  expect(manifest.display).toBe("standalone");
  expect(manifest.start_url).toBe("/app");

  for (const icon of manifest.icons as Array<{ src: string }>) {
    const iconRes = await request.get(icon.src);
    expect(iconRes.status()).toBe(200);
  }
  const appleIconRes = await request.get("/icons/apple-touch-icon.png");
  expect(appleIconRes.status()).toBe(200);

  const swRes = await request.get("/sw.js");
  expect(swRes.status()).toBe(200);
  expect(swRes.headers()["cache-control"]).toContain("no-store");
  expect(swRes.headers()["content-type"]).toContain("application/javascript");

  await page.goto("/");
  await page.evaluate(async () => {
    if (!("serviceWorker" in navigator)) throw new Error("No serviceWorker");
    await navigator.serviceWorker.ready;
  });

  // Go offline and verify navigation falls back cleanly to /offline
  await context.setOffline(true);
  await page.goto("/app", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: /offline/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /try again/i })).toBeVisible();
  await context.setOffline(false);
});
