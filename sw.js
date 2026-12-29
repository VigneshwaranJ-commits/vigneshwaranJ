/* ================================================================
   VIGNESHWARAN J — Portfolio Service Worker (Offline PWA Support)
   ================================================================ */

const CACHE_NAME = 'vj-portfolio-v1';

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './projects.html',
  './style.css',
  './script.js',
  './manifest.json',
  './images/me.jpeg',
  './images/icon-192.png',
  './images/icon-512.png',
  './images/icon-maskable-512.png',
  './images/apple-touch-icon.png',
  './images/favicon-32x32.png',
  './images/favicon-16x16.png',
  './images/favicon.ico',
  './ppts/Secure%20admin%20panel.pptx',
  './ppts/Linux%20Privilege%20Escalation%20Demonstration%20Platform.pptx',
  './ppts/Smart_Home_Security_System.pptx',
];

const RUNTIME_CACHE_ORIGINS = [
  'https://fonts.googleapis.com',
  'https://fonts.gstatic.com',
  'https://cdn.jsdelivr.net',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  const isSameOrigin = url.origin === self.location.origin;
  const isRuntimeCacheOrigin = RUNTIME_CACHE_ORIGINS.includes(url.origin);

  // Navigation requests: network-first with cache fallback for offline mode
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request, { ignoreSearch: true });
          if (cached) return cached;
          return caches.match('./index.html');
        })
    );
    return;
  }

  // Same-origin assets & whitelisted font/icon CDNs: stale-while-revalidate
  if (isSameOrigin || isRuntimeCacheOrigin) {
    event.respondWith(
      caches.match(request, { ignoreSearch: isSameOrigin }).then((cached) => {
        const networkFetch = fetch(request)
          .then((response) => {
            if (response && (response.ok || response.type === 'opaque')) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return response;
          })
          .catch(() => cached);

        return cached || networkFetch;
      })
    );
  }
});
