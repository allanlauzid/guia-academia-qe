// Guia Academia QE — Realce por região ("Modo Foco").
// Só no computador (tela larga + mouse), só no tema claro e DESLIGADO por padrão. Escurece a tela inteira com um véu
// único (vinheta com borda suave) e deixa iluminada só a região do mouse ou do teclado: cabeçalho, menu, índice e texto.
// Nada daqui roda enquanto o modo estiver desligado: sem ouvintes de eventos, sem elementos extras além do botão.
// Minigames e Supergame não usam o modo. Uma região pode ser ampliada (botão azul ou tecla F) para leitura confortável.
const KEY = 'guia-qa-focus', ZKEY = 'guia-qa-focus-zoom', RKEY = 'guia-qa-focus-ruler', LKEY = 'guia-qa-focus-lite';
const M = 28, RAD = 24, O = 80, S = 40, Z = .01, ZMIN = 110, ZMAX = 200;
const root = document.documentElement;
const ls = {get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} }};
const mq = {wide: matchMedia('(min-width:901px)'), ptr: matchMedia('(hover:hover) and (pointer:fine)'), more: matchMedia('(prefers-contrast:more)'), forced: matchMedia('(forced-colors:active)'), rm: matchMedia('(prefers-reduced-motion:reduce)'), rt: matchMedia('(prefers-reduced-transparency:reduce)')};
const q = s => document.querySelector(s);
const el = (tag, attrs = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) { if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v !== false && v != null) n.setAttribute(k, v === true ? '' : v); } n.append(...kids.filter(Boolean)); return n; };
const svg = (inner, size = 20) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size); s.setAttribute('height', size); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'ico'); s.innerHTML = inner; return s; };
const ICON_TOGGLE = '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><rect x="9" y="5" width="6" height="14" fill="currentColor" stroke="none"/>';
const ICON_EXPAND = '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>';
const ICON_COLLAPSE = '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>';
const ICON_RULER = '<path d="M4 7h16M4 17h16"/><rect x="4" y="10" width="16" height="4" rx="1" fill="currentColor" stroke="none"/>';

const pref = () => ls.get(KEY) === '1';
const zoomPct = () => { const v = +ls.get(ZKEY); return v >= ZMIN && v <= ZMAX ? v : 130; };
const rulerPref = () => ls.get(RKEY) === '1';
const deviceOK = () => mq.wide.matches && mq.ptr.matches && !mq.more.matches && !mq.forced.matches;
const isDark = () => root.dataset.theme === 'dark';
const isGame = () => /^#minigames/.test(location.hash) || root.classList.contains('gm');
const eligible = () => deviceOK() && !isDark() && !isGame();
const dlgOpen = () => !!document.querySelector('dialog[open]');

let active = false, cur = 'main', prevNonHead = 'main', exp = null, lite = ls.get(LKEY) === '1' || mq.rt.matches;
let veil, amp, tag, live, bar, ruler, toggle;
let raf = 0, dwell = 0, lastKey = 0, tagTimer = 0, scrollTimer = 0, probes = 0, mo = null;

