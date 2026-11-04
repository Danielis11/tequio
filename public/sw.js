// Service worker de Tequio: abre sin internet y carga más rápido.
// Sube VERSION cuando cambies este archivo para limpiar las cachés viejas.
const VERSION = "v1";
const CACHE_APP = `tequio-app-${VERSION}`;
const CACHE_DATOS = `tequio-datos-${VERSION}`;
const CACHE_FOTOS = `tequio-fotos-${VERSION}`;
const MAX_FOTOS = 80;

const INICIO = ["/", "/manifest.webmanifest", "/iconos/icono-192.png", "/iconos/icono-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE_APP).then((c) => c.addAll(INICIO)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  const vigentes = [CACHE_APP, CACHE_DATOS, CACHE_FOTOS];
  e.waitUntil(
    caches
      .keys()
      .then((claves) => Promise.all(claves.filter((k) => k.startsWith("tequio-") && !vigentes.includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

/** Primero la red; si no hay conexión, lo último guardado. */
async function redPrimero(req, cache, respaldo) {
  try {
    const res = await fetch(req);
    if (res.ok) (await caches.open(cache)).put(req, res.clone());
    return res;
  } catch (err) {
    const guardada = (await caches.match(req)) || (respaldo && (await caches.match(respaldo)));
    if (guardada) return guardada;
    throw err;
  }
}

/** Primero lo guardado (archivos que nunca cambian, como los de /_next/static). */
async function cachePrimero(req, cache) {
  const guardada = await caches.match(req);
  if (guardada) return guardada;
  const res = await fetch(req);
  if (res.ok) (await caches.open(cache)).put(req, res.clone());
  return res;
}

/** Muestra lo guardado al instante y lo actualiza por detrás. */
async function guardadoYActualiza(req, cache) {
  const c = await caches.open(cache);
  const guardada = await c.match(req);
  const red = fetch(req)
    .then(async (res) => {
      // Solo respuestas completas: las <img> usan crossOrigin para no llegar "opaque",
      // que ocupan varios MB cada una en la cuota del navegador.
      if (res.ok) {
        await c.put(req, res.clone());
        const claves = await c.keys();
        if (claves.length > MAX_FOTOS) await c.delete(claves[0]);
      }
      return res;
    })
    .catch(() => guardada);
  return guardada || red;
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Páginas: red primero, sin conexión abre la portada guardada.
  if (req.mode === "navigate") {
    e.respondWith(redPrimero(req, CACHE_APP, "/"));
    return;
  }

  if (url.origin === self.location.origin) {
    if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/iconos/")) {
      e.respondWith(cachePrimero(req, CACHE_APP));
    }
    return;
  }

  // Muro (trabajos y trabajadores): se guarda lo último para verlo sin internet.
  // Lo privado (ofertas, contactos, sesión) nunca se guarda.
  if (url.pathname.startsWith("/rest/v1/trabajos_con_ofertas") || url.pathname.startsWith("/rest/v1/trabajadores")) {
    e.respondWith(redPrimero(req, CACHE_DATOS));
    return;
  }

  // Fotos de Supabase Storage y de Unsplash.
  if (url.pathname.startsWith("/storage/v1/object/public/") || url.hostname === "images.unsplash.com") {
    e.respondWith(guardadoYActualiza(req, CACHE_FOTOS));
  }
});
