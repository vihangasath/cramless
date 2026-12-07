const CACHE_NAME = "cramless-shell-v1";
const OFFLINE_URL = "/offline";
const PRECACHE_URLS = [
  OFFLINE_URL,
  "/manifest.webmanifest",
  "/icon.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/apple-touch-icon.png",
];

async function precacheOfflineShell() {
  const cache = await caches.open(CACHE_NAME);
  await Promise.allSettled(
    PRECACHE_URLS.map((url) => cache.add(new Request(url, { cache: "reload" }))),
  );

  // Also cache static CSS/JS assets referenced by /offline so the offline screen renders fully styled.
  try {
    const res = await fetch(OFFLINE_URL, { cache: "reload" });
    if (!res.ok) return;
    await cache.put(OFFLINE_URL, res.clone());
    const html = await res.text();
    const assetPaths = new Set();
    const re = /\/_next\/static\/[^"'\s)\\<>]+/g;
    let match;
    while ((match = re.exec(html)) !== null) {
      assetPaths.add(match[0]);
    }
    await Promise.allSettled(
      [...assetPaths].map((assetUrl) => cache.add(new Request(assetUrl, { cache: "reload" }))),
    );
  } catch {
    // Ignore during install if offline page assets fail; navigation fallback still works.
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(precacheOfflineShell());
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

function isStaticAsset(pathname) {
  return (
    pathname.startsWith("/_next/static/") ||
    pathname.startsWith("/icons/") ||
    pathname === "/icon.svg" ||
    pathname === "/manifest.webmanifest"
  );
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Never cache API, auth, HMR, or Next.js RSC data requests.
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/_next/webpack-hmr") ||
    url.searchParams.has("_rsc") ||
    req.headers.get("rsc") === "1"
  ) {
    return;
  }

  // Navigation requests: Network-first, never cache authenticated HTML, fallback to /offline.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).catch(async () => {
        const cached = await caches.match(OFFLINE_URL);
        if (cached) return cached;
        return new Response(
          "<!doctype html><html lang='en'><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>Offline — Cramless</title></head><body style='font-family:system-ui,sans-serif;padding:2rem;background:#082A1C;color:#fff'><h1>You&apos;re offline</h1><p>Reconnect to open your Cramless study schedule.</p></body></html>",
          { status: 503, headers: { "content-type": "text/html; charset=utf-8" } },
        );
      }),
    );
    return;
  }

  // Static shell assets: Stale-While-Revalidate so offline assets stay available and updates propagate.
  if (isStaticAsset(url.pathname)) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(req);
        const networkPromise = fetch(req)
          .then((res) => {
            if (res.ok && res.type === "basic") {
              void cache.put(req, res.clone());
            }
            return res;
          })
          .catch(() => null);
        if (cached) return cached;
        const fresh = await networkPromise;
        return fresh ?? new Response("", { status: 504 });
      }),
    );
  }
});