/* ---------- Regiões ---------- */
function regions() {
  const r = {}, tb = q('.topbar'), sd = q('.side'), nb = q('#main .notebook');
  if (tb) r.head = {id: 'head', label: 'Cabeçalho', el: tb, kind: 'zoom'};
  if (sd && getComputedStyle(sd).display !== 'none') r.menu = {id: 'menu', label: 'Menu', el: sd, kind: 'zoom'};
  // topo da página (trilha de navegação + título + descrição): região própria quando existe um cabeçalho de página
  const hero = q('#main .lesson-hero');
  if (hero) r.top = {id: 'top', label: 'Título e descrição', el: hero, kind: 'panel'};
  if (nb && nb.children.length >= 2) { r.toc = {id: 'toc', label: 'Índice', el: nb.children[0], kind: 'panel'}; r.main = {id: 'main', label: 'Texto', el: nb.children[1], kind: 'panel'}; }
  else { const pg = q('#main > .page') || q('#main .page'); const panel = hero && pg?.querySelector('.tab-panel'); if (pg) r.main = {id: 'main', label: 'Conteúdo', el: panel || pg, kind: 'panel'}; }
  return r;
}
const topbarBottom = () => q('.topbar')?.getBoundingClientRect().bottom || 0;
function stuckTabsBottom() { const tw = q('#main .tabs-wrap'); if (!tw) return 0; const b = tw.getBoundingClientRect(); return b.top <= topbarBottom() + 2 ? b.bottom : 0; }
function rectOf(id) {
  const R = regions()[id]; if (!R) return null;
  const b = R.el.getBoundingClientRect(), W = innerWidth;
  if (id === 'head') return {left: -O, top: -O, right: W + O, bottom: Math.max(b.bottom, stuckTabsBottom()), lim: -O, m: 6};
  if (id === 'menu') return {left: -O, top: b.top, right: b.right, bottom: b.bottom, lim: topbarBottom()};
  if (id === 'top') { const c = q('#main .crumbs')?.getBoundingClientRect(); return {left: Math.min(b.left, c?.left ?? b.left), top: Math.min(b.top, c?.top ?? b.top), right: Math.max(b.right, c?.right ?? b.right), bottom: b.bottom, lim: Math.max(topbarBottom(), stuckTabsBottom())}; }
  return {left: b.left, top: b.top, right: b.right, bottom: b.bottom, lim: Math.max(topbarBottom(), stuckTabsBottom())};
}
const topVisible = () => { const e = regions().top?.el; if (!e) return false; const b = e.getBoundingClientRect(); return b.bottom > Math.max(topbarBottom(), stuckTabsBottom()) + 24 && b.top < innerHeight; };
const order = () => { const r = regions(); return ['menu', 'top', 'toc', 'main'].filter(k => r[k] && (k !== 'top' || topVisible())); };

/* ---------- Véu com recorte, margem, cantos e vinheta ---------- */
function holePath(b) {
  const W = innerWidth, H = innerHeight;
  const m = b.m ?? M;  // margem ao redor da região (o cabeçalho usa uma menor)
  let x = b.left - m, y = b.top - m, x2 = b.right + m, y2 = b.bottom + m;
  const tc = y < b.lim, lc = x < -O + 4, rc = x2 > W + O - 4, bc = y2 > H + O - 4;
  if (tc) y = b.lim; if (lc) x = -O + 4; if (rc) x2 = W + O - 4; if (bc) y2 = H + O - 4;
  const w = x2 - x, h = y2 - y, mx = Math.max(Z, Math.min(w, h) / 2), rr = f => f ? Z : Math.min(RAD, mx);
  const tl = rr(tc || lc), tr = rr(tc || rc), br = rr(bc || rc), bl = rr(bc || lc);
  const X = x + O, Y = y + O, TW = W + 2 * O, TH = H + 2 * O;
  veil.style.setProperty('--fx-cx', (X + w / 2) + 'px'); veil.style.setProperty('--fx-cy', (Y + h / 2) + 'px');
  veil.style.setProperty('--fx-rx', (w / 2 + W * .45) + 'px'); veil.style.setProperty('--fx-ry', (h / 2 + H * .45) + 'px');
  const hole = {l: x, t: y, r: x2, b: y2};
  return {css: `path(evenodd,"M0 0H${TW}V${TH}H0Z M${X + tl} ${Y}H${X + w - tr}A${tr} ${tr} 0 0 1 ${X + w} ${Y + tr}V${Y + h - br}A${br} ${br} 0 0 1 ${X + w - br} ${Y + h}H${X + bl}A${bl} ${bl} 0 0 1 ${X} ${Y + h - bl}V${Y + tl}A${tl} ${tl} 0 0 1 ${X + tl} ${Y}Z")`, hole};
}
function placeAmp(id, b, hole) {
  const W = innerWidth, H = innerHeight;
  let x, y;
  if (exp && exp.kind === 'panel') { x = b.right - .3 * S; y = b.top + 12; }
  else if (id === 'head') { x = W - S - 24; y = (b.bottom) + 8; }
  else {
    const fits = (hole.r - Math.max(hole.l, 0)) >= 230 && (Math.min(hole.b, H) - Math.max(hole.t, b.lim)) >= 120;
    x = Math.min(hole.r, W - 4) - .3 * S; y = fits ? Math.max(hole.t, b.lim) + 12 : Math.min(hole.b, H) - S - 12;
  }
  amp.style.left = Math.max(4, Math.min(x, W - S - 6)) + 'px'; amp.style.top = Math.max(4, y) + 'px';
}
function upd() {
  if (!active || !veil) return;
  const id = exp ? exp.id : cur;
  let b;
  if (exp && exp.kind === 'panel') { const r = exp.el.getBoundingClientRect(); b = {left: r.left, top: r.top, right: r.right, bottom: r.bottom, lim: -O}; }
  else b = rectOf(id);
  if (!b) return;
  const {css, hole} = holePath(b);
  veil.style.clipPath = css;
  placeAmp(id, b, hole);
  if (exp && exp.kind === 'panel') placeBar(b);
  const R = regions()[id];
  amp.hidden = !R;
  tag._hole = hole; tag._b = b;
}
const schedule = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; upd(); }); };
function quiet(ms = 160) { veil.classList.add('n'); clearTimeout(scrollTimer); scrollTimer = setTimeout(() => veil.classList.remove('n'), ms); }
function probe() { // medidor de fluidez: se o desfoque pesar, o véu troca para a versão leve (sem desfoque)
  if (lite || mq.rm.matches || probes >= 3) return; probes++;
  const t0 = performance.now(); let n = 0;
  const step = t => { n++; if (t - t0 < 450) requestAnimationFrame(step); else if (n < 14) { lite = true; root.classList.add('fx-lite'); ls.set(LKEY, '1'); } };
  requestAnimationFrame(step);
}

