/* 随口记 service worker — makes the app start offline.
 *
 * Strategy:
 *  - The app shell (index.html + its JS/CSS) is precached on install and
 *    refreshed in the background on every successful navigation.
 *  - Hashed build assets are cache-first: their URLs change on every deploy,
 *    so a cache hit can never be stale.
 *  - Everything else (the 26MB ONNX runtime, model downloads) is left to the
 *    browser's own HTTP cache — precaching those would be slower than useless.
 */

const VERSION = "v1";
const SHELL = `suikouji-shell-${VERSION}`;
const ASSETS = `suikouji-assets-${VERSION}`;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL)
      .then((cache) => cache.addAll(["./", "./index.html", "./manifest.webmanifest", "./favicon.svg"]))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== SHELL && key !== ASSETS)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

function isAsset(url) {
  return /\/assets\/[^/]+\.(?:js|css|woff2?|png|svg|jpg|jpeg|webp)$/i.test(url.pathname);
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Navigations: network first so a deploy is picked up immediately, with the
  // cached shell as the offline fallback.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(SHELL).then((cache) => cache.put("./index.html", copy));
          return response;
        })
        .catch(() =>
          caches
            .match("./index.html")
            .then((cached) => cached || caches.match("./"))
            .then((cached) => cached || Response.error())
        )
    );
    return;
  }

  if (isAsset(url)) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(ASSETS).then((cache) => cache.put(request, copy));
            }
            return response;
          })
      )
    );
  }
});
