/**
 * Guarda la app (página, código, letra e íconos) para que abra aunque no haya conexión.
 * Nunca guarda precios ni respuestas del servidor: sin conexión la app dice que no hay datos.
 */
const CACHE = 'app-v1';
const PAGE = '/';
const LOGO = '/favicon.svg';
/** Cada publicación trae archivos con otro nombre: se borran los más viejos. */
const MAX_FILES = 40;

/** La misma dirección es siempre el mismo archivo, aunque cambien los encabezados del pedido. */
const find = (key) => caches.match(key, { ignoreVary: true });

const isPage = (response) => (response.headers.get('content-type') || '').includes('text/html');

const save = async (key, response) => {
  const cache = await caches.open(CACHE);
  await cache.put(key, response);
  const files = (await cache.keys()).filter((r) => new URL(r.url).pathname.startsWith('/assets/'));
  await Promise.all(files.slice(0, Math.max(0, files.length - MAX_FILES)).map((r) => cache.delete(r)));
};

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  // La página siempre se pide primero a la red, para que las novedades lleguen enseguida
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok && isPage(response)) event.waitUntil(save(PAGE, response.clone()));
          return response;
        })
        .catch(async () => (await find(PAGE)) || Response.error())
    );
    return;
  }

  if (url.pathname === LOGO) {
    event.respondWith(fetch(request).catch(async () => (await find(LOGO)) || Response.error()));
    return;
  }

  // Estos archivos no cambian nunca: si cambia el contenido, cambia el nombre
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      find(request).then(
        (saved) =>
          saved ||
          fetch(request).then((response) => {
            // Un archivo que ya no existe devuelve la página principal: no hay que guardarla en su lugar
            if (response.ok && !isPage(response)) event.waitUntil(save(request, response.clone()));
            return response;
          })
      )
    );
  }
});

/** Al instalarse, la página ya cargó sus archivos: los pide para guardarlos. */
self.addEventListener('message', (event) => {
  if (!event.data || !Array.isArray(event.data.files)) return;
  const files = event.data.files.filter((f) => typeof f === 'string' && new URL(f, self.location.origin).origin === self.location.origin);
  event.waitUntil(
    Promise.all(
      [PAGE, LOGO, ...files].map(async (file) => {
        if (await find(file)) return;
        const response = await fetch(file).catch(() => null);
        if (response && response.ok && (file === PAGE || !isPage(response))) await save(file, response);
      })
    )
  );
});