/* ---------- Região atual ---------- */
function setCur(id, opts = {}) {
  if (!regions()[id] || exp) return;
  if (id !== 'head') prevNonHead = id;
  const changed = id !== cur; cur = id;
  if (changed) probe();
  upd();
  if (opts.kbd) announce(id);
}
function announce(id) {
  const R = regions()[id]; if (!R) return;
  live.textContent = 'Região iluminada: ' + R.label + '. Tecla F amplia.';
  tag.textContent = R.label; tag.classList.add('show');
  const h = tag._hole, b = tag._b;
  if (h && b) { tag.style.left = (id === 'head' ? 120 : Math.max(h.l, 0) + 14) + 'px'; tag.style.top = (id === 'head' ? b.bottom + 14 : Math.max(h.t, b.lim) + 8) + 'px'; }
  clearTimeout(tagTimer); tagTimer = setTimeout(() => tag.classList.remove('show'), 1400);
}
function pick(x, y) {
  const r = regions(), headB = Math.max(topbarBottom(), stuckTabsBottom());
  if (y < headB) return 'head';
  if (r.top && topVisible()) { const b = rectOf('top'); if (x >= b.left - 12 && x <= b.right + 12 && y >= b.top - 12 && y <= b.bottom + 12) return 'top'; }
  for (const k of ['menu', 'toc', 'main']) { const e = r[k]?.el; if (!e) continue; const b = e.getBoundingClientRect(); if (x >= b.left - 12 && x <= b.right + 12) return k; }
  return null;
}
function onMove(e) {
  if (exp) { moveRuler(e); return; }
  if (performance.now() - lastKey < 600 || (e.movementX === 0 && e.movementY === 0)) return;
  const x = e.clientX, y = e.clientY;
  if (raf) return;
  raf = requestAnimationFrame(() => {
    raf = 0; const k = pick(x, y);
    if (!k || k === cur) { clearTimeout(dwell); dwell = 0; return; }
    clearTimeout(dwell); dwell = setTimeout(() => setCur(k), 120);
  });
}
function regionOfTarget(t) {
  if (!(t instanceof Element)) return null;
  if (t.closest('.topbar')) return 'head';
  if (t.closest('.side')) return 'menu';
  const r = regions();
  if (r.top && (r.top.el.contains(t) || t.closest('#main .crumbs'))) return 'top';
  if (r.toc && r.toc.el.contains(t)) return 'toc';
  if (r.main && r.main.el.contains(t)) return 'main';
  return null;
}
const onFocusIn = e => { if (exp) return; const k = regionOfTarget(e.target); if (k && k !== cur) setCur(k); };

