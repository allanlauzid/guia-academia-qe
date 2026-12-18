// Minigames: peças comuns (banco de questões, som, tela cheia, orientação, resultado, cartão para compartilhar e ranking da turma).
// Local First: os jogos funcionam offline; o ranking da turma é um extra que só aparece com internet e com o endpoint configurado.
import {h, icon, toast, reduced} from '../ui.mjs';
import {S, save} from '../store.mjs';
import {attempt} from '../adaptive.mjs';
import {starsFor, setShake, shakeOn} from './juice.mjs';

export const GAMES = {
  karoop: {id: 'karoop', tab: 'KaRoop', title: 'KaRoop', tagline: 'Trilhas de 10 perguntas por dia de aula, 30 segundos cada. Responda rápido e acerte para somar mais.', colors: ['#7C3AED', '#DB2777']},
  tepow: {id: 'tepow', tab: 'Tepow Ran', title: 'Tepow Ran', tagline: 'Corra, escolha a porta V ou F e não bata de cara. Trilhas de 10 portas por dia.', colors: ['#0EA5E9', '#22C55E']},
  forca: {id: 'forca', tab: 'Forca', title: 'Forca', tagline: 'Trilhas de 5 palavras por dia de aula, com dicas e ajudas. Cada erro vira um membro do boneco.', colors: ['#F59E0B', '#EF4444']},
};
const LS = {records: 'guia-qa-mg-records', nick: 'guia-qa-mg-nick', queue: 'guia-qa-mg-queue', rank: 'guia-qa-mg-rank', sound: 'guia-qa-mg-sound', notice: 'guia-qa-mg-aviso'};
const ls = {get(k, f) { try { const v = localStorage.getItem(k); return v === null ? f : JSON.parse(v); } catch { return f; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }};

/* ---------- Dados ---------- */
let MG = null;
export async function loadMinigames() {
  if (MG) return MG;
  try { const r = await fetch('data/minigames.json'); MG = r.ok ? await r.json() : null; } catch { MG = null; }
  return MG || (MG = {ranking_endpoint: '', forca: []});
}
const lessonOf = q => S.lessons.find(l => l.lesson_id === q.lesson);
/** Dificuldade 1 a 3: o campo da questão; na falta, a do conceito ligado a ela. */
export function difficulty(q) {
  if (q.difficulty) return q.difficulty;
  return lessonOf(q)?.concepts.find(c => c.id === q.concept_id)?.difficulty || 2;
}
export const isTF = q => q.options.length === 2;
export function pool({lesson = 'all', type = 'all'} = {}) {
  return S.bank.questions.filter(q => (lesson === 'all' || q.lesson === lesson) && (type === 'all' || (type === 'tf' ? isTF(q) : !isTF(q))));
}
export function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
/** Embaralha as alternativas de múltipla escolha (V/F mantém a ordem Verdadeiro, Falso). */
export function shuffled(q) {
  if (isTF(q)) return {...q, _map: [0, 1]};
  const idx = shuffle(q.options.map((_, i) => i));
  return {...q, options: idx.map(i => q.options[i]), correct_index: idx.indexOf(q.correct_index), _map: idx};
}
/** Registra a tentativa no progresso de estudo (alimenta "Meus erros" e o desempenho por assunto). */
export function recordAttempt(q, chosen) {
  if (!S.repo || chosen < 0) return;
  const original = q._map ? q._map[chosen] : chosen;
  const base = S.bank.questions.find(x => x.id === q.id) || q;
  save(attempt(base, original)).catch(() => {});
}
/** Texto da afirmação sem o prefixo "Verdadeiro ou falso:" (o jogo já mostra esse rótulo). */
export function statement(q) { const t = q.question.replace(/^\s*verdadeiro ou falso\s*[:?\-–]\s*/i, ''); return t === q.question ? t : t.charAt(0).toUpperCase() + t.slice(1); }
export const conceptOf = q => lessonOf(q)?.concepts.find(c => c.id === q.concept_id);

/* ---------- Som (desligado por padrão) ----------
   Toca os arquivos gravados listados em data/minigames.json ("sons": {evento: [arquivos]}), sorteando uma variação e
   mudando levemente o tom a cada vez. Enquanto um arquivo não carrega, ou se não houver arquivo, usa um som sintetizado. */
let ac = null, master = null, bank = null, bankP = null, voices = 0;
const lastAt = {};
export const soundOn = () => ls.get(LS.sound, false);
export function setSound(v) { ls.set(LS.sound, !!v); if (v) loadSounds(); dispatchEvent(new CustomEvent('mg-sound')); }
const NOTES = {ok: [[660, .08], [880, .12]], err: [[220, .16], [160, .2]], tick: [[1200, .03]], jump: [[440, .06], [660, .08]], door: [[520, .07], [780, .1]], bump: [[120, .25]],
  win: [[523, .1], [659, .1], [784, .1], [1046, .25]], click: [[900, .025]], bonus: [[784, .08], [988, .08], [1318, .16]], count: [[660, .07]], go: [[784, .08], [1046, .16]],
  star: [[1046, .06], [1568, .12]], record: [[784, .08], [1046, .08], [1318, .08], [1568, .2]], flip: [[1200, .035]], piece: [[180, .12]], whoosh: [[380, .05]], land: [[140, .05]],
  streak: [[880, .05], [1175, .05], [1568, .1]], lose: [[392, .14], [330, .14], [262, .28]], open: [[620, .05], [930, .07]]};
function ctx() {
  ac = ac || new (window.AudioContext || window.webkitAudioContext)();
  if (!master) { master = ac.createGain(); master.gain.value = .9; master.connect(ac.destination); }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
export function loadSounds() {
  if (bankP) return bankP;
  bankP = (async () => {
    const files = (await loadMinigames()).sons || {}; const out = {};
    let a; try { a = ctx(); } catch { return (bank = {}); }
    await Promise.all(Object.entries(files).map(async ([k, list]) => {
      out[k] = (await Promise.all(list.map(async url => { try { return await a.decodeAudioData(await (await fetch(url)).arrayBuffer()); } catch { return null; } }))).filter(Boolean);
    }));
    return (bank = out);
  })();
  return bankP;
}
/** Toca um efeito. pitch > 1 deixa mais agudo (sequências de acerto sobem de tom); vol de 0 a 1. */
export function sfx(name, {pitch = 1, vol = 1} = {}) {
  if (!soundOn()) return;
  const now = performance.now(); if (now - (lastAt[name] || 0) < 40 || voices > 10) return; lastAt[name] = now;
  try {
    const a = ctx(); if (!bank) loadSounds();
    const list = bank?.[name];
    if (list?.length) {
      const src = a.createBufferSource(), g = a.createGain();
      src.buffer = list[(Math.random() * list.length) | 0]; src.playbackRate.value = pitch * (.96 + Math.random() * .08); g.gain.value = vol;
      src.connect(g).connect(master); voices++; src.onended = () => voices--; src.start(); return;
    }
    let t = a.currentTime;
    for (const [f, d] of NOTES[name] || []) {
      const o = a.createOscillator(), g = a.createGain();
      o.type = name === 'bump' || name === 'err' || name === 'piece' ? 'sawtooth' : 'triangle'; o.frequency.value = f * pitch;
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.16 * vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      o.connect(g).connect(master); voices++; o.onended = () => voices--; o.start(t); o.stop(t + d + .02); t += d * .9;
    }
  } catch {}
}
export function vibrate(p) { try { if (navigator.vibrate && !reduced()) navigator.vibrate(p); } catch {} }

/* ---------- Tela cheia e orientação ---------- */
export const fsSupported = () => !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
export const isFs = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
export async function enterFs({landscape = false} = {}) {
  const el = document.documentElement;
  try { if (!isFs()) await (el.requestFullscreen ? el.requestFullscreen({navigationUI: 'hide'}) : el.webkitRequestFullscreen()); } catch {}
  if (landscape) try { await screen.orientation?.lock?.('landscape'); } catch {}
}
export async function exitFs() {
  try { screen.orientation?.unlock?.(); } catch {}
  try { if (isFs()) await (document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen()); } catch {}
}
export const touchFirst = () => matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && matchMedia('(hover: none)').matches) || (navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 820);
export const portrait = () => matchMedia('(orientation: portrait)').matches;

/* ---------- Moldura do jogo (imersiva, sem a navegação do site) ---------- */
/* ---------- Tela fixa ----------
   A área do jogo não rola: cada tela (introdução, pergunta, resultado, pergunta bônus, pausa) é reduzida com CSS zoom
   o necessário para caber inteira no espaço disponível, em tela cheia ou não. Recalcula quando a área muda de tamanho
   ou quando entram/saem elementos (o texto do cronômetro mudando não conta). Abaixo de 55% (tela dividida, janela
   minúscula), para de reduzir e deixa rolar, para o texto não ficar ilegível. */
const FIT_MIN = .55;
function fitOne(el, box) {
  el.style.zoom = '';
  const mh = el.style.minHeight; el.style.minHeight = '0px';
  const cs = getComputedStyle(box);
  const W = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const H = box.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  if (W <= 0 || H <= 0) return 1;
  let s = 1;
  for (let i = 0; i < 4; i++) { // o texto quebra diferente depois de reduzir: refina algumas vezes
    const r = el.getBoundingClientRect();
    const k = Math.min(H / r.height, W / r.width);
    if (k >= .995 && i) break;
    s = Math.max(FIT_MIN, Math.min(1, s * k * (i ? 1 : .995)));
    el.style.zoom = s < 1 ? String(s) : '';
    if (s === 1 || s === FIT_MIN) break;
  }
  el.style.minHeight = mh;
  if (s < 1) el.dataset.fitScale = s.toFixed(2); else delete el.dataset.fitScale;
  return s;
}
export function fitScreens(stage) {
  let raf = 0;
  const run = () => {
    raf = 0;
    let min = 1;
    for (const el of stage.children) if (!el.matches('.tp-wrap')) min = Math.min(min, fitOne(el, stage));
    stage.querySelectorAll('.tp-overlay:not([hidden]) > *').forEach(el => fitOne(el, el.parentElement));
    stage.classList.toggle('gm-scroll', min <= FIT_MIN && stage.scrollHeight > stage.clientHeight + 1);
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(run); };
  const ro = new ResizeObserver(ask); ro.observe(stage);
  const mo = new MutationObserver(ms => { if (ms.some(m => [...m.addedNodes, ...m.removedNodes].some(n => n.nodeType === 1) || (m.type === 'attributes' && m.attributeName === 'hidden'))) ask(); });
  mo.observe(stage, {childList: true, subtree: true, attributes: true, attributeFilter: ['hidden']});
  // telas que entram com animação de escala (pergunta bônus, resultado) são medidas de novo quando a animação termina
  stage.addEventListener('animationend', ask);
  document.fonts?.ready.then(ask);
  ask();
  return () => { ro.disconnect(); mo.disconnect(); cancelAnimationFrame(raf); stage.removeEventListener('animationend', ask); };
}

export function gameFrame(game, {landscape = false, onPause = () => {}, onResume = () => {}, exitHref = '#minigames'} = {}) {
  document.documentElement.classList.add('gm');
  const soundBtn = h('button', {class: 'gm-ic', type: 'button', 'aria-pressed': String(soundOn()), 'aria-label': 'Som'}, icon(soundOn() ? 'sound' : 'mute', 20));
  const syncSound = () => { soundBtn.setAttribute('aria-pressed', String(soundOn())); soundBtn.replaceChildren(icon(soundOn() ? 'sound' : 'mute', 20)); };
  soundBtn.onclick = () => { setSound(!soundOn()); if (soundOn()) sfx('click'); };
  addEventListener('mg-sound', syncSound);
  if (soundOn()) loadSounds();
  // o navegador só libera o áudio depois de um gesto: o primeiro toque ou tecla acorda o contexto de som
  const unlock = () => { if (soundOn()) try { ctx(); } catch {} }; addEventListener('pointerdown', unlock, {once: true, capture: true}); addEventListener('keydown', unlock, {once: true, capture: true});
  const fsBtn = h('button', {class: 'gm-ic', type: 'button', 'aria-label': 'Tela cheia', hidden: !fsSupported()}, icon('expand', 20));
  fsBtn.onclick = () => (isFs() ? exitFs() : enterFs({landscape}));
  const exit = h('a', {class: 'gm-ic gm-exit', href: exitHref, 'aria-label': exitHref === '#minigames' ? 'Sair do jogo' : 'Voltar ao tabuleiro'}, icon('x', 20));
  const bar = h('header', {class: 'gm-bar'}, exit, h('strong', {class: 'gm-title'}, game.title), h('span', {class: 'gm-slot'}), soundBtn, fsBtn);
  const stage = h('div', {class: 'gm-stage'});
  const rotate = h('div', {class: 'gm-rotate', role: 'alertdialog', 'aria-label': 'Gire o celular', hidden: true},
    h('div', {class: 'gm-rotate-ic', 'aria-hidden': 'true'}, icon('phone', 56)), h('h2', {}, 'Gire o celular'), h('p', {}, 'Este jogo funciona melhor na horizontal.'),
    fsSupported() ? h('button', {class: 'btn primary', type: 'button', onclick: () => enterFs({landscape: true})}, 'Tela cheia na horizontal') : h('p', {class: 'small'}, 'Dica: instale o site na tela inicial para jogar sem as barras do navegador.'));
  const root = h('div', {class: 'gm-root', style: {'--g1': game.colors[0], '--g2': game.colors[1]}}, bar, stage, rotate);
  const checkRotate = () => {
    const need = landscape && touchFirst() && portrait();
    if (need !== !rotate.hidden) { rotate.hidden = !need; need ? onPause() : onResume(); }
  };
  const mq = matchMedia('(orientation: portrait)');
  mq.addEventListener?.('change', checkRotate);
  const vis = () => { if (document.hidden) onPause(); };
  document.addEventListener('visibilitychange', vis);
  const fsChange = () => fsBtn.replaceChildren(icon(isFs() ? 'shrink' : 'expand', 20));
  document.addEventListener('fullscreenchange', fsChange);
  const stopFit = fitScreens(stage);
  const cleanup = () => {
    stopFit();
    setTimeout(() => { if (!document.querySelector('main .gm-root')) document.documentElement.classList.remove('gm'); }, 450);
    mq.removeEventListener?.('change', checkRotate); removeEventListener('mg-sound', syncSound);
    removeEventListener('pointerdown', unlock, {capture: true}); removeEventListener('keydown', unlock, {capture: true});
    document.removeEventListener('visibilitychange', vis); document.removeEventListener('fullscreenchange', fsChange); exitFs();
  };
  addEventListener('hashchange', cleanup, {once: true});
  queueMicrotask(checkRotate);
  return {root, stage, slot: bar.querySelector('.gm-slot'), checkRotate, needsRotate: () => !rotate.hidden};
}

/* ---------- Recordes locais ---------- */
export function bestOf(game) { return ls.get(LS.records, {})[game]?.best || 0; }
function keepRecord(game, score) {
  const all = ls.get(LS.records, {}); const r = all[game] || {best: 0, plays: 0, last: []};
  const isBest = score > r.best; r.best = Math.max(r.best, score); r.plays++; r.last = [{score, at: Date.now()}, ...r.last].slice(0, 10);
  all[game] = r; ls.set(LS.records, all); return isBest;
}
export function plays(game) { return ls.get(LS.records, {})[game]?.plays || 0; }

/* ---------- Ranking da turma (Apps Script com assinatura) ---------- */
export const nick = () => ls.get(LS.nick, '');
export const cleanNick = s => String(s || '').normalize('NFC').replace(/[<>"'`\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24);
async function endpoint() { return (await loadMinigames()).ranking_endpoint || ''; }
export async function rankingEnabled() { return !!(await endpoint()); }
export async function flushQueue() {
  const url = await endpoint(); if (!url || !navigator.onLine) return;
  const q = ls.get(LS.queue, []); if (!q.length) return;
  const left = [];
  for (const item of q) {
    try {
      const r = await fetch(url, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify(item)});
      const j = await r.json().catch(() => ({}));
      if (!j.ok && j.retry) left.push(item);
    } catch { left.push(item); }
  }
  ls.set(LS.queue, left);
}
function enqueue(item) { ls.set(LS.queue, [...ls.get(LS.queue, []), item].slice(-30)); return flushQueue(); }
export async function fetchRanking(game) {
  const url = await endpoint(); const cache = ls.get(LS.rank, {});
  if (!url) return {rows: [], offline: false, disabled: true};
  try {
    const r = await fetch(`${url}?game=${encodeURIComponent(GAMES[game].tab)}&limit=10`, {cache: 'no-store'});
    const j = await r.json(); if (!j.ok) throw Error(j.error || 'erro');
    cache[game] = {rows: j.rows, at: Date.now()}; ls.set(LS.rank, cache); return {rows: j.rows};
  } catch { return {rows: cache[game]?.rows || [], offline: true}; }
}

/* ---------- Tela de resultado (comum aos três jogos) ---------- */
/**
 * @param {object} o game, score, stats [{label, value}], headline, detail, onReplay, extra (elemento opcional, por exemplo a explicação do erro)
 */
export function showResults(container, o) {
  const game = GAMES[o.game];
  const practice = !!o.practice;
  const isBest = practice ? false : keepRecord(o.game, o.score);
  const id = crypto.randomUUID();
  const num = h('strong', {class: 'res-score'}, '0');
  const nStars = o.stars ?? starsFor(o.ratio ?? 0);
  const stars = h('div', {class: 'res-stars', role: 'img', 'aria-label': `${nStars} de 3 estrelas`}, [0, 1, 2].map(i => h('span', {class: 'res-star' + (i < nStars ? ' on' : ''), html: STAR_SVG})));
  const card = h('section', {class: 'res-card', role: 'dialog', 'aria-label': 'Resultado'},
    h('div', {class: 'res-main'},
    h('p', {class: 'res-kicker'}, game.title),
    stars,
    h('h2', {class: 'res-head'}, o.headline || 'Fim de jogo'),
    num, h('p', {class: 'res-unit'}, 'pontos'),
    practice ? h('p', {class: 'res-best muted'}, 'Partida sem tempo (treino): não conta para recorde nem ranking.') : isBest && o.score > 0 ? h('p', {class: 'res-best'}, icon('sparkle', 16), ' Novo recorde pessoal!') : h('p', {class: 'res-best muted'}, `Seu recorde: ${bestOf(o.game).toLocaleString('pt-BR')}`),
    ),
    h('div', {class: 'res-side'},
    h('ul', {class: 'res-stats'}, (o.stats || []).map(s => h('li', {}, h('strong', {}, String(s.value)), h('span', {}, s.label)))),
    o.extra || null,
    h('div', {class: 'res-actions'},
      h('button', {class: 'btn primary lg', type: 'button', onclick: () => { sfx('click'); o.onReplay(); }}, icon('replay', 18), 'Jogar de novo'),
      h('button', {class: 'btn ghost lg', type: 'button', onclick: () => shareScore(o, nick())}, icon('share', 18), 'Compartilhar'),
      h('a', {class: 'btn ghost lg', href: '#minigames'}, 'Outros jogos')),
    practice ? null : rankingBox(o, id)));
  container.replaceChildren(h('div', {class: 'res-wrap'}, card));
  countUp(num, o.score);
  // estrelas acendem uma a uma, cada uma um tom acima; recorde ganha o próprio som
  [...stars.children].forEach((st, i) => { if (i >= nStars) return; if (reduced()) return; st.classList.add('wait'); setTimeout(() => { st.classList.remove('wait'); st.classList.add('pop'); sfx('star', {pitch: 1 + i * .12}); }, 420 + i * 260); });
  if (o.score > 0) { setTimeout(() => sfx(isBest ? 'record' : 'win'), 420 + nStars * 260); confetti(container); }
  card.querySelector('.btn.primary')?.focus({preventScroll: true});
}
function countUp(el, to) {
  if (reduced() || to <= 0) { el.textContent = to.toLocaleString('pt-BR'); return; }
  const t0 = performance.now(), dur = Math.min(1600, 500 + to / 8);
  const step = t => { const k = Math.min(1, (t - t0) / dur); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))).toLocaleString('pt-BR'); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
export function confetti(host) {
  if (reduced()) return;
  const c = h('canvas', {class: 'confetti', 'aria-hidden': 'true'}); host.append(c);
  const x = c.getContext('2d'), W = c.width = host.clientWidth * Math.min(devicePixelRatio, 1.5), H = c.height = host.clientHeight * Math.min(devicePixelRatio, 1.5);
  const cols = ['#7C3AED', '#DB2777', '#F59E0B', '#22C55E', '#0EA5E9', '#EF4444'];
  const ps = Array.from({length: 90}, () => ({x: W / 2, y: H * .35, vx: (Math.random() - .5) * W * .02, vy: -Math.random() * H * .018 - H * .006, s: 5 + Math.random() * 7, r: Math.random() * 6, c: cols[(Math.random() * cols.length) | 0]}));
  let n = 0;
  const tick = () => {
    x.clearRect(0, 0, W, H);
    for (const p of ps) { p.vy += H * .0006; p.x += p.vx; p.y += p.vy; p.r += .1; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); }
    if (++n < 140) requestAnimationFrame(tick); else c.remove();
  };
  requestAnimationFrame(tick);
}

