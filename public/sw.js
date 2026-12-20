const CACHE_NAME = "oris-studio-v4";

const SHELL_ASSETS = [
  "/",
  "/index.html",
  "/oris-mark.svg",
  "/manifest.webmanifest",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(
          SHELL_ASSETS.map((assetUrl) =>
            cache.add(new Request(assetUrl, { cache: "reload" }))
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((staleKey) => caches.delete(staleKey))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

function isCacheFirstAsset(url) {
  const sameOrigin = url.origin === self.location.origin;
  if (sameOrigin) {
    if (url.pathname.startsWith("/assets/")) return true;
    if (
      url.pathname === "/oris-mark.svg" ||
      url.pathname === "/favicon.svg" ||
      url.pathname === "/manifest.webmanifest"
    ) {
      return true;
    }
  }
  if (url.hostname === "fonts.gstatic.com" || url.pathname.endsWith(".woff2")) {
    return true;
  }
  return false;
}

function isDevRuntimePath(url) {
  if (url.origin !== self.location.origin) return false;
  return (
    url.pathname.startsWith("/@") ||
    url.pathname.startsWith("/src/") ||
    url.pathname.startsWith("/node_modules/")
  );
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response && (response.ok || response.type === "opaque")) {
    const cache = await caches.open(CACHE_NAME);
    cache.put(request, response.clone());
  }
  return response;
}

async function networkFirstNavigation(request) {
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, response.clone());
      cache.put("/index.html", response.clone());
    }
    return response;
  } catch {
    const directMatch = await caches.match(request);
    if (directMatch) return directMatch;
    const shellMatch = await caches.match("/index.html");
    if (shellMatch) return shellMatch;
    const rootMatch = await caches.match("/");
    if (rootMatch) return rootMatch;
    return new Response("Offline — Oris shell unavailable.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  if (!url.protocol.startsWith("http")) return;

  // Never intercept API routes or Vite HMR module paths
  if (url.pathname === "/api" || url.pathname.startsWith("/api/")) return;
  if (isDevRuntimePath(url)) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirstNavigation(request));
    return;
  }

  if (isCacheFirstAsset(url)) {
    event.respondWith(cacheFirst(request));
  }
});