/* ---------- Teclado ---------- */
const typing = t => t instanceof Element && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
const inWidget = t => t instanceof Element && !!t.closest('[role=tablist],[role=radiogroup],[role=slider],[role=listbox],[role=menu],[role=tree],[role=grid],dialog,.fx-open');
function nav(k) {
  const o = order();
  if (cur === 'head') { if (k === 'ArrowDown') setCur(o.includes(prevNonHead) ? prevNonHead : o.at(-1) || 'main', {kbd: true}); return; }
  if (k === 'ArrowUp') { setCur(cur !== 'top' && cur !== 'menu' && order().includes('top') ? 'top' : 'head', {kbd: true}); return; }
  if (k === 'ArrowLeft' || k === 'ArrowRight') { const i = o.indexOf(cur), n = Math.max(0, Math.min(o.length - 1, i + (k === 'ArrowRight' ? 1 : -1))); setCur(o[n], {kbd: true}); }
}
function focusInto(id) {
  const R = regions()[id]; if (!R) return;
  const f = R.el.querySelector('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])');
  if (f) f.focus(); else { R.el.tabIndex = -1; R.el.focus(); }
}
function onKey(e) {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || dlgOpen()) return;
  const t = e.target, k = e.key;
  if (exp) {
    if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); collapse(); return; }
    if ((k === 'f' || k === 'F') && !typing(t)) { e.preventDefault(); collapse(); return; }
    if (k === 'Tab') trap(e);
    return;
  }
  if (typing(t)) return;
  lastKey = performance.now();
  if (k === 'f' || k === 'F') { e.preventDefault(); expand(cur); return; }
  if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown') { if (inWidget(t) || e.shiftKey) return; e.preventDefault(); nav(k); return; }
  if (k === 'Enter' && (t === document.body || t.id === 'main')) { e.preventDefault(); focusInto(cur); }
}
function trap(e) {
  const box = [exp.el, bar].filter(Boolean), f = box.flatMap(b => [...b.querySelectorAll('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])')]).concat(exp.el);
  const list = [...new Set(f)].filter(n => n.offsetParent !== null || n === exp.el);
  if (!list.length) return;
  const i = list.indexOf(document.activeElement);
  if (e.shiftKey && i <= 0) { e.preventDefault(); list.at(-1).focus(); }
  else if (!e.shiftKey && i === list.length - 1) { e.preventDefault(); list[0].focus(); }
}

