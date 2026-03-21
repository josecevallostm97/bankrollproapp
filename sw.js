/* ═══════════════════════════════════════════════════
   BankrollPro Service Worker
   JC Tech Partners — v1.0
   ═══════════════════════════════════════════════════ */

const CACHE_NAME = 'bankrollpro-v1';

// Archivos que se guardan para funcionar sin internet
const ASSETS_TO_CACHE = [
  '/bankrollproapp/',
  '/bankrollproapp/index.html',
  '/bankrollproapp/manifest.json',
  '/bankrollproapp/icons/icon-192.png',
  '/bankrollproapp/icons/icon-512.png'
];

/* ── Instalación: guardar archivos en caché ── */
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(ASSETS_TO_CACHE).catch(() => {
        // Si algún archivo falla, continúa igual
      });
    })
  );
  self.skipWaiting();
});

/* ── Activación: limpiar cachés antiguas ── */
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(k => k !== CACHE_NAME)
          .map(k => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

/* ── Fetch: Network first, caché como fallback ── */
self.addEventListener('fetch', event => {
  // Solo manejar GET requests del mismo origen
  if (event.request.method !== 'GET') return;
  if (!event.request.url.startsWith(self.location.origin)) return;

  // Firebase siempre va a la red (no cachear datos de usuario)
  if (event.request.url.includes('firestore') ||
      event.request.url.includes('firebase') ||
      event.request.url.includes('googleapis')) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then(response => {
        // Guardar copia fresca en caché
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
        return response;
      })
      .catch(() => {
        // Sin internet → servir desde caché
        return caches.match(event.request).then(cached => {
          if (cached) return cached;
          // Fallback: devolver index.html para rutas desconocidas
          return caches.match('/bankrollproapp/index.html');
        });
      })
  );
});
