// The production build replaces these tokens with the versioned asset list.
const APP_CACHE = "gochecklists-app-__BUILD_VERSION__";
const SPRITE_CACHE = "gochecklists-sprites-__SPRITE_VERSION__";
const PRECACHE_URLS = __PRECACHE_URLS__;
const precachedPaths = new Set(PRECACHE_URLS);
const appRoutes = new Set(["/", "/dex", "/shiny", "/lucky", "/shadow"]);

self.addEventListener("install", (event) => {
  // Make the complete app shell available before activating a new version.
  event.waitUntil((async () => {
    const cache = await caches.open(APP_CACHE);
    try {
      await cache.addAll(PRECACHE_URLS.map((url) => new Request(url, { cache: "reload" })));
    } catch (error) {
      await caches.delete(APP_CACHE);
      throw error;
    }
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.map((name) => {
      if (name.startsWith("gochecklists-app-") && name !== APP_CACHE) {
        return caches.delete(name);
      }
      if (name.startsWith("gochecklists-sprites-") && name !== SPRITE_CACHE) {
        return caches.delete(name);
      }
    }));
    await self.clients.claim();
  })());
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") {
    event.waitUntil(self.skipWaiting());
  }
});

async function cachedAsset(request) {
  // Match the canonical precache key. Module requests may have different Origin
  // headers even though the same-origin build asset is identical.
  const cached = await caches.match(new URL(request.url).pathname, { cacheName: APP_CACHE });
  return cached || fetch(request);
}

async function cachedSprite(request) {
  const coreImage = await caches.match(request.url, { cacheName: APP_CACHE });
  if (coreImage) return coreImage;

  let cache;
  try {
    cache = await caches.open(SPRITE_CACHE);
    const cached = await cache.match(request);
    if (cached) return cached;
  } catch {
    // Storage may be full or disabled. The online image can still be fetched.
  }

  try {
    const response = await fetch(request);
    if (response.ok && response.headers.get("content-type")?.startsWith("image/")) {
      if (cache) await cache.put(request, response.clone()).catch(() => {});
      return response;
    }
  } catch {
    // The checklist remains usable when an unvisited sprite is unavailable offline.
  }

  return await caches.match("/images/pokeball.png", { cacheName: APP_CACHE }) || Response.error();
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  const route = url.pathname.replace(/\/$/, "") || "/";
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate" && route === "/unown") {
    event.respondWith(Response.redirect(new URL("/dex", url).href, 301));
  } else if (request.mode === "navigate" && appRoutes.has(route)) {
    // Keep the HTML and its hashed JavaScript assets on the same app version.
    event.respondWith((async () => {
      const page = await caches.match(route, { cacheName: APP_CACHE });
      return page || fetch(request);
    })());
  } else if (precachedPaths.has(url.pathname) && !url.search) {
    event.respondWith(cachedAsset(request));
  } else if (url.pathname.startsWith("/images/sprites/") || url.pathname.startsWith("/images/shiny-sprites/")) {
    event.respondWith(cachedSprite(request));
  }
});