/* ---------- Ampliar ---------- */
function expand(id) {
  const R = regions()[id]; if (!R || exp) return;
  const f = zoomPct() / 100;
  exp = {id, kind: R.kind, el: R.el, opener: document.activeElement};
  clearTimeout(dwell);
  if (R.kind === 'zoom') {
    root.style.setProperty('--fxz', String(f)); root.classList.add('fx-zoom-' + id);
  } else {
    const b = R.el.getBoundingClientRect(), off = Math.max(0, Math.max(topbarBottom(), stuckTabsBottom()) - b.top);
    const ph = el('div', {class: 'fx-ph', 'aria-hidden': 'true'}); ph.style.height = b.height + 'px'; R.el.before(ph);
    exp.ph = ph; exp.off = off;
    exp.prevTZ = {val: root.style.getPropertyValue('--tz'), data: root.dataset.tz};
    const sw = innerWidth - root.clientWidth; root.style.setProperty('--fx-sw', sw + 'px'); root.classList.add('fx-lock');
    R.el.classList.add('fx-open'); R.el.dataset.fxKind = id; R.el.setAttribute('role', 'dialog'); R.el.setAttribute('aria-label', 'Região ampliada: ' + R.label); R.el.tabIndex = -1;
    applyZoom();
    R.el.scrollTop = off * f;
    buildBar();
    R.el.focus({preventScroll: true});
  }
  amp.replaceChildren(svg(ICON_COLLAPSE)); amp.setAttribute('aria-label', 'Reduzir'); amp.title = 'Reduzir (F ou Esc)';
  live.textContent = 'Região ampliada: ' + R.label + '. Use as setas para rolar. Esc fecha.';
  requestAnimationFrame(upd); setTimeout(upd, 60);
}
function applyZoom() {
  if (!exp || exp.kind !== 'panel') return;
  const f = zoomPct() / 100, userTZ = Number(exp.prevTZ.val) || 1;
  root.style.setProperty('--fxz', String(f));
  if (exp.id === 'main') { root.dataset.tz = 'fx'; root.style.setProperty('--tz', String(userTZ * f)); }
  if (bar) bar.querySelector('[data-fx-out]').textContent = zoomPct() + '%';
  if (ruler) ruler.style.setProperty('--fx-rh', Math.round(98 * f) + 'px');
}
function setZoom(v) { v = Math.max(ZMIN, Math.min(ZMAX, v)); ls.set(ZKEY, String(v)); const keep = exp.el.scrollTop / (exp.el.scrollHeight || 1); applyZoom(); exp.el.scrollTop = keep * exp.el.scrollHeight; for (const b of bar.querySelectorAll('[data-fx-step]')) b.disabled = +b.dataset.fxStep < 0 ? v <= ZMIN : v >= ZMAX; requestAnimationFrame(upd); }
function collapse() {
  if (!exp) return;
  const e = exp; exp = null;
  if (e.kind === 'zoom') { root.classList.remove('fx-zoom-' + e.id); }
  else {
    e.el.classList.remove('fx-open'); e.el.removeAttribute('data-fx-kind'); e.el.removeAttribute('role'); e.el.removeAttribute('aria-label'); e.el.removeAttribute('tabindex');
    e.el.style.removeProperty('zoom'); e.ph?.remove();
    if (e.prevTZ.val) root.style.setProperty('--tz', e.prevTZ.val); else root.style.removeProperty('--tz');
    if (e.prevTZ.data) root.dataset.tz = e.prevTZ.data; else delete root.dataset.tz;
    root.classList.remove('fx-lock'); root.style.removeProperty('--fx-sw');
    bar?.remove(); bar = null; ruler?.remove(); ruler = null;
    scrollTo({top: scrollY});
  }
  root.style.removeProperty('--fxz');
  amp.replaceChildren(svg(ICON_EXPAND)); amp.setAttribute('aria-label', 'Ampliar esta região'); amp.title = 'Ampliar esta região (tecla F)';
  live.textContent = 'Região reduzida.';
  (amp.isConnected ? amp : e.opener)?.focus?.({preventScroll: true});
  requestAnimationFrame(upd); setTimeout(upd, 60);
}
function buildBar() {
  const step = d => el('button', {type: 'button', class: 'fx-a' + (d > 0 ? ' big' : ''), 'data-fx-step': String(d), 'aria-label': d > 0 ? 'Aumentar o texto ampliado' : 'Diminuir o texto ampliado', title: d > 0 ? 'Aumentar o texto' : 'Diminuir o texto', onclick: () => setZoom(zoomPct() + d * 10)}, 'A');
  const rb = el('button', {type: 'button', class: 'fx-rb', 'aria-pressed': String(rulerPref()), title: 'Faixa de leitura: realça algumas linhas e escurece o resto', onclick: () => { const on = !rulerPref(); ls.set(RKEY, on ? '1' : '0'); rb.setAttribute('aria-pressed', String(on)); ruler.hidden = !on; }}, svg(ICON_RULER, 18), el('span', {}, 'Faixa'));
  bar = el('div', {id: 'fx-bar', role: 'group', 'aria-label': 'Leitura ampliada'}, step(-1), el('span', {class: 'fx-val', 'data-fx-out': '', 'aria-live': 'polite'}, zoomPct() + '%'), step(1), el('span', {class: 'fx-sep', 'aria-hidden': 'true'}), rb, el('span', {class: 'fx-hint'}, 'Esc fecha'));
  document.body.append(bar);
  ruler = el('div', {id: 'fx-ruler', 'aria-hidden': 'true', hidden: !rulerPref()}, el('i'));
  document.body.append(ruler);
  applyZoom(); setZoom(zoomPct());
  const r = exp.el.getBoundingClientRect();
  ruler.style.setProperty('--fx-ry', Math.round(r.height * .3) + 'px');
}
function placeBar(b) {
  if (!bar) return;
  bar.style.left = Math.max(8, b.left) + 'px'; bar.style.top = Math.max(6, b.top - 48) + 'px';
  Object.assign(ruler.style, {left: b.left + 'px', top: b.top + 'px', width: (b.right - b.left) + 'px', height: (b.bottom - b.top) + 'px'});
}
function moveRuler(e) {
  if (!ruler || ruler.hidden) return;
  const r = exp.el.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
  const h = parseFloat(getComputedStyle(ruler).getPropertyValue('--fx-rh')) || 98;
  ruler.style.setProperty('--fx-ry', Math.round(Math.max(0, Math.min(r.height - h, e.clientY - r.top - h / 2))) + 'px');
}

