// Service worker: keeps the app itself available and fast. Forecast data and map tiles always come from the network.
// The number is put in at publishing: .github/workflows/pages.yml replaces it with the commit's, so it changes with every push.
const VERSION = 'redsky-v99';
// What the cards need: saved as soon as the app is opened.
const SHELL = [
  './index.html', './places.js?' + VERSION, './lang.js?' + VERSION, './share.js?' + VERSION, './photo.js?' + VERSION, './scenes.js?' + VERSION, './lands.js?' + VERSION, './cross.js?' + VERSION, './places/globe.webp', './evening.js?' + VERSION, './places/horizon.png', './places/lands/index.json', './places/lands/IL.json', './intro.js?' + VERSION, './skies.js?' + VERSION, './manifest.webmanifest', './manifest-en.webmanifest', './fonts/ohad-square-regular.woff2', './fonts/ohad-square-medium.woff2', './fonts/ohad-square-bold.woff2', './fonts/shmul.woff2', './icons/icon-192.png', './icons/apple-touch-icon.png',
  './vendor/suncalc@1.9.0/suncalc.js',
];
// What only photo mode needs, and the texts of the other languages: saved the first time each is opened, so that the cards stay light.
const PHOTO = [
  './lang/es.js', './lang/fr.js', './lang/de.js', './lang/it.js', './lang/pt.js', './lang/ru.js',
  './viewpoints.json', './terrain-worker.js', './stand.js?' + VERSION, './icons/mapbox-logo.svg', './icons/icon-512.png',
  './fonts/map-regular-0-255.pbf', './fonts/map-regular-1280-1535.pbf', './fonts/map-bold-0-255.pbf', './fonts/map-bold-1280-1535.pbf',
  './vendor/maplibre-gl@5.6.0/maplibre-gl.css', './vendor/maplibre-gl@5.6.0/maplibre-gl.js', './vendor/tz-lookup@6.1.25/tz.js',
  './vendor/maplibre-contour@0.2.0/index.min.js', './vendor/mapbox-gl-rtl-text@0.3.0/mapbox-gl-rtl-text.js',
];

self.addEventListener('install', e => {
  // our own files past the browser's cache: it may still hold the ones of the version before
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => u[0] === '.' ? new Request(u, {cache: 'reload'}) : u))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const scopePath = new URL(self.registration.scope).pathname;
const bare = u => { const x = new URL(u, self.registration.scope); return x.origin + x.pathname; }, LIBS = new Set([...SHELL, ...PHOTO].map(bare));
// Keeps a forecast file. Its number files are asked for by their run (?run=…) and one run of each is kept, so that the numbers
// of one run are never read with the days of another.
async function keep(req, res) {
  const c = await caches.open(VERSION), url = new URL(req.url); await c.put(req, res);
  if (url.searchParams.has('run')) for (const k of await c.keys()) { const u = new URL(k.url); if (u.pathname === url.pathname && u.search !== url.search) await c.delete(k); }
}
// a saved copy, marked as one: the page says that there is no connection, and asks again when it is back
const savedCopy = req => caches.match(req).then(hit => { if (!hit) return Response.error(); const h = new Headers(hit.headers); h.set('x-saved', '1'); return new Response(hit.body, {status: hit.status, headers: h}); });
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
    e.respondWith(fetch(req, {cache: 'no-store'}).then(r => { if (r.status >= 500) throw new Error(r.status); const copy = r.clone(); if (r.ok) e.waitUntil(caches.open(VERSION).then(c => c.put(key, copy)).catch(() => {})); return r; })
      .catch(() => caches.match(key).then(hit => hit || Response.error())));
    return;
  }
  // Forecast data: network first (a new run twice a day), the last copy when offline.
  if (same && url.pathname.startsWith(scopePath + 'globe/') && /\.(json|bin)$/.test(url.pathname)) {
    e.respondWith(fetch(req, {cache: 'no-cache'}).then(r => { if (r.status === 200) e.waitUntil(keep(req, r.clone()).catch(() => {})); return r; })
      .catch(() => savedCopy(req)));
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
  if (LIBS.has(url.origin + url.pathname) ||
      url.host === 'fonts.googleapis.com' || url.host === 'fonts.gstatic.com') {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req, same ? {cache: 'no-cache'} : {}).then(r => {
      const copy = r.clone(); if (r.ok || r.type === 'opaque') caches.open(VERSION).then(c => c.put(req, copy)); return r;
    })));
  }
  // Everything else (cloud images, map and elevation tiles, aurora) goes straight to the network.
});
