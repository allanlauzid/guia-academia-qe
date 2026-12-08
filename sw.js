// Service Worker — cache do app para uso offline. Revisão: 6298c033bdfd
const SCOPE = self.registration.scope;
const PREFIX = 'guia-qa-shell-' + encodeURIComponent(SCOPE) + '-';
const CACHE = PREFIX + 'guia-qa-shell-6298c033bdfd';
const FILES = ["./index.html", "./legacy.html", "./manifest.webmanifest", "./assets/app.css", "./assets/legacy.css", "./assets/icon-192.png", "./assets/icon-512.png", "./assets/fonts/bricolage-grotesque-latin-wght-normal.woff2", "./assets/fonts/bricolage-grotesque-latin-ext-wght-normal.woff2", "./assets/fonts/atkinson-hyperlegible-next-latin-wght-normal.woff2", "./assets/fonts/atkinson-hyperlegible-next-latin-ext-wght-normal.woff2", "./data/aula-01.json", "./data/catalog.json", "./data/content-index.json", "./data/legacy-bank.json", "./data/release.json", "./data/review.json", "./src/adaptive.mjs", "./src/app.mjs", "./src/compat.mjs", "./src/finalize.mjs", "./src/legacy-0.js", "./src/legacy-1.js", "./src/legacy-2.js", "./src/legacy-metrics.mjs", "./src/lesson.mjs", "./src/practice.mjs", "./src/pwa.mjs", "./src/release-fixes.mjs", "./src/storage.mjs", "./src/store.mjs", "./src/study.mjs", "./src/ui.mjs"];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('message', e => { if (e.data?.type === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin || !u.href.startsWith(SCOPE)) return;
  const key = u.href.split('#')[0].split('?')[0] === SCOPE ? new URL('index.html', SCOPE).href : u.href.split('?')[0];
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(key);
    if (hit) return hit;
    try { return await fetch(e.request); }
    catch {
      for (const k of await caches.keys()) if (k.startsWith('guia-qa-pack-' + encodeURIComponent(SCOPE) + '-')) { const r = await (await caches.open(k)).match(e.request); if (r) return r; }
      return new Response('Conteúdo indisponível offline', {status: 503, headers: {'Content-Type': 'text/plain; charset=utf-8'}});
    }
  })());
});
