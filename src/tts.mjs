// Leitura em voz alta. Um botão flutuante que, arrastado sobre o texto, marca o trecho com marca-texto;
// um toque lê o trecho marcado (ou a seleção feita do jeito normal, ou a página inteira) com a voz do aparelho.
// Só carrega quando a pessoa liga o recurso no botão da barra (ver mountTTSToggle em app.mjs).
import {h, icon, toast, reduced} from './ui.mjs';

const RATE_KEY = 'guia-qa-tts-rate';
const RATES = [0.75, 1, 1.25, 1.5];
const ROOTS = ['.reader', '#guide-body', '.tab-panel', '.page'];
const SKIP = 'button, nav, svg, script, style, input, select, textarea, label, kbd, .tabs-wrap, .toc, .mtoc, .toc-col, .toc-mobile, .page-actions, .hero-progress, .crumbs, .origin, .badge, .sr-only, .nb-foot, p.meta, .tts-ui, [aria-hidden="true"], [hidden]';
const BLOCKS = new Set(['P', 'LI', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'DT', 'DD', 'DIV', 'SECTION', 'ARTICLE', 'HEADER', 'FOOTER', 'ASIDE', 'BLOCKQUOTE', 'FIGCAPTION', 'SUMMARY', 'UL', 'OL', 'DL', 'TR', 'TD', 'TH', 'CAPTION']);
const IDLE_MS = 10000, DWELL_MS = 450, DRAG_PX = 8;
const HL = typeof CSS !== 'undefined' && CSS.highlights && typeof Highlight === 'function';

let ui, fab, ruler, tip, ctl, rateBtn, live, layer;
let on = false, state = 'idle'; // idle | marked | reading | paused
let placed = null;              // posição do botão quando a pessoa o tirou do canto ({x, y}); null = no canto
let toks = [], nodeIdx = new Map(), root = null;
let mark = null;                // {a, b}: índices do primeiro e do último token marcados
let chunks = [], cur = 0, gen = 0, voice = null;
let idleTimer = 0, lastSel = null;

/* ---------- Ativar e desativar ---------- */
export function enable({first = false} = {}) {
  if (on) return; on = true;
  build();
  pickVoice(); speechSynthesis.addEventListener?.('voiceschanged', pickVoice);
  document.addEventListener('click', outside, true);
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('selectionchange', rememberSelection);
  addEventListener('hashchange', onRoute);
  addEventListener('resize', onResize);
  addEventListener('scroll', bump, {passive: true});
  place(); settle();
  if (!reduced()) { const u = ui; u.classList.add('entering'); setTimeout(() => u.classList.remove('entering'), 760); }
  if (first) toast('Arraste o botão sobre o texto para marcar; toque nele para ouvir.');
}
export function disable() {
  if (!on) return; on = false;
  stop(true); clearMark();
  speechSynthesis.removeEventListener?.('voiceschanged', pickVoice);
  document.removeEventListener('click', outside, true);
  document.removeEventListener('keydown', onKey, true);
  document.removeEventListener('selectionchange', rememberSelection);
  removeEventListener('hashchange', onRoute);
  removeEventListener('resize', onResize);
  removeEventListener('scroll', bump);
  ruler?.remove(); layer?.remove();
  const u = ui; ui = ruler = layer = null;
  if (u) {
    if (reduced()) u.remove();
    else { u.classList.remove('entering'); u.classList.add('leaving'); u.setAttribute('aria-hidden', 'true'); setTimeout(() => u.remove(), 560); }
  }
}

