// Lingaway Offline-First Service Worker
// - Cache-first for static bundles (/_next/static/*, /_next/image*) and saved media (/uploads/*, /images/*)
// - Separate caches for full HTML documents (PAGES_CACHE) and Next.js RSC payloads (RSC_CACHE)
//   so an RSC payload is NEVER served as HTML on F5 refresh
// - Automatically caches referenced /_next/static/* assets when storing HTML pages

const STATIC_CACHE = "lingaway-static-v3";
const PAGES_CACHE = "lingaway-pages-v3";
const RSC_CACHE = "lingaway-rsc-v3";
const MEDIA_CACHE = "lingaway-media-v1";

const IS_LOCALHOST =
  self.location.hostname === "localhost" ||
  self.location.hostname === "127.0.0.1";

const ALLOWED_CACHES = new Set([
  STATIC_CACHE,
  PAGES_CACHE,
  RSC_CACHE,
  MEDIA_CACHE,
]);

function normalizeUrlWithoutRsc(urlObj) {
  const clean = new URL(urlObj.href);
  clean.searchParams.delete("_rsc");
  clean.hash = "";
  return clean.href;
}

async function cacheAssetsFromHtml(htmlText) {
  try {
    const normalized = htmlText
      .replace(/\\\//g, "/")
      .replace(/&amp;/g, "&");
    const matches = normalized.match(/\/_next\/static\/[^"'\s<>\\]+/g);
    if (!matches || matches.length === 0) return;
    const unique = Array.from(new Set(matches));
    const staticCache = await caches.open(STATIC_CACHE);
    await Promise.all(
      unique.map(async (assetPath) => {
        try {
          const assetUrl = new URL(assetPath, self.location.origin).href;
          if (!IS_LOCALHOST) {
            const existing = await staticCache.match(assetUrl);
            if (existing) return;
          }
          const res = await fetch(assetUrl, { credentials: "same-origin" });
          if (res.ok) {
            await staticCache.put(assetUrl, res);
          }
        } catch {
          // Ignore individual asset failure
        }
      })
    );
  } catch {
    // Ignore HTML parse errors
  }
}

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) =>
        cache.addAll(["/manifest.json", "/favicon.ico"]).catch(() => {})
      )
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => !ALLOWED_CACHES.has(k))
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // 0. Always cache Clerk's static browser bundles (clerk.browser.js, ui.browser.js)
  // regardless of whether they come from *.clerk.accounts.dev, jsdelivr, or /__clerk proxy
  const isClerkStaticJs =
    url.pathname.endsWith("/clerk.browser.js") ||
    url.pathname.endsWith("/ui.browser.js") ||
    (url.pathname.includes("@clerk/") && url.pathname.endsWith(".js"));

  if (isClerkStaticJs) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const cached =
          (await cache.match(request, { ignoreVary: true })) ||
          (await cache.match(url.href, { ignoreVary: true }));
        if (cached) return cached;
        if (!self.navigator.onLine) {
          return new Response("/* offline clerk stub */", {
            status: 200,
            headers: { "Content-Type": "application/javascript; charset=utf-8" },
          });
        }
        try {
          const response = await fetch(request);
          if (response.ok || response.type === "opaque") {
            cache.put(request, response.clone());
            cache.put(url.href, response.clone());
          }
          return response;
        } catch {
          return new Response("/* offline clerk stub */", {
            status: 200,
            headers: { "Content-Type": "application/javascript; charset=utf-8" },
          });
        }
      })
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  // Never intercept API or Clerk auth routes — client offlineStore handles API fallback
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/__clerk")) {
    return;
  }

  // 1. Media assets (TTS MP3s, AI illustrations, course banners, scenario images): Cache-first
  if (
    url.pathname.startsWith("/uploads/") ||
    url.pathname.startsWith("/images/")
  ) {
    event.respondWith(
      caches.open(MEDIA_CACHE).then(async (cache) => {
        const cached =
          (await cache.match(request)) || (await cache.match(url.pathname));
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response.ok) {
            cache.put(request, response.clone());
          }
          return response;
        } catch {
          return new Response("", { status: 503 });
        }
      })
    );
    return;
  }

  // 2. Next.js static bundles, fonts, optimized images, manifest & favicon:
  // On localhost (dev server), use network-first when online so edited chunks are never stale,
  // and instant cache when offline. In production, use cache-first.
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/_next/image") ||
    url.pathname === "/manifest.json" ||
    url.pathname === "/favicon.ico" ||
    /\.(?:ico|webmanifest|woff2?)$/i.test(url.pathname)
  ) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const readCached = async () =>
          (await cache.match(request)) || (await cache.match(url.pathname));

        if (!self.navigator.onLine) {
          return (await readCached()) || new Response("", { status: 503 });
        }

        if (!IS_LOCALHOST) {
          const cached = await readCached();
          if (cached) return cached;
        }

        try {
          const response = await fetch(request);
          if (response.ok) {
            cache.put(request, response.clone());
            if (url.search) {
              cache.put(url.pathname, response.clone());
            }
          }
          return response;
        } catch {
          return (await readCached()) || new Response("", { status: 503 });
        }
      })
    );
    return;
  }

  // 3. Next.js App Router RSC payloads:
  // When offline, return a network error so Next.js cleanly falls back to a full HTML
  // navigation served from PAGES_CACHE (avoiding stale Next-Router-State-Tree mismatches).
  const isRscRequest =
    request.headers.get("RSC") === "1" ||
    url.searchParams.has("_rsc") ||
    request.headers.get("Next-Router-State-Tree") !== null;

  if (isRscRequest) {
    event.respondWith(
      (async () => {
        if (!self.navigator.onLine) {
          return Response.error();
        }
        try {
          return await fetch(request);
        } catch {
          return Response.error();
        }
      })()
    );
    return;
  }

  // 4. Full HTML Page Navigations (F5 reload / direct URL / hard navigation fallback)
  const isNavigation =
    request.mode === "navigate" ||
    (request.headers.get("Accept") || "").includes("text/html");

  if (isNavigation) {
    const exactKey = normalizeUrlWithoutRsc(url);
    const pathOnlyKey = `${url.origin}${url.pathname}`;

    const serveCachedPage = async (cache) => {
      const cachedExact = await cache.match(exactKey);
      if (cachedExact) return cachedExact;

      const cachedPath = await cache.match(pathOnlyKey);
      if (cachedPath) return cachedPath;

      return new Response(
        "<!doctype html><html lang='pl'><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>Lingaway — Offline</title></head><body style='font-family:sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px;text-align:center;background:#f7faf9;color:#191c1b'><div><h1 style='margin:0 0 8px'>Brak połączenia</h1><p style='margin:0 0 16px;color:#404946'>Ta strona nie została jeszcze zapisana w pamięci offline. Wróć do listy kursów lub połącz się z siecią.</p><div style='display:flex;gap:12px;justify-content:center;flex-wrap:wrap'><a href='/course-page' style='display:inline-block;padding:10px 20px;border-radius:999px;background:#006a60;color:#fff;text-decoration:none;font-weight:500'>Moje kursy</a><a href='/main-page' style='display:inline-block;padding:10px 20px;border-radius:999px;border:1px solid #006a60;color:#006a60;text-decoration:none;font-weight:500'>Strona główna</a></div></div></body></html>",
        {
          status: 503,
          headers: { "Content-Type": "text/html; charset=utf-8" },
        }
      );
    };

    event.respondWith(
      caches.open(PAGES_CACHE).then(async (cache) => {
        if (!self.navigator.onLine) {
          return serveCachedPage(cache);
        }
        try {
          const response = await fetch(request);
          const contentType = response.headers.get("content-type") || "";
          if (
            response.ok &&
            !response.redirected &&
            contentType.includes("text/html")
          ) {
            const cloneForCache = response.clone();
            const cloneForAssets = response.clone();
            cache.put(exactKey, cloneForCache);
            if (exactKey !== pathOnlyKey) {
              cache.put(pathOnlyKey, response.clone());
            }
            event.waitUntil(
              cloneForAssets.text().then((html) => cacheAssetsFromHtml(html))
            );
          }
          return response;
        } catch {
          return serveCachedPage(cache);
        }
      })
    );
  }
});
