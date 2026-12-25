// Futrack · service worker
// Solo guarda la interfaz (HTML, JS, CSS, tipografías, iconos). NUNCA guarda nada del juego:
// las llamadas a /api/ van siempre a la red, para no servir retos de otro día
// ni saltarse la comprobación del servidor (regla anti-spoiler).
const VERSION = 'v50';
const CACHE_APP = `futrack-app-${VERSION}`;
const CACHE_FUENTES = `futrack-fuentes-${VERSION}`;
const PRECARGA = ['/', '/manifest.webmanifest?v=2', '/icons/icon-192.png?v=2', '/icons/icon-512.png?v=2', '/icons/carga.webp?v=2'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE_APP);
    await cache.addAll(PRECARGA);
    // Los JS y CSS con hash que enlaza la página, para que la app abra sin conexión desde la primera vez.
    try {
      const html = await (await cache.match('/')).text();
      const assets = [...new Set(html.match(/\/assets\/[^"'\s)]+/g) || [])];
      await cache.addAll(assets);
    } catch { /* se guardarán al usarse */ }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const vigentes = new Set([CACHE_APP, CACHE_FUENTES]);
    for (const k of await caches.keys()) if (!vigentes.has(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});

const esFuente = (u) => u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com';
const esInterfaz = (u) => u.origin === self.location.origin
  && (u.pathname.startsWith('/assets/') || u.pathname.startsWith('/icons/')
      || u.pathname.startsWith('/cromos/') || u.pathname.startsWith('/avatares/') || u.pathname.startsWith('/jugadores/') || u.pathname.startsWith('/logros/') || u.pathname.startsWith('/especiales/') || u.pathname.startsWith('/sellos/') || u.pathname.startsWith('/iconos/') || u.pathname.startsWith('/gaceta/') || u.pathname.startsWith('/copa/') || u.pathname.startsWith('/sorteo/') || u.pathname.startsWith('/narrador/') || u.pathname.startsWith('/escudos-carrera/') || u.pathname.startsWith('/escudos-clubes/') || u.pathname.startsWith('/inocentes/')
      || u.pathname === '/manifest.webmanifest');

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);

  // Páginas: primero la red (así cada despliegue llega al momento); sin conexión, la última copia.
  if (req.mode === 'navigate' && u.origin === self.location.origin && !u.pathname.startsWith('/r/') && !u.pathname.startsWith('/api/')) {
    e.respondWith((async () => {
      try {
        const res = await fetch(req);
        // Solo la portada se guarda como copia sin conexión (19 dic): /p/… es una página para compartir que redirige
        if (res.ok && u.pathname === '/') (await caches.open(CACHE_APP)).put('/', res.clone());
        return res;
      } catch {
        return (await caches.match('/')) || Response.error();
      }
    })());
    return;
  }

  // Ficheros con hash de Vite e iconos: de la caché si están (no cambian nunca).
  if (esInterfaz(u)) {
    e.respondWith((async () => {
      const guardada = await caches.match(req);
      if (guardada) return guardada;
      const res = await fetch(req);
      if (res.ok) (await caches.open(CACHE_APP)).put(req, res.clone());
      return res;
    })());
    return;
  }

  // Tipografías de Google: copia guardada al instante y se actualiza por detrás.
  if (esFuente(u)) {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE_FUENTES);
      const guardada = await cache.match(req);
      const red = fetch(req).then((res) => { if (res.ok || res.type === 'opaque') cache.put(req, res.clone()); return res; }).catch(() => guardada);
      return guardada || red;
    })());
  }
  // Todo lo demás (/api/…) pasa directo a la red sin tocarlo.
});

// Avisos al móvil (13 dic): el servidor manda {titulo, cuerpo, url, etiqueta} cifrado; aquí se enseña y, al tocarlo,
// se abre (o se trae delante) la app en esa pantalla.
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { titulo: 'Futrack', cuerpo: e.data?.text() || '' }; }
  e.waitUntil(self.registration.showNotification(d.titulo || 'Futrack', {
    body: d.cuerpo || '', icon: '/icons/icon-192.png?v=2', badge: '/icons/icon-192.png?v=2',
    tag: d.etiqueta || undefined, renotify: !!d.etiqueta, data: { url: d.url || '/' },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || '/', self.location.origin).href;
  e.waitUntil((async () => {
    const lista = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const abierta = lista.find((c) => c.url.startsWith(self.location.origin));
    if (abierta) { await abierta.focus(); if ('navigate' in abierta) await abierta.navigate(url).catch(() => {}); return; }
    await self.clients.openWindow(url);
  })());
});
