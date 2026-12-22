'use strict';

// Keep the Vercel root and the Pages subdirectory independent.
const scope = new URL(self.registration.scope);
const cachePrefix = 'ankit-portfolio:' + scope.pathname + ':';
const cacheName = cachePrefix + 'offline-v16';
const files = [
  'index.html', 'manifest.webmanifest', 'app-install.js', 'site.css', 'controls.css',
  'grain.css', 'motion.css', 'scenes.css', 'site.js', 'grain.js', 'motion.js',
  'projects.js', 'sand.js', 'scenes.js', 'grain.svg', 'portrait.png', 'portrait-navy.jpg', 'favicon.svg',
  'favicon.png', 'icons/app-192.png', 'icons/app-512.png',
  'icons/maskable-512.png', 'icons/apple-touch.png'
];
const assets = new Map(files.map(file => {
  const url = new URL(file, scope);
  return [url.pathname, url.href];
}));
const homepage = assets.get(new URL('index.html', scope).pathname);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll([...assets.values()].map(url => new Request(url, {cache:'reload'})))));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(names => Promise.all(names.filter(name => name.startsWith(cachePrefix) && name !== cacheName).map(name => caches.delete(name))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  if (url.origin !== scope.origin) return;
  const homeNavigation = request.mode === 'navigate' &&
    (url.pathname === scope.pathname || url.pathname === new URL(homepage).pathname);
  const key = homeNavigation ? homepage : assets.get(url.pathname);
  if (!key) return;

  // Live content wins; the cached public files only back up a failed connection.
  event.respondWith((async () => {
    let cache;
    try { cache = await caches.open(cacheName); } catch { /* Storage can be disabled. */ }
    try {
      const fresh = await fetch(request);
      if (fresh.ok && !fresh.redirected && cache) {
        try { await cache.put(key, fresh.clone()); } catch { /* Don’t interrupt the response. */ }
      }
      if (fresh.status < 500) return fresh;
      return await cache?.match(key) || fresh;
    } catch {
      const offline = await cache?.match(key);
      if (offline) return offline;
      return new Response('The portfolio is offline. Open it once while connected, then try again.', {
        status:503, headers:{'Content-Type':'text/plain; charset=utf-8'}
      });
    }
  })());
});