function rankingBox(o, id) {
  const box = h('div', {class: 'res-rank'});
  (async () => {
    if (!(await rankingEnabled())) { box.append(h('p', {class: 'muted small'}, 'Ranking da turma: em breve. Seu recorde fica salvo neste aparelho.')); return; }
    const form = h('form', {class: 'rank-form'});
    const input = h('input', {class: 'field', name: 'nick', maxlength: 24, required: true, autocomplete: 'nickname', placeholder: 'Seu nome ou apelido', value: nick(), 'aria-label': 'Nome para o ranking'});
    const send = h('button', {class: 'btn primary', type: 'submit'}, 'Enviar ao ranking');
    const notice = h('p', {class: 'muted small'}, 'O nome que você digitar e a pontuação ficam visíveis para quem tiver o link da planilha da turma. Pode usar um apelido.');
    form.append(h('label', {class: 'small strong'}, 'Ranking da turma'), h('div', {class: 'row'}, input, send), notice);
    form.onsubmit = async e => {
      e.preventDefault(); const name = cleanNick(input.value); if (!name) return input.focus();
      ls.set(LS.nick, name); send.disabled = true; send.textContent = navigator.onLine ? 'Enviando…' : 'Sem internet: enviaremos depois';
      await enqueue({game: GAMES[o.game].tab, nome: name, pontuacao: o.score, id, acertos: o.hits ?? '', duracao: Math.round(o.duration || 0), versao: S.build?.app_version || ''});
      form.replaceWith(h('p', {class: 'small'}, icon('check', 14), navigator.onLine ? ' Pontuação enviada.' : ' Guardada: será enviada quando a internet voltar.'));
      list();
    };
    if (o.score > 0) box.append(form);
    const tbl = h('ol', {class: 'rank-list', 'aria-label': 'Top 10 da turma'});
    box.append(h('h3', {class: 'small strong'}, 'Top 10 da turma'), tbl);
    const list = async () => {
      tbl.replaceChildren(h('li', {class: 'muted'}, 'Carregando…'));
      const {rows, offline} = await fetchRanking(o.game);
      tbl.replaceChildren(...(rows.length ? rows.map((r, i) => h('li', {class: r.nome === nick() ? 'me' : ''}, h('span', {class: 'pos'}, `${i + 1}º`), h('span', {class: 'who'}, r.nome), h('strong', {}, Number(r.pontuacao).toLocaleString('pt-BR')))) : [h('li', {class: 'muted'}, offline ? 'Sem conexão: ranking indisponível agora.' : 'Ninguém pontuou ainda. Seja o primeiro!')]));
    };
    list();
  })();
  return box;
}

