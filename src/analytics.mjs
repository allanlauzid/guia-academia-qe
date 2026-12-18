// Medição anônima de acessos. Carregado depois da primeira tela, fora do caminho crítico: não muda nada do que a pessoa vê.
// - Não grava IP nem impressão digital do navegador; o visitante é um número sorteado e guardado no localStorage.
// - Respeita "Não rastrear" (DNT) e o Global Privacy Control.
// - Quem abriu o #admin (o dono) é ignorado, para não inflar os números.
// - Se o envio falhar ou a pessoa estiver offline, os eventos esperam numa fila local e saem depois. Erros nunca aparecem na tela.
import {S, bus, lessonStats, isDone} from './store.mjs';
import {SUPABASE_URL, SUPABASE_KEY} from './analytics-config.mjs';

const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
const K = {vid: 'guia-qa-vid', sess: 'guia-qa-sess', visits: 'guia-qa-visits', last: 'guia-qa-lastvisit', who: 'guia-qa-who', adm: 'guia-qa-adm', queue: 'guia-qa-aq', prog: 'guia-qa-prog-last', dev: 'guia-qa-analytics-dev'};
const ls = {get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} }, del: k => { try { localStorage.removeItem(k); } catch {} }};
const rid = () => (crypto.randomUUID ? crypto.randomUUID().replace(/-/g, '') : Math.random().toString(36).slice(2) + Date.now().toString(36)).slice(0, 20);
const route = () => (decodeURIComponent(location.hash.slice(1)) || 'home').slice(0, 160);
const isAdminRoute = r => /^admin(\/|$)/.test(r);

let conf = null, ready = false, started = false, adm = ls.get(K.adm) === '1';
let vid, sid, who, sessionIsNew = false, queue = [], sent = 0;
const SESSION_MS = 30 * 60 * 1000, MAX_PER_SESSION = 1500;

function config() {
  let url = SUPABASE_URL, key = SUPABASE_KEY;
  if (LOCAL) { url = key = ''; try { const o = JSON.parse(ls.get(K.dev) || 'null'); if (o?.url && o?.key) { url = o.url; key = o.key; } } catch {} }
  return url && key ? {url: url.replace(/\/$/, ''), key} : null;
}
const optedOut = () => navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl === true;

function init() {
  if (ready) return !!conf;
  ready = true;
  conf = optedOut() ? null : config();
  if (!conf) return false;
  vid = ls.get(K.vid); if (!vid) { vid = rid(); ls.set(K.vid, vid); }
  const q = new URLSearchParams(location.search).get('u');
  if (q !== null) {
    const clean = q.replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 24);
    if (clean) ls.set(K.who, clean);
    try { history.replaceState(history.state, '', location.pathname + location.hash); } catch {}
  }
  who = ls.get(K.who) || null;
  const now = Date.now();
  let s = null; try { s = JSON.parse(ls.get(K.sess) || 'null'); } catch {}
  if (!s || !s.id || now - s.last > SESSION_MS) { s = {id: rid(), last: now}; sessionIsNew = true; }
  sid = s.id; touchSession(true);
  try { queue = JSON.parse(ls.get(K.queue) || '[]').slice(-300); } catch { queue = []; }
  ls.del(K.queue);
  return true;
}
let lastTouch = 0;
function touchSession(force) { const n = Date.now(); if (!force && n - lastTouch < 10000) return; lastTouch = n; ls.set(K.sess, JSON.stringify({id: sid, last: n})); }

/** Registra um evento. Seguro de chamar a qualquer momento: sem configuração, não faz nada. */
export function track(ev, p = {}, path = null) {
  try {
    if (adm || !init()) return;
    if (sent >= MAX_PER_SESSION) return;
    sent++;
    const e = {vid, sid, ev, path: (path ?? route()).slice(0, 160), p};
    if (who) e.who = who;
    queue.push(e);
    touchSession();
    if (queue.length >= 25) flush();
  } catch {}
}

