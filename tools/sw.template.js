// Service Worker — cache do app para uso offline. GERADO por tools/build.py a partir de tools/sw.template.js: não edite sw.js à mão.
// Build: __BUILD__
const SCOPE = self.registration.scope;
const PREFIX = 'guia-qa-shell-' + encodeURIComponent(SCOPE) + '-';
const CACHE = PREFIX + 'guia-qa-shell-__BUILD__';
const FILES = __FILES__;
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
