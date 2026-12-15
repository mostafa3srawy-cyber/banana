/* BANANA service worker: the shell is precached so the app opens instantly and offline
   shows a real screen. A navigation is always network-first and never answered from the
   cache while the network is up, so an old shell can never paint. */
const CACHE = 'banana-shell-v78';
const SHELL = ['offline.html', 'icon-192.png', 'icon-512.png', '/icon-maskable-512.png',
  'manifest.json', 'anime.css', 'assets/app/structure.css', 'assets/app/structure.js',
  'assets/track/live-map.css'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => Promise.allSettled(SHELL.map(u => c.add(new Request(u, { cache: 'reload' })))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.url.includes('/api/')) return;
  const isDocument = req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html');
  if (isDocument) {
    e.respondWith(fetch(req).catch(() => caches.match('offline.html')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res.ok && new URL(req.url).origin === location.origin) {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
    }
    return res;
  })));
});
