// Offline-Cache. VERSION erhöhen, wenn App-Dateien geändert werden.
// Kartenkacheln liegen in einem eigenen Speicher, der bei Updates erhalten bleibt.
const VERSION = 'gate24-v32';
const TILES = 'gate24-tiles';
const TILE_HOSTS = ['tiles.openfreemap.org', 'gibs.earthdata.nasa.gov'];
const SHELL = [
  './', 'index.html', 'app.css', 'app.enc', 'manifest.webmanifest',
  'assets/icon-180.png', 'assets/icon-192.png', 'assets/icon-512.png',
  'assets/vendor/jsQR.js', 'assets/vendor/maplibre-gl.js', 'assets/vendor/maplibre-gl.css',
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== TILES).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  // Karte: einmal geladen → für immer vom Gerät
  if (TILE_HOSTS.includes(url.hostname)) {
    e.respondWith(caches.open(TILES).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => {
      if (r.ok) c.put(e.request, r.clone());
      return r;
    }))));
    return;
  }
  if (url.origin !== location.origin) return;
  // App-Dateien: Netz zuerst (Updates kommen an), sonst Cache
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok && r.type === 'basic') { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); } return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
