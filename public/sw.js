/* Service worker de Matchamoros: abre la app y el diario sin señal.
 *
 * - Archivos de /_next/static, íconos y fuentes: primero caché (no cambian).
 * - Páginas: primero red; sin red se usa la última copia guardada.
 * - Nada de POST ni de otros dominios (Supabase) pasa por aquí.
 * Sube VERSION cuando cambie este archivo para limpiar cachés viejas.
 */
const VERSION = "v1";
const STATIC_CACHE = `static-${VERSION}`;
const PAGES_CACHE = `pages-${VERSION}`;
const OFFLINE_HTML = `<!doctype html><html lang="es-MX"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sin conexión · Matchamoros</title><body style="font-family:system-ui;background:#fbf6ee;color:#3b2416;padding:2rem;max-width:28rem;margin:auto"><h1 style="font-family:Georgia,serif">Sin conexión</h1><p>Esta página no está guardada en tu celular todavía. Abre <a href="/diario" style="color:#6b4226">tu diario</a>: lo que ya visitaste con señal funciona sin ella.</p></body></html>`;

const isStatic = (url) =>
  url.pathname.startsWith("/_next/static/") ||
  url.pathname.startsWith("/icons/") ||
  url.pathname.startsWith("/vendor/") ||
  /\.(woff2?|png|svg|ico|webp)$/.test(url.pathname);

const isRscRequest = (request, url) => request.headers.get("RSC") === "1" || url.searchParams.has("_rsc");

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([STATIC_CACHE, PAGES_CACHE]);
      for (const key of await caches.keys()) if (!keep.has(key)) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

async function cacheFirst(request) {
  const cache = await caches.open(STATIC_CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

const cacheable = (response) => response.ok && response.type === "basic" && !response.redirected;

async function networkFirstPage(request) {
  const cache = await caches.open(PAGES_CACHE);
  try {
    const response = await fetch(request);
    if (cacheable(response)) cache.put(request, response.clone());
    return response;
  } catch {
    const hit = (await cache.match(request)) ?? (await cache.match(request, { ignoreSearch: true }));
    return hit ?? new Response(OFFLINE_HTML, { headers: { "Content-Type": "text/html; charset=utf-8" } });
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (isStatic(url)) return event.respondWith(cacheFirst(request));
  if (request.mode === "navigate" && !isRscRequest(request, url)) return event.respondWith(networkFirstPage(request));
});

/** Guarda de antemano páginas y sus scripts para que funcionen sin haberlas abierto. */
async function warm(paths) {
  const pages = await caches.open(PAGES_CACHE);
  const statics = await caches.open(STATIC_CACHE);
  for (const path of paths) {
    try {
      const response = await fetch(path, { credentials: "same-origin" });
      if (!cacheable(response)) continue;
      const html = await response.clone().text();
      await pages.put(path, response);
      const assets = new Set(html.match(/\/_next\/static\/[^"'\s)\\]+/g) ?? []);
      for (const asset of assets) {
        if (!(await statics.match(asset))) {
          const r = await fetch(asset).catch(() => null);
          if (r && r.ok) await statics.put(asset, r);
        }
      }
    } catch {
      // Sin red: se intentará la próxima vez.
    }
  }
}

self.addEventListener("message", (event) => {
  const data = event.data ?? {};
  if (data.type === "warm" && Array.isArray(data.paths)) event.waitUntil(warm(data.paths));
  if (data.type === "clear-pages") event.waitUntil(caches.delete(PAGES_CACHE));
});
