// Service worker: keeps the app itself available and fast. Forecast data and map tiles always come from the network.
const VERSION = 'redsky-v84';
// What the cards need: saved as soon as the app is opened.
const SHELL = [
  './index.html', './places.js', './manifest.webmanifest', './icons/icon-192.png', './icons/apple-touch-icon.png',
  'https://unpkg.com/suncalc@1.9.0/suncalc.js',
];
// What only photo mode needs: saved the first time it is opened, so that the cards stay light.
const PHOTO = [
  './viewpoints.json', './terrain-worker.js', './icons/mapbox-logo.svg', './icons/icon-512.png',
  'https://unpkg.com/maplibre-gl@5.6.0/dist/maplibre-gl.css',
  'https://unpkg.com/maplibre-gl@5.6.0/dist/maplibre-gl.js',
  'https://unpkg.com/tz-lookup@6.1.25/tz.js',
  'https://unpkg.com/maplibre-contour@0.2.0/dist/index.min.js',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const scopePath = new URL(self.registration.scope).pathname;
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === location.origin;

  // The app page: network first, skipping the HTTP cache too (GitHub Pages lets it keep a page
  // for 10 minutes), so updates arrive right away; the saved copy of the same page when offline.
  // Only the two app pages are saved, the cards (index.html) and the map; any other page in scope just loads.
  const page = same ? url.pathname.slice(scopePath.length) : '-', appPage = ['', 'index.html', 'map.html'].includes(page);
  if (req.mode === 'navigate' && !appPage) return;
  if (appPage && (req.mode === 'navigate' || req.destination === 'document' || req.destination === '')) {
    const key = page === 'map.html' ? './map.html' : './index.html';
    e.respondWith(fetch(req, {cache: 'no-store'}).then(r => { const copy = r.clone(); if (r.ok) caches.open(VERSION).then(c => c.put(key, copy)); return r; })
      .catch(() => caches.match(key)));
    return;
  }
  // Forecast data: network first (a new run twice a day), the last copy when offline.
  if (same && url.pathname.startsWith(scopePath + 'globe/') && /\.(json|bin)$/.test(url.pathname)) {
    e.respondWith(fetch(req, {cache: 'no-cache'}).then(r => { const copy = r.clone(); if (r.status === 200) caches.open(VERSION).then(c => c.put(req, copy)); return r; })
      .catch(() => caches.match(req)));
    return;
  }
  // Place names (places/): the saved copy at once, refreshed from the network for next time; they rarely change.
  if (same && url.pathname.startsWith(scopePath + 'places/')) {
    const net = fetch(req).then(r => { const copy = r.clone(); if (r.ok) caches.open(VERSION).then(c => c.put(req, copy)); return r; });
    e.respondWith(caches.match(req).then(hit => hit || net));
    e.waitUntil(net.catch(() => {}));
    return;
  }
  // Libraries, fonts and icons: cache first (versioned URLs don't change).
  if ([...SHELL, ...PHOTO].some(s => req.url.endsWith(s.replace('./', '/')) || req.url === s) ||
      url.host === 'fonts.googleapis.com' || url.host === 'fonts.gstatic.com') {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
      const copy = r.clone(); if (r.ok || r.type === 'opaque') caches.open(VERSION).then(c => c.put(req, copy)); return r;
    })));
  }
  // Everything else (cloud images, map and elevation tiles, aurora) goes straight to the network.
});
