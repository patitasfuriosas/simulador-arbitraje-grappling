/* Service worker generado en la build (ver astro.config.mjs). Hace que la app funcione sin conexión. */
const VERSION = '__VERSION__';
const CACHE = 'grappling-referee-' + VERSION;
const FONTS = 'grappling-referee-fuentes';
const PRECACHE = __PRECACHE__; // rutas relativas al alcance del SW

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(PRECACHE.map((p) => new URL(p, self.registration.scope).href)))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith('grappling-referee-') && k !== CACHE && k !== FONTS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Fuentes de Google: de la caché y se refrescan en segundo plano
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONTS).then((c) => c.match(req).then((hit) => {
      const red = fetch(req).then((r) => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || red;
    })));
    return;
  }

  // Todo lo demás de otros orígenes (Supabase, etc.) va directo a la red
  if (url.origin !== self.location.origin) return;

  // Páginas: red primero (versión nueva si hay conexión), caché si no
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then((r) => {
        const copia = r.clone();
        caches.open(CACHE).then((c) => c.put(req, copia));
        return r;
      }).catch(() => caches.match(req, {ignoreSearch: true}).then((r) => r || caches.match(self.registration.scope)))
    );
    return;
  }

  // Recursos propios: caché primero
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => {
    if (r.ok) { const copia = r.clone(); caches.open(CACHE).then((c) => c.put(req, copia)); }
    return r;
  })));
});
