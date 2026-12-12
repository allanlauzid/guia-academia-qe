// Service Worker — cache do app para uso offline. GERADO por tools/build.py a partir de tools/sw.template.js: não edite sw.js à mão.
// Build: a32dffb86214
const SCOPE = self.registration.scope;
const PREFIX = 'guia-qa-shell-' + encodeURIComponent(SCOPE) + '-';
const CACHE = PREFIX + 'guia-qa-shell-a32dffb86214';
const FILES = ["./assets/app.css", "./assets/components.css", "./assets/fonts/atkinson-hyperlegible-next-latin-ext-wght-normal.woff2", "./assets/fonts/atkinson-hyperlegible-next-latin-wght-normal.woff2", "./assets/fonts/bricolage-grotesque-latin-ext-wght-normal.woff2", "./assets/fonts/bricolage-grotesque-latin-wght-normal.woff2", "./assets/games.css", "./assets/icon-192.png", "./assets/icon-512.png", "./assets/legacy.css", "./assets/mobile.css", "./assets/print.css", "./assets/tokens.css", "./assets/vendor/gsap.min.js", "./classico.html", "./data/aula-01.json", "./data/aula-02.json", "./data/aula-03.json", "./data/aula-04.json", "./data/catalog.json", "./data/changelog.json", "./data/content-index.json", "./data/glossary.json", "./data/guia/agile.json", "./data/guia/api.json", "./data/guia/artifacts.json", "./data/guia/automation.json", "./data/guia/bugs.json", "./data/guia/case.json", "./data/guia/fund.json", "./data/guia/index.json", "./data/guia/lifecycle.json", "./data/guia/management.json", "./data/guia/nonfunctional.json", "./data/guia/quick.json", "./data/guia/sources.json", "./data/guia/start.json", "./data/guia/static.json", "./data/guia/techniques.json", "./data/legacy-bank.json", "./data/minigames.json", "./data/release.json", "./data/review.json", "./index.html", "./legacy.html", "./manifest.webmanifest", "./src/about.mjs", "./src/adaptive.mjs", "./src/app.mjs", "./src/compat.mjs", "./src/export.mjs", "./src/finalize.mjs", "./src/games/common.mjs", "./src/games/forca-poses.mjs", "./src/games/forca.mjs", "./src/games/hub.mjs", "./src/games/juice.mjs", "./src/games/karoop.mjs", "./src/games/tepow.mjs", "./src/guide.mjs", "./src/legacy-0.js", "./src/legacy-1.js", "./src/legacy-2.js", "./src/legacy-metrics.mjs", "./src/lesson.mjs", "./src/practice.mjs", "./src/pwa.mjs", "./src/release-fixes.mjs", "./src/storage.mjs", "./src/store.mjs", "./src/study.mjs", "./src/tts.mjs", "./src/ui.mjs", "./data/build-info.json"];
// cache: 'reload' evita que o cache HTTP do navegador misture arquivos de builds diferentes
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'}))))));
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