/* ---------- Cartão para compartilhar ---------- */
export async function shareScore(o, name) {
  const game = GAMES[o.game];
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#2A1B4A'); g.addColorStop(.55, '#6236A8'); g.addColorStop(1, game.colors[1]);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.globalAlpha = .12; x.fillStyle = '#fff';
  for (let i = 0; i < 14; i++) { x.beginPath(); x.arc((i * 173) % W, (i * 311) % H, 40 + (i * 37) % 120, 0, 7); x.fill(); }
  x.globalAlpha = 1; x.textAlign = 'center'; x.fillStyle = '#fff';
  const font = (w, s) => `${w} ${s}px "Bricolage Grotesque", "Segoe UI", sans-serif`;
  try { await document.fonts?.ready; } catch {}
  x.font = font(600, 44); x.fillText('Guia Academia QE · Minigames', W / 2, 150);
  x.font = font(800, 120); x.fillText(game.title, W / 2, 330);
  x.font = font(800, 230); x.fillText(o.score.toLocaleString('pt-BR'), W / 2, 640);
  x.font = font(600, 56); x.fillText('pontos', W / 2, 720);
  x.font = font(600, 46);
  (o.stats || []).slice(0, 3).forEach((s, i) => x.fillText(`${s.label}: ${s.value}`, W / 2, 850 + i * 70));
  if (name) { x.font = font(700, 60); x.fillText(name, W / 2, 1110); }
  x.font = font(500, 36); x.globalAlpha = .85; x.fillText(new Date().toLocaleDateString('pt-BR'), W / 2, 1190);
  x.fillText('allanlauzid.github.io/guia-academia-qe', W / 2, 1260);
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  const text = `Fiz ${o.score.toLocaleString('pt-BR')} pontos no ${game.title} do Guia Academia QE! Consegue me passar? https://allanlauzid.github.io/guia-academia-qe/#minigames`;
  const file = new File([blob], `${game.id}-${o.score}.png`, {type: 'image/png'});
  try {
    if (navigator.canShare?.({files: [file]})) { await navigator.share({files: [file], text, title: game.title}); return; }
    if (navigator.share) { await navigator.share({text, title: game.title}); return; }
  } catch (e) { if (e?.name === 'AbortError') return; }
  const a = h('a', {href: URL.createObjectURL(blob), download: file.name}); document.body.append(a); a.click(); a.remove();
  try { await navigator.clipboard.writeText(text); toast('Imagem baixada e texto copiado para colar onde quiser'); } catch { toast('Imagem do placar baixada'); }
}