/* ---------- Interface ---------- */
function build() {
  fab = h('button', {class: 'tts-fab', type: 'button'}, icon('sound', 26));
  tip = h('span', {class: 'tts-tip', hidden: true});
  rateBtn = h('button', {class: 'tts-c', type: 'button', onclick: cycleRate}, '');
  ctl = h('div', {class: 'tts-ctl', hidden: true}, rateBtn, h('button', {class: 'tts-c', type: 'button', 'aria-label': 'Parar a leitura', onclick: () => stop()}, icon('x', 20)));
  live = h('p', {class: 'sr-only', role: 'status', 'aria-live': 'polite'});
  ui = h('div', {class: 'tts-ui', role: 'region', 'aria-label': 'Leitura em voz alta'}, ctl, tip, fab, live);
  ruler = h('div', {class: 'tts-ruler', hidden: true, 'aria-hidden': 'true'});
  document.body.append(ruler, ui);
  fab.addEventListener('pointerdown', onDown);
  fab.addEventListener('click', onClick);
  syncRate(); sync();
}
function sync() {
  if (!fab) return;
  const [ic, label] = {
    idle: ['sound', 'Ler a página em voz alta. Arraste o botão sobre o texto para marcar um trecho.'],
    marked: ['play', 'Ouvir o trecho marcado'],
    reading: ['pause', 'Pausar a leitura'],
    paused: ['play', 'Continuar a leitura']}[state];
  fab.replaceChildren(icon(ic, 26));
  fab.setAttribute('aria-label', label); fab.title = label.split('.')[0];
  fab.dataset.state = state;
  ctl.hidden = !(state === 'reading' || state === 'paused');
  if (state === 'marked') showTip('Toque para ouvir'); else if (state !== 'idle' || !dragging) showTip('');
}
function showTip(t) { if (!tip) return; tip.textContent = t; tip.hidden = !t; }
function say(t) { if (live) { live.textContent = ''; setTimeout(() => { if (live) live.textContent = t; }, 30); } }

/* Posição: no celular, no canto (acima do menu de baixo); no desktop, à direita do bloco central de texto,
   com a setinha apontando para ele (só vai para o canto quando não há espaço); ou onde a pessoa deixou. */
function home() {
  const narrow = matchMedia('(max-width:900px)').matches;
  const y = innerHeight - 56 - (narrow ? 88 : 24), corner = innerWidth - 56 - (narrow ? 14 : 24);
  if (narrow) return {x: corner, y};
  const r = readRoot(), b = r?.getBoundingClientRect();
  if (!b || !b.width) return {x: corner, y};
  const pad = r.matches('.page, main') ? parseFloat(getComputedStyle(r).paddingRight) || 0 : 0;
  return {x: Math.min(corner, Math.round(b.right - pad + 28)), y};
}
// A página nova é desenhada depois da troca de rota: reposiciona algumas vezes até o layout assentar.
function settle() { for (const ms of [120, 450, 900]) setTimeout(() => { if (ui && !placed) place(); }, ms); }
function place(p = placed) {
  if (!ui) return;
  const q = p || home();
  const x = Math.max(12, Math.min(innerWidth - 68, q.x)), y = Math.max(64, Math.min(innerHeight - 68, q.y));
  if (p) placed = {x, y};
  ui.style.transform = `translate(${x}px,${y}px)`;
  ui.dataset.x = x; ui.dataset.y = y;
}
function goHome() { placed = null; place(); }
function onResize() { place(); if (mark) paintMark(); }