let flushing = false;
function flush() {
  if (!conf || !queue.length || flushing || !navigator.onLine) return;
  flushing = true;
  const batch = queue.splice(0, 60);
  fetch(conf.url + '/rest/v1/analytics_events', {
    method: 'POST', keepalive: true,
    headers: {apikey: conf.key, Authorization: 'Bearer ' + conf.key, 'Content-Type': 'application/json', Prefer: 'return=minimal'},
    body: JSON.stringify(batch)
  }).then(r => { if (!r.ok && r.status >= 500) queue.unshift(...batch); })
    .catch(() => queue.unshift(...batch))
    .finally(() => { flushing = false; queue = queue.slice(-300); if (queue.length > 0 && navigator.onLine && !document.hidden) setTimeout(flush, 2000); });
}
function persist() { if (queue.length) ls.set(K.queue, JSON.stringify(queue.slice(-300))); }

/* ---------- Contexto da sessão ---------- */
function osName(ua) {
  if (/Android/.test(ua)) return 'Android';
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'iOS';
  if (/Windows/.test(ua)) return 'Windows'; if (/CrOS/.test(ua)) return 'ChromeOS'; if (/Mac OS X/.test(ua)) return 'macOS'; if (/Linux/.test(ua)) return 'Linux';
  return 'outro';
}
function browserName(ua) {
  if (/Edg\//.test(ua)) return 'Edge'; if (/OPR\/|Opera/.test(ua)) return 'Opera'; if (/SamsungBrowser/.test(ua)) return 'Samsung';
  if (/Firefox|FxiOS/.test(ua)) return 'Firefox'; if (/Chrome|CriOS/.test(ua)) return 'Chrome'; if (/Safari/.test(ua)) return 'Safari';
  return 'outro';
}
function sessionInfo() {
  const ua = navigator.userAgent || '', w = innerWidth, touch = matchMedia('(pointer:coarse)').matches;
  const visits = Number(ls.get(K.visits) || 0) + 1; ls.set(K.visits, String(visits));
  const prev = Number(ls.get(K.last) || 0); ls.set(K.last, String(Date.now()));
  let ref = 'direto'; try { if (document.referrer) { const u = new URL(document.referrer); if (u.host !== location.host) ref = u.host.replace(/^www\./, '').replace(/^(l|m)\.(facebook|instagram)\.com$/, '$2.com'); } } catch {}
  const q = new URLSearchParams(location.search), utm = q.get('utm_source');
  const nav = performance.getEntriesByType?.('navigation')?.[0]?.type || 'navigate';
  const c = navigator.connection;
  return {
    n: visits, gap: prev ? Math.floor((Date.now() - prev) / 864e5) : null, ref, utm: utm ? utm.slice(0, 30) : null,
    kind: touch ? (Math.min(w, innerHeight) < 600 ? 'mobile' : 'tablet') : 'desktop', os: osName(ua), br: browserName(ua),
    vp: `${w}x${innerHeight}`, dpr: Math.round((devicePixelRatio || 1) * 10) / 10, lang: (navigator.language || '?').slice(0, 8), langs: (navigator.languages || []).slice(0, 3).join(','),
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone || '?', theme: document.documentElement.dataset.theme || 'light',
    os_dark: matchMedia('(prefers-color-scheme:dark)').matches ? '1' : '0', rm: matchMedia('(prefers-reduced-motion:reduce)').matches ? '1' : '0',
    net: c?.effectiveType || null, sd: c?.saveData ? '1' : '0', cores: navigator.hardwareConcurrency || null, mem: navigator.deviceMemory || null,
    touch: navigator.maxTouchPoints || 0, pwa: (matchMedia('(display-mode:standalone)').matches || navigator.standalone) ? '1' : '0',
    v: S.build?.app_version || null, cv: S.build?.content_version || null, nav, ua: ua.slice(0, 140)
  };
}

/* ---------- Página atual: tempo ativo, rolagem, cliques ---------- */
let cur = null, lastInput = Date.now(), lastTick = Date.now(), lastHb = 0, pendingPV = null, maxSel = 0;
const IDLE_MS = 30000;
function newPage(path, from) {
  cur = {pg: rid().slice(0, 8), path, from, act: 0, hid: 0, idle: 0, sc: 0, clk: 0, hbAct: -1, left: false};
  maxSel = 0; onScroll();
}
function tick() {
  const n = Date.now(), dt = Math.min(n - lastTick, 5000); lastTick = n;
  if (!cur) return;
  if (document.hidden) cur.hid += dt; else if (n - lastInput < IDLE_MS) cur.act += dt; else cur.idle += dt;
}
function onScroll() {
  if (!cur) return;
  const h = document.documentElement.scrollHeight || 1;
  cur.sc = Math.max(cur.sc, Math.min(100, Math.round(100 * (scrollY + innerHeight) / h)));
}
const pageProps = () => ({pg: cur.pg, act: Math.round(cur.act / 1000) * 1000, hid: Math.round(cur.hid / 1000) * 1000, idle: Math.round(cur.idle / 1000) * 1000, sc: cur.sc, clk: cur.clk});
function heartbeat(force) {
  if (!cur || cur.left) return;
  tick();
  if (!force && (document.hidden || cur.act === cur.hbAct)) return;
  cur.hbAct = cur.act; track('hb', pageProps(), cur.path);
}
function leave(exit) {
  if (!cur) return;
  tick(); track('leave', {...pageProps(), x: exit ? 1 : 0}, cur.path);
  if (exit) cur.left = true; else cur = null;
}
const cleanTitle = () => (document.title || '').replace(/\s*·\s*Guia Academia QE$/, '').slice(0, 80);
function emitPV(r, first) {
  if (!cur || cur.path !== r) return;
  track('pv', {pg: cur.pg, t: cleanTitle(), a: document.documentElement.dataset.area || '', f: cur.from || null, k: first ? 'in' : 'nav'}, r);
  if (document.querySelector('main h1')?.textContent === 'Página não encontrada') track('nf', {}, r);
}
function onRoute(first) {
  const r = route();
  if (pendingPV) { clearTimeout(pendingPV.t); const old = pendingPV.r; pendingPV = null; emitPV(old, false); }
  if (isAdminRoute(r)) { if (cur) leave(false); return; }
  // pular para uma seção da mesma aula não é outra página
  if (cur && /^academy\/[^/]+\/s\d+$/.test(r) && cur.path.split('/')[1] === r.split('/')[1]) { track('sec', {s: r.split('/')[2]}, cur.path); return; }
  const from = cur?.path || null;
  if (cur) leave(false);
  newPage(r, from);
  // o título da página só fica pronto depois da transição de tela
  pendingPV = {r, t: setTimeout(() => { pendingPV = null; emitPV(r, first); }, 450)};
}

/* ---------- Interações ---------- */
const INTERACTIVE = 'a,button,input,select,textarea,summary,label,[role=button],[role=tab],[role=option],[role=link],[tabindex],[onclick],dialog,video,audio,canvas';
function describe(el) {
  const hit = el.closest('a,button,[role=button],[role=tab],[role=option],input,select,summary,label,[data-route]'), t = hit || el;
  let s = t.tagName.toLowerCase();
  if (t.id) s += '#' + t.id.slice(0, 20); else if (t.classList?.[0]) s += '.' + t.classList[0].slice(0, 20);
  // só botões e links dão o próprio texto; texto solto da página (anotações da pessoa, por exemplo) nunca sai do navegador
  if (hit && !/^(input|select|textarea)$/i.test(t.tagName)) {
    const label = (t.getAttribute('aria-label') || t.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 28);
    if (label) s += ':' + label;
  }
  return s.slice(0, 64);
}
let clicks = [], rageUntil = 0, mutations = 0, clickCount = 0;
function onClick(e) {
  if (adm || !cur || !(e.target instanceof Element)) return;
  cur.clk++; lastInput = Date.now();
  const el = e.target, t = describe(el);
  const doc = Math.max(document.documentElement.scrollHeight, 1), kb = e.detail === 0 && !e.clientX && !e.clientY;
  if (clickCount++ < 300) track('click', kb ? {t, kb: 1} : {x: Math.max(0, Math.min(100, Math.round(100 * e.clientX / innerWidth))), y: Math.max(0, Math.min(100, Math.round(100 * (e.clientY + scrollY) / doc))), t});
  const a = el.closest('a[href]');
  if (a) {
    let u; try { u = new URL(a.href, location.href); } catch {}
    if (u && u.origin !== location.origin && /^https?:$/.test(u.protocol)) track('out', {h: u.host.replace(/^www\./, ''), u: u.pathname.slice(0, 50)});
    if (u && (a.hasAttribute('download') || /\.(pdf|zip|docx?|xlsx?|pptx?|csv|json|md)$/i.test(u.pathname))) track('dl', {f: decodeURIComponent(u.pathname.split('/').pop() || '').slice(0, 60)});
  }
  const now = Date.now();
  clicks = clicks.filter(c => now - c.t < 700); clicks.push({t: now, x: e.clientX, y: e.clientY});
  const last3 = clicks.slice(-3);
  if (last3.length === 3 && now > rageUntil && last3.every(c => Math.hypot(c.x - e.clientX, c.y - e.clientY) < 30)) { rageUntil = now + 1500; track('rage', {t}); }
  if (!el.closest(INTERACTIVE) && !el.closest('[data-route]') && getComputedStyle(el).cursor === 'pointer') {
    const m0 = mutations, h0 = location.hash;
    setTimeout(() => { if (mutations === m0 && location.hash === h0 && !String(getSelection()).length) track('dead', {t}); }, 450);
  }
}
let selT = 0, selCount = 0;
function onSelection() {
  clearTimeout(selT);
  selT = setTimeout(() => { const n = String(getSelection() || '').length; if (n >= 3 && selCount++ < 15) track('sel', {len: Math.min(n, 5000)}); }, 1000);
}
function onCopy() {
  const s = getSelection(), n = String(s || '').length;
  const node = s?.anchorNode?.nodeType === 1 ? s.anchorNode : s?.anchorNode?.parentElement;
  track('copy', {len: Math.min(n, 5000), code: node?.closest?.('pre,code') ? 1 : 0});
}
let searchT = 0;
function onInput(e) {
  const el = e.target;
  if (!(el instanceof HTMLInputElement) || !el.closest('dialog.palette')) return;
  clearTimeout(searchT);
  searchT = setTimeout(() => { const q = el.value.trim().slice(0, 60); if (q.length > 1) track('search', {q, n: document.querySelectorAll('dialog.palette .pal-list li[role=option]').length}); }, 900);
}
function onPick(li) {
  const input = document.querySelector('dialog.palette input'), items = [...li.parentElement.children];
  track('spick', {q: (input?.value || '').trim().slice(0, 60), i: items.indexOf(li), t: (li.querySelector('strong')?.textContent || '').slice(0, 60)});
}

/* ---------- Qualidade ---------- */
const seenErr = new Set();
function err(k, m, extra) {
  m = String(m || '').slice(0, 160); const key = k + m;
  if (seenErr.has(key) || seenErr.size >= 10) return; seenErr.add(key); track('err', {k, m, ...extra});
}
function vitals() {
  const v = {}; let sentV = false;
  try {
    const nav = performance.getEntriesByType('navigation')[0]; if (nav) v.ttfb = Math.round(nav.responseStart);
    const po = (type, cb, opts) => { try { new PerformanceObserver(l => l.getEntries().forEach(cb)).observe({type, buffered: true, ...opts}); } catch {} };
    po('paint', e => { if (e.name === 'first-contentful-paint') v.fcp = Math.round(e.startTime); });
    po('largest-contentful-paint', e => { v.lcp = Math.round(e.startTime); });
    let cls = 0; po('layout-shift', e => { if (!e.hadRecentInput) { cls += e.value; v.cls = Math.round(cls * 1000) / 1000; } });
    po('event', e => { if (e.interactionId) v.inp = Math.max(v.inp || 0, Math.round(e.duration)); }, {durationThreshold: 40});
  } catch {}
  const send = () => { if (sentV || !Object.keys(v).length) return; sentV = true; track('vitals', v, 'home'); };
  setTimeout(send, 20000);
  return send;
}

/* ---------- Início ---------- */
function progressSnapshot() {
  try {
    if (!S.state) return;
    const L = {}; for (const l of S.lessons) { const s = lessonStats(l); L[l.lesson_id] = [s.studied, s.sections, s.concepts, s.conceptTotal, s.answered, s.correct, s.questionTotal]; }
    const G = [S.catalog.filter(c => isDone(c.id)).length, S.catalog.length];
    const body = JSON.stringify({L, G});
    if (body === ls.get(K.prog)) return;
    ls.set(K.prog, body); track('progress', {L, G}, 'home');
  } catch {}
}

export function start() {
  if (started) return; started = true;
  if (!init()) return;
  addEventListener('guia-adm', () => { adm = ls.get(K.adm) === '1'; if (adm) queue = []; });
  if (adm) return;

  if (sessionIsNew) track('session', sessionInfo(), 'home');
  onRoute(true);

  const passive = {passive: true, capture: true};
  for (const t of ['pointerdown', 'keydown', 'touchstart', 'wheel']) addEventListener(t, () => { lastInput = Date.now(); }, passive);
  let mv = 0; addEventListener('mousemove', () => { const n = Date.now(); if (n - mv > 2000) { mv = n; lastInput = n; } }, passive);
  let raf = 0; addEventListener('scroll', () => { lastInput = Date.now(); if (!raf) raf = requestAnimationFrame(() => { raf = 0; onScroll(); }); }, {passive: true});
  addEventListener('hashchange', () => onRoute(false));
  addEventListener('pageshow', e => { if (e.persisted) { cur = null; lastTick = Date.now(); onRoute(false); } });
  document.addEventListener('click', onClick, {capture: true, passive: true});
  document.addEventListener('click', e => { const li = e.target.closest?.('dialog.palette li[role=option]'); if (li) onPick(li); }, {capture: true, passive: true});
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest?.('dialog.palette')) { const li = document.querySelector('dialog.palette li.sel'); if (li) onPick(li); } }, {capture: true, passive: true});
  document.addEventListener('input', onInput, {capture: true, passive: true});
  document.addEventListener('selectionchange', onSelection, {passive: true});
  document.addEventListener('copy', onCopy, {passive: true});
  addEventListener('beforeprint', () => track('print', {}));
  addEventListener('error', e => { if (e.target && e.target !== window && (e.target.src || e.target.href)) err('res', 'res:' + String(e.target.src || e.target.href).split('/').slice(-2).join('/')); else err('js', e.message, {s: String(e.filename || '').split('/').pop(), l: e.lineno}); }, true);
  addEventListener('unhandledrejection', e => err('promise', e.reason?.message || e.reason));
  addEventListener('online', () => { track('net', {on: 1}); flush(); }); addEventListener('offline', () => track('net', {on: 0}));
  addEventListener('appinstalled', () => track('pwa', {k: 'installed'}));
  addEventListener('beforeinstallprompt', () => track('pwa', {k: 'prompt'}), {once: true});
  let ori = matchMedia('(orientation:portrait)').matches ? 'p' : 'l', rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { const o = matchMedia('(orientation:portrait)').matches ? 'p' : 'l'; if (o !== ori) { ori = o; track('view', {vw: innerWidth, vh: innerHeight, o}); } }, 500); });
  new MutationObserver(() => { mutations++; }).observe(document.body, {childList: true, subtree: true, characterData: true});
  new MutationObserver(m => { for (const r of m) track('pref', {k: r.attributeName === 'data-theme' ? 'theme' : 'tz', v: document.documentElement.getAttribute(r.attributeName)}); })
    .observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme', 'data-tz']});

  const sendVitals = vitals();
  let pt = 0; bus.addEventListener('change', () => { clearTimeout(pt); pt = setTimeout(progressSnapshot, 4000); });
  setTimeout(progressSnapshot, 3000);

  setInterval(tick, 1000);
  setInterval(() => { heartbeat(false); }, 45000);
  setInterval(() => { if (!document.hidden) flush(); }, 8000);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { heartbeat(true); sendVitals(); persistAndFlush(); } else { lastTick = Date.now(); touchSession(true); }
  });
  addEventListener('pagehide', () => { leave(true); sendVitals(); persistAndFlush(); });
  setTimeout(flush, 1500);
}
function persistAndFlush() { flush(); setTimeout(persist, 0); }