/* ---------- Pequenos componentes ---------- */
export function countdown(stage, done) {
  if (reduced()) return done();
  const el = h('div', {class: 'gm-count', 'aria-live': 'assertive'}); stage.replaceChildren(el);
  let n = 3; const step = () => { if (n === 0) { sfx('go'); return done(); } el.textContent = String(n); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); sfx('count', {pitch: 1 + (3 - n) * .06}); n--; setTimeout(step, 700); };
  step();
}
const STAR_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9z"/></svg>';
/** Ajustes rápidos na tela inicial de cada jogo: som e tremor da tela. */
/* Modo "Sem tempo (treino)": desliga o cronômetro (WCAG 2.2.1); a partida não conta para recorde nem ranking. */
let untimed = false;
export const isUntimed = () => untimed;
export function prefs(timed = false) {
  const tog = (label, get, set) => { const b = h('button', {type: 'button', class: 'chip gm-pref', role: 'switch', 'aria-checked': String(get())}, label);
    b.onclick = () => { set(!get()); b.setAttribute('aria-checked', String(get())); if (get()) sfx('click'); }; return b; };
  const snd = tog('Som', soundOn, setSound);
  const sync = () => { if (!snd.isConnected) return removeEventListener('mg-sound', sync); snd.setAttribute('aria-checked', String(soundOn())); };
  addEventListener('mg-sound', sync);
  return h('div', {class: 'gm-prefs', role: 'group', 'aria-label': 'Ajustes'}, snd, reduced() ? null : tog('Tremor da tela', shakeOn, setShake),
    timed ? tog('Sem tempo (treino)', () => untimed, v => { untimed = v; }) : null);
}
export function intro(stage, game, {rules, controls, options = null, onStart, timed = false}) {
  stage.replaceChildren(h('div', {class: 'gm-intro'},
    h('div', {class: 'gm-intro-head'},
      h('div', {class: 'gm-logo', 'aria-hidden': 'true'}, game.title),
      h('p', {class: 'gm-tag'}, game.tagline)),
    h('div', {class: 'gm-intro-body'},
      h('ul', {class: 'gm-rules'}, rules.map(r => h('li', {}, r))),
      controls ? h('p', {class: 'gm-controls muted small'}, controls) : null),
    h('div', {class: 'gm-intro-foot'},
      options,
      prefs(timed),
      timed ? h('p', {class: 'muted small'}, 'Sem tempo: jogue no seu ritmo. A partida não conta para recorde nem ranking.') : null,
      h('p', {class: 'muted small'}, `Seu recorde: ${bestOf(game.id).toLocaleString('pt-BR')} pontos`),
      h('button', {class: 'btn primary lg gm-start', type: 'button', onclick: onStart}, icon('play', 18), 'Começar'))));
  stage.querySelector('.gm-start').focus({preventScroll: true});
}
