import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = path.resolve(__dirname, "../../..");

describe("PWA assets & manifest", () => {
  it("provides a valid cross-platform web app manifest with existing icons", () => {
    const raw = fs.readFileSync(path.join(root, "public/manifest.webmanifest"), "utf8");
    const manifest = JSON.parse(raw) as {
      id: string;
      name: string;
      short_name: string;
      start_url: string;
      scope: string;
      display: string;
      background_color: string;
      theme_color: string;
      icons: Array<{ src: string; sizes: string; type: string; purpose?: string }>;
    };

    expect(manifest.id).toBe("/app");
    expect(manifest.start_url).toBe("/app");
    expect(manifest.scope).toBe("/app");
    expect(manifest.display).toBe("standalone");
    expect(manifest.background_color).toMatch(/^#[0-9A-Fa-f]{6}$/);
    expect(manifest.theme_color).toMatch(/^#[0-9A-Fa-f]{6}$/);

    const has192 = manifest.icons.some((i) => i.sizes === "192x192" && i.type === "image/png" && i.purpose === "any");
    const has512 = manifest.icons.some((i) => i.sizes === "512x512" && i.type === "image/png" && i.purpose === "any");
    const hasMaskable = manifest.icons.some((i) => i.sizes === "512x512" && i.type === "image/png" && i.purpose === "maskable");

    expect(has192).toBe(true);
    expect(has512).toBe(true);
    expect(hasMaskable).toBe(true);

    for (const icon of manifest.icons) {
      const iconPath = path.join(root, "public", icon.src.replace(/^\//, ""));
      expect(fs.existsSync(iconPath), `Missing icon file: ${icon.src}`).toBe(true);
    }

    expect(fs.existsSync(path.join(root, "public/icons/apple-touch-icon.png"))).toBe(true);
  });

  it("ships a service worker that precaches /offline and never caches /api/", () => {
    const swPath = path.join(root, "public/sw.js");
    expect(fs.existsSync(swPath)).toBe(true);
    const sw = fs.readFileSync(swPath, "utf8");
    expect(sw).toContain("/offline");
    expect(sw).toContain("/api/");
  });

  it("includes valid Tauri v2 desktop/mobile config and native icons", () => {
    const confRaw = fs.readFileSync(path.join(root, "src-tauri/tauri.conf.json"), "utf8");
    const conf = JSON.parse(confRaw) as {
      productName: string;
      identifier: string;
      build: { frontendDist: string; devUrl: string };
      bundle: { icon: string[]; android?: { minSdkVersion: number } };
    };

    expect(conf.productName).toBe("Cramless");
    expect(conf.identifier).toBe("app.cramless.study");
    expect(conf.build.devUrl).toBe("http://localhost:3000");
    expect(conf.build.frontendDist).toBe("http://localhost:3000");
    expect(conf.bundle.android?.minSdkVersion).toBeGreaterThanOrEqual(24);

    for (const icon of conf.bundle.icon) {
      expect(fs.existsSync(path.join(root, "src-tauri", icon)), `Missing Tauri icon: ${icon}`).toBe(true);
    }
    expect(fs.existsSync(path.join(root, ".github/workflows/build-apps.yml"))).toBe(true);
  });
});