/* ---------- Texto lido: tokens (palavras) na ordem de leitura ---------- */
function readRoot() {
  const main = document.getElementById('main');
  for (const s of ROOTS) { const el = main?.querySelector(s); if (el && el.textContent.trim()) return el; }
  return main;
}
const visible = el => el.checkVisibility ? el.checkVisibility() : el.getClientRects().length > 0;
function collect() {
  root = readRoot(); toks = []; nodeIdx = new Map();
  let block = 0;
  const push = t => { t.block = block; toks.push(t); };
  const text = n => {
    const re = /\S+/g; let m; const list = [];
    while ((m = re.exec(n.data))) { list.push(toks.length); push({sn: n, so: m.index, en: n, eo: m.index + m[0].length, text: m[0]}); }
    if (list.length) nodeIdx.set(n, list);
  };
  const walk = el => {
    for (const n of el.childNodes) {
      if (n.nodeType === 3) { text(n); continue; }
      if (n.nodeType !== 1 || n.matches(SKIP) || !visible(n)) continue;
      if (n.tagName === 'DETAILS' && !n.open) { const s = n.querySelector(':scope > summary'); if (s) { block++; walk(s); block++; } continue; }
      if (n.tagName === 'PRE') { block++; nodeIdx.set(n, [toks.length]); push({sn: n, so: 0, en: n, eo: n.childNodes.length, text: '', say: 'Bloco de código.'}); block++; continue; }
      if (n.tagName === 'TABLE') { table(n); continue; }
      const b = BLOCKS.has(n.tagName); if (b) block++; walk(n); if (b) block++;
    }
  };
  // Tabelas: linha por linha, cada célula com o nome da coluna ("Fase: Descoberta. Foco: …").
  const table = t => {
    const head = t.tHead?.rows[0] || ([...(t.rows[0]?.cells || [])].every(c => c.tagName === 'TH') ? t.rows[0] : null);
    const names = head ? [...head.cells].map(c => c.textContent.trim()) : [];
    for (const r of t.rows) {
      if (r === head || r.parentElement === t.tHead) continue;
      [...r.cells].forEach((c, j) => { block++; const k = toks.length; walk(c); if (toks[k] && j > 0 && names[j]) toks[k].pre = names[j] + ': '; block++; });
    }
  };
  walk(root);
}
function tokRange(i, j = i) {
  const r = document.createRange();
  r.setStart(toks[i].sn, toks[i].so); r.setEnd(toks[j].en, toks[j].eo);
  return r;
}
// Ranges do trecho, um por bloco (parágrafo, item, célula), para o marca-texto não pintar botões e selos entre blocos.
function rangesFor(a, b) {
  const out = []; let i = a;
  while (i <= b) {
    let j = i; while (j < b && toks[j + 1].block === toks[i].block && !toks[j + 1].say && !toks[i].say) j++;
    out.push(tokRange(i, j)); i = j + 1;
  }
  return out;
}
/* Palavra num ponto da tela */
function caretAt(x, y) {
  if (document.caretPositionFromPoint) { const p = document.caretPositionFromPoint(x, y); return p && {node: p.offsetNode, offset: p.offset}; }
  if (document.caretRangeFromPoint) { const r = document.caretRangeFromPoint(x, y); return r && {node: r.startContainer, offset: r.startOffset}; }
  return null;
}
function tokenAt(x, y) {
  const c = caretAt(x, y); if (!c?.node) return null;
  const pre = c.node.nodeType === 3 ? c.node.parentElement?.closest('pre') : c.node.closest?.('pre');
  const list = nodeIdx.get(c.node) || (pre && nodeIdx.get(pre));
  if (!list) return null;
  let best = list[0];
  for (const i of list) if (toks[i].so <= c.offset) best = i;
  const rect = tokRange(best).getBoundingClientRect();
  return y >= rect.top - 6 && y <= rect.bottom + 6 ? best : null;
}
// Procura texto na altura da agulha, varrendo a coluna a partir do ponto (assim basta alinhar na vertical).
function probe(x, y) {
  if (!root) return null;
  const R = root.getBoundingClientRect(), L = R.left + 4, Rt = R.right - 4;
  const cx = Math.max(L, Math.min(Rt, x));
  for (let k = 0; k < 40; k++) {
    const dx = Math.ceil(k / 2) * 28 * (k % 2 ? -1 : 1), px = cx + dx;
    if (px < L || px > Rt) { if (Math.ceil(k / 2) * 28 > Rt - L) break; continue; }
    const t = tokenAt(px, y); if (t != null) return t;
  }
  return null;
}
function indexOfPoint(node, offset, after) {
  // primeiro token que começa depois do ponto (after=true) ou último que termina antes dele
  const r = document.createRange();
  try { r.setStart(node, offset); } catch { return null; }
  let lo = 0, hi = toks.length - 1, ans = null;
  while (lo <= hi) {
    const m = (lo + hi) >> 1; const t = toks[m];
    const cmp = after ? r.comparePoint(t.en, t.eo) : r.comparePoint(t.sn, t.so); // -1 antes, 0 no ponto, 1 depois
    if (after) { if (cmp >= 0) { ans = m; hi = m - 1; } else lo = m + 1; }
    else { if (cmp <= 0) { ans = m; lo = m + 1; } else hi = m - 1; }
  }
  return ans;
}