/* ---------- Ligar e desligar ---------- */
const listeners = [['mousemove', onMove, {passive: true}], ['keydown', onKey, true], ['focusin', onFocusIn], ['resize', () => { quiet(); schedule(); }], ['scroll', () => { quiet(); schedule(); }, {passive: true}]];
function enable() {
  if (active) return; active = true;
  root.classList.add('fx-on'); if (lite) root.classList.add('fx-lite');
  veil = el('div', {id: 'fx-veil', 'aria-hidden': 'true'});
  amp = el('button', {id: 'fx-amp', type: 'button', 'aria-label': 'Ampliar esta região', title: 'Ampliar esta região (tecla F)', onclick: () => exp ? collapse() : expand(cur)}, svg(ICON_EXPAND));
  tag = el('div', {id: 'fx-tag', 'aria-hidden': 'true'});
  document.body.append(veil, amp, tag);
  for (const [t, f, o] of listeners) addEventListener(t, f, o);
  document.addEventListener('focusin', onFocusIn);
  mo = new MutationObserver(() => { if (!active) return; if (!eligible()) { sync(); return; } if (!exp) { if (!regions()[cur]) cur = regions().main ? 'main' : 'head'; quiet(); schedule(); } });
  const m = q('#main'); if (m) mo.observe(m, {childList: true});
  cur = regions().main ? 'main' : 'head';
  veil.classList.add('n'); upd(); requestAnimationFrame(() => { veil.classList.add('on'); upd(); setTimeout(() => veil.classList.remove('n'), 60); });
}
function disable() {
  if (!active) return;
  collapse(); active = false; clearTimeout(dwell); clearTimeout(tagTimer);
  for (const [t, f, o] of listeners) removeEventListener(t, f, o);
  document.removeEventListener('focusin', onFocusIn); mo?.disconnect(); mo = null;
  veil?.remove(); amp?.remove(); tag?.remove(); veil = amp = tag = null;
  root.classList.remove('fx-on');
}
function btnState() {
  if (!toggle) return;
  const on = pref(), dark = isDark(), ok = deviceOK();
  toggle.hidden = !ok; toggle.disabled = dark;
  toggle.setAttribute('aria-pressed', String(on && !dark));
  const base = 'Realce por região: ilumina só a parte da tela onde o mouse está e escurece o resto.';
  const txt = dark ? base + ' Disponível no tema claro.' : base + (on ? ' Ligado. Clique para desligar.' : ' Desligado. Clique para ligar.');
  toggle.title = txt; toggle.setAttribute('aria-label', 'Realce por região: ' + (dark ? 'indisponível no tema escuro' : on ? 'ligado' : 'desligado'));
}
function sync() { const should = pref() && eligible(); if (should && !active) enable(); else if (!should && active) disable(); btnState(); }

export function mountFocus() {
  if (document.getElementById('fx-toggle')) return;
  live = el('div', {id: 'fx-live', class: 'sr-only', role: 'status', 'aria-live': 'polite'});
  toggle = el('button', {id: 'fx-toggle', class: 'icon-btn', type: 'button', onclick: () => { ls.set(KEY, pref() ? '0' : '1'); sync(); }}, svg(ICON_TOGGLE));
  document.body.append(live);
  (document.getElementById('theme'))?.before(toggle);
  new MutationObserver(sync).observe(root, {attributes: true, attributeFilter: ['data-theme']});
  for (const m of Object.values(mq)) m.addEventListener?.('change', sync);
  addEventListener('hashchange', () => { sync(); if (active && !exp) { cur = regions().main ? 'main' : 'head'; quiet(); schedule(); setTimeout(upd, 120); } });
  sync();
}