/* ---------- Marca-texto ---------- */
function paint(name, ranges) {
  if (HL) { if (ranges.length) CSS.highlights.set(name, new Highlight(...ranges)); else CSS.highlights.delete(name); return; }
  // Navegadores sem a API de destaque: retângulos por cima do texto, no mesmo tom.
  layer ||= document.body.appendChild(h('div', {class: 'tts-layer', 'aria-hidden': 'true'}));
  layer.querySelectorAll('.tts-ov.' + name).forEach(e => e.remove());
  for (const r of ranges) for (const q of r.getClientRects()) {
    if (!q.width) continue;
    layer.append(h('div', {class: 'tts-ov ' + name, style: {left: q.left + scrollX + 'px', top: q.top + scrollY + 'px', width: q.width + 'px', height: q.height + 'px'}}));
  }
}
function paintMark() {
  if (!mark) return paint('tts-mark', []);
  const [a, b] = mark.a <= mark.b ? [mark.a, mark.b] : [mark.b, mark.a];
  paint('tts-mark', rangesFor(a, b));
}
function clearMark() {
  mark = null; paint('tts-mark', []); paint('tts-now', []); clearTimeout(idleTimer);
  if (state === 'marked') { state = 'idle'; sync(); }
}
// A marcação some com 10 s sem mexer, com um clique ou toque fora ou uma tecla; rolar a página só reinicia a contagem.
function bump() {
  clearTimeout(idleTimer);
  if (state === 'marked' || (state === 'idle' && placed)) idleTimer = setTimeout(() => { if (state === 'marked') { clearMark(); say('Marcação desfeita.'); } if (state === 'idle') goHome(); }, IDLE_MS);
}
function outside(e) {
  if (ui?.contains(e.target)) return;
  if (state === 'marked') { clearMark(); goHome(); }
  else if (state === 'idle' && placed) goHome();
}
function onKey(e) {
  if (e.key === 'Escape' && (state === 'reading' || state === 'paused')) { stop(); return; }
  if (['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key)) return;
  if (state === 'marked' && e.target !== fab) { clearMark(); goHome(); }
}
function onRoute() { stop(true); clearMark(); goHome(); settle(); }
function rememberSelection() {
  const s = getSelection();
  if (s && !s.isCollapsed && s.rangeCount && document.getElementById('main')?.contains(s.anchorNode)) lastSel = {range: s.getRangeAt(0).cloneRange(), gone: 0};
  else if (lastSel && !lastSel.gone) lastSel.gone = Date.now();
}
// A seleção vale se ainda existe ou se sumiu há instantes (o toque no botão pode desfazê-la no celular).
const selection = () => lastSel && (!lastSel.gone || Date.now() - lastSel.gone < 1200) ? lastSel.range : null;

/* ---------- Arrastar ---------- */
let dragging = false, press = null, anchorTry = null, raf = 0, moved = false;
function onDown(e) {
  if (e.button > 0) return;
  e.preventDefault(); // mantém a seleção de texto que a pessoa tiver feito
  fab.setPointerCapture(e.pointerId);
  const x = +ui.dataset.x, y = +ui.dataset.y;
  press = {px: e.clientX, py: e.clientY, ox: e.clientX - x, oy: e.clientY - y, t: Date.now(), wasPlaced: !!placed, cx: e.clientX, cy: e.clientY};
  moved = false;
  fab.addEventListener('pointermove', onMove); fab.addEventListener('pointerup', onUp); fab.addEventListener('pointercancel', onUp);
}
function needle() { const x = +ui.dataset.x, y = +ui.dataset.y; return {x: x - 14, y: y + 28}; }
function onMove(e) {
  if (!press) return;
  press.cx = e.clientX; press.cy = e.clientY;
  if (!dragging) {
    if (Math.hypot(e.clientX - press.px, e.clientY - press.py) < DRAG_PX) return;
    if (state === 'reading' || state === 'paused') return; // durante a leitura o botão não arrasta
    dragging = moved = true; clearMark(); collect();
    ui.classList.add('dragging'); ruler.hidden = false;
    anchorTry = null;
    if (press.wasPlaced) { const n = needle(); const t = probe(n.x, n.y); if (t != null) setAnchor(t); }
    if (!mark) showTip('Pare na primeira palavra');
    loop();
  }
  placed = {x: e.clientX - press.ox, y: e.clientY - press.oy}; place();
}
function setAnchor(t) {
  mark = {a: t, b: t}; paintMark(); navigator.vibrate?.(12);
  showTip('Arraste até o fim do trecho');
}
// Laço do arraste: régua, âncora por pausa, fim do trecho e rolagem automática perto das bordas.
function loop() {
  cancelAnimationFrame(raf);
  const step = () => {
    if (!dragging) return;
    const n = needle();
    const R = root?.getBoundingClientRect();
    if (R) { const left = Math.min(R.left, n.x - 10); ruler.style.cssText = `left:${left}px;top:${n.y - 1}px;width:${Math.max(0, n.x - left)}px`; }
    const t = probe(n.x, n.y);
    if (!mark) {
      if (t != null) {
        if (!anchorTry || anchorTry.t !== t) anchorTry = {t, at: performance.now()};
        else if (performance.now() - anchorTry.at > DWELL_MS) setAnchor(t);
      } else anchorTry = null;
    } else if (t != null && t !== mark.b) { mark.b = t; paintMark(); }
    const top = 72, bottom = innerHeight - (matchMedia('(max-width:900px)').matches ? 90 : 20), y = press.cy;
    if (y < top + 40) scrollBy(0, -Math.ceil((top + 40 - y) / 4));
    else if (y > bottom - 40) scrollBy(0, Math.ceil((y - bottom + 40) / 4));
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
}
function onUp() {
  fab.removeEventListener('pointermove', onMove); fab.removeEventListener('pointerup', onUp); fab.removeEventListener('pointercancel', onUp);
  if (dragging) {
    dragging = false; cancelAnimationFrame(raf);
    ui.classList.remove('dragging'); ruler.hidden = true;
    if (mark) {
      state = 'marked'; sync();
      const [a, b] = mark.a <= mark.b ? [mark.a, mark.b] : [mark.b, mark.a];
      say(`Trecho marcado, ${b - a + 1} palavras. Toque no botão para ouvir.`);
    } else { showTip(''); }
    bump();
  }
  press = null;
}
function onClick(e) {
  if (moved) { moved = false; e.preventDefault(); return; }
  if (state === 'reading') return pause();
  if (state === 'paused') return resume();
  if (state === 'marked' && mark) { const [a, b] = mark.a <= mark.b ? [mark.a, mark.b] : [mark.b, mark.a]; return start(a, b, 'o trecho marcado'); }
  // seleção feita do jeito normal (mouse, teclado ou dedo)
  collect();
  const r = selection(); lastSel = null;
  if (r) {
    if (r.toString().trim()) {
      const a = indexOfPoint(r.startContainer, r.startOffset, true), b = indexOfPoint(r.endContainer, r.endOffset, false);
      if (a != null && b != null && a <= b) { mark = {a, b}; paintMark(); getSelection()?.removeAllRanges(); return start(a, b, 'a seleção'); }
    }
  }
  if (!toks.length) return toast('Não há texto para ler nesta tela.', 'err');
  const a = firstVisible();
  start(a, toks.length - 1, a ? 'a página a partir daqui' : 'a página', false);
}

/* ---------- Leitura ---------- */
function pickVoice() {
  const vs = speechSynthesis.getVoices();
  const pool = vs.filter(v => /^pt[-_]BR/i.test(v.lang)).concat(vs.filter(v => /^pt/i.test(v.lang) && !/^pt[-_]BR/i.test(v.lang)));
  const score = v => (/^pt[-_]BR/i.test(v.lang) ? 10 : 0) + (/natural|neural|online/i.test(v.name) ? 6 : 0) + (/google/i.test(v.name) ? 4 : 0) + (/francisca|thalita|antonio|luciana|felipe|daniel/i.test(v.name) ? 2 : 0);
  voice = pool.sort((a, b) => score(b) - score(a))[0] || null;
}
const clean = s => s.replace(/≈\s*/g, 'cerca de ').replace(/\s×\s/g, ' versus ').replace(/\s*[→↺·•]\s*/g, ', ').replace(/\s+/g, ' ').trim();
function chunk(a, b) {
  const out = []; let c = null;
  const close = () => { if (c && c.text.trim()) out.push(c); c = null; };
  for (let i = a; i <= b; i++) {
    const t = toks[i];
    if (c && (t.block !== toks[i - 1].block || t.say || c.text.length > 180)) close();
    c ||= {a: i, b: i, text: ''};
    c.text += (c.text ? ' ' : '') + (t.pre || '') + (t.say || t.text); c.b = i;
    if (t.say || (/[.!?;:]$/.test(t.text) && c.text.length > 50)) close();
  }
  close();
  return out.map(x => ({...x, text: clean(x.text)}));
}
function rate() { try { const v = +localStorage.getItem(RATE_KEY); return RATES.includes(v) ? v : 1; } catch { return 1; } }
function syncRate() { if (!rateBtn) return; const v = rate(); rateBtn.textContent = String(v).replace('.', ',') + '×'; rateBtn.setAttribute('aria-label', `Velocidade ${String(v).replace('.', ',')} vezes. Tocar para mudar.`); }
function cycleRate() {
  const v = RATES[(RATES.indexOf(rate()) + 1) % RATES.length];
  try { localStorage.setItem(RATE_KEY, String(v)); } catch {}
  syncRate();
  if (state === 'reading') { gen++; speechSynthesis.cancel(); speak(cur); }
}
// Página inteira: começa no primeiro texto visível na tela (no topo da página, é o começo dela).
function firstVisible() {
  const top = (document.querySelector('.tabs-wrap')?.getBoundingClientRect().bottom || 64) + 4;
  let lo = 0, hi = toks.length - 1, ans = 0;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (tokRange(m).getBoundingClientRect().bottom < top) { ans = m + 1; lo = m + 1; } else hi = m - 1; }
  return Math.min(ans, toks.length - 1);
}
// Trecho marcado ou selecionado: fica pintado durante a leitura. Página inteira: só a frase da vez.
function start(a, b, what, keepMark = true) {
  chunks = chunk(a, b);
  if (!chunks.length) return toast('Não há texto para ler aqui.', 'err');
  if (keepMark && !mark) { mark = {a, b}; paintMark(); }
  clearTimeout(idleTimer);
  gen++; speechSynthesis.cancel();
  state = 'reading'; sync(); say(`Lendo ${what}.`);
  speak(0);
}
function speak(i) {
  const my = ++gen; cur = i;
  if (i >= chunks.length) return finish();
  const c = chunks[i];
  paint('tts-now', rangesFor(c.a, c.b));
  follow(c);
  const u = new SpeechSynthesisUtterance(c.text);
  u.lang = voice?.lang || 'pt-BR'; if (voice) u.voice = voice; u.rate = rate();
  u.onend = () => { if (my === gen && state === 'reading') speak(i + 1); };
  u.onerror = e => {
    if (my !== gen || ['interrupted', 'canceled'].includes(e.error)) return;
    stop(true); toast(e.error === 'not-allowed' ? 'O navegador bloqueou a voz. Toque no botão de novo.' : 'Não foi possível ler em voz alta neste aparelho.', 'err');
  };
  speechSynthesis.speak(u);
  if (speechSynthesis.paused) speechSynthesis.resume();
}
// A tela acompanha a frase lida.
function follow(c) {
  const r = tokRange(c.a, c.b).getBoundingClientRect();
  const top = 80, bottom = innerHeight - 140;
  if (r.top < top || r.bottom > bottom) scrollBy({top: r.top - innerHeight * 0.33, behavior: reduced() ? 'auto' : 'smooth'});
}
// Pausar cancela a fala e guarda a frase; continuar recomeça a frase (o pause nativo falha no Android).
function pause() { gen++; speechSynthesis.cancel(); state = 'paused'; sync(); say('Leitura pausada.'); }
function resume() { state = 'reading'; sync(); say('Continuando.'); speak(cur); }
function finish() { stop(true); say('Fim da leitura.'); }
function stop(quiet = false) {
  gen++; try { speechSynthesis.cancel(); } catch {}
  const was = state;
  state = 'idle'; mark = null; paint('tts-now', []); paint('tts-mark', []);
  sync(); if (!quiet && (was === 'reading' || was === 'paused')) say('Leitura encerrada.');
  goHome();
}
