// Supergame: tabuleiro com dado. 40 casas, 10 desafios (fases dos três minigames, do Dia 1 até a Release final, que mistura tudo)
// e casas de sorte e azar no caminho. Cada desafio é uma fase de verdade do KaRoop, da Forca ou do Tepow Ran: o tabuleiro guarda o
// desafio pendente, abre o jogo em #minigames/<jogo>/supergame e lê o resultado na volta. Tudo fica salvo neste navegador.
import {h, icon, reduced} from '../ui.mjs';
import {gameFrame, sfx, vibrate, confetti, shuffle, shuffled, recordAttempt, isTF, statement, difficulty, prefs, pool} from './common.mjs';
import {days, itemsFor, SIZE, need, noun, dayLabel} from './trails.mjs';
import {shake, burst} from './juice.mjs';

const KEY = 'guia-qa-supergame', BEST = 'guia-qa-supergame-recorde';
const GAME = {id: 'supergame', title: 'Supergame', tagline: 'Tabuleiro com dado: 10 desafios dos três minigames até a Release.', colors: ['#F59E0B', '#7C3AED']};
const N = 40, COLS = 8;
const STOPS = [4, 8, 12, 16, 20, 24, 28, 32, 36, 39];                       // casas de desafio (paradas obrigatórias)
const ROT = ['karoop', 'forca', 'tepow'];
const GNAME = {karoop: 'KaRoop', forca: 'Forca', tepow: 'Tepow Ran'};
const GIC = {karoop: '◆', forca: 'Aa', tepow: 'V|F'};
const SPECIAL = {2: 'cafe', 6: 'verde', 10: 'sexta', 11: 'review', 14: 'bug', 18: 'atalho', 22: 'verde', 26: 'sexta', 27: 'review', 30: 'bug', 34: 'atalho', 35: 'cafe', 38: 'sexta'};
export const CELLS = {
  cafe: {ic: '☕', name: 'Pausa para o café', desc: 'Jogue o dado de novo, sem gastar jogada.'},
  verde: {ic: '✅', name: 'Pipeline verde', desc: 'Avance 2 casas.'},
  sexta: {ic: '🔥', name: 'Deploy na sexta', desc: 'Volte 3 casas (nunca para antes do último desafio vencido).'},
  review: {ic: '🔍', name: 'Code review', desc: 'Ganhe uma segunda opinião: depois de jogar o dado, pode jogar de novo uma vez (guarde até 3).'},
  bug: {ic: '🐞', name: 'Bug em produção', desc: 'Responda uma pergunta do dia. Acertou: avance 1 casa. Errou: volte 2.'},
  atalho: {ic: '⚡', name: 'Hotfix', desc: 'Pergunta difícil. Acertou: vá direto ao próximo desafio. Errou: fica onde está.'},
  stop: {ic: '🎯', name: 'Desafio', desc: 'Parada obrigatória: uma fase de um dos minigames. Só passa depois de vencer.'},
  final: {ic: '🚀', name: 'Release', desc: 'Desafio final, com perguntas de todos os dias.'},
};
const ls = {get(k, f) { try { const v = localStorage.getItem(k); return v === null ? f : JSON.parse(v); } catch { return f; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }};
const fresh = () => ({v: 1, pos: 0, cleared: 0, tokens: 0, turns: 0, stars: 0, points: 0, used: [], log: [], pending: null, done: false, free: false, started: Date.now(), results: []});
const wait = ms => new Promise(r => setTimeout(r, reduced() ? Math.min(ms, 40) : ms));

/** Dia de cada desafio: os 9 primeiros percorrem os dias em ordem; o 10º (Release) mistura todos. */
function dayOf(i) { const ds = days(); return i >= STOPS.length - 1 || !ds.length ? 'all' : ds[Math.min(ds.length - 1, Math.floor(i * ds.length / (STOPS.length - 1)))].id; }
const gameOf = i => (i === STOPS.length - 1 ? 'karoop' : ROT[i % 3]);
const cellPos = i => { const r = Math.floor(i / COLS), c = i % COLS; return {row: r, col: r % 2 ? COLS - 1 - c : c}; };
const stopIndex = cell => STOPS.indexOf(cell);

export function viewSupergame() {
  let s = ls.get(KEY, null); if (!s || s.v !== 1) s = fresh();
  const save = () => ls.set(KEY, s);
  const f = gameFrame(GAME);
  let busy = false, rerolled = false;
  const root = h('div', {class: 'sg'});
  const board = h('ol', {class: 'sg-board', 'aria-label': 'Tabuleiro'});
  const pawn = h('span', {class: 'sg-pawn', 'aria-hidden': 'true'}, h('i'));
  const die = h('div', {class: 'sg-die', 'aria-hidden': 'true'}, Array.from({length: 9}, () => h('span')));
  const panel = h('div', {class: 'sg-panel'});
  const msg = h('p', {class: 'sg-msg', role: 'status', 'aria-live': 'polite'});
  const hud = h('div', {class: 'sg-hud'});
  const lastCleared = () => (s.cleared ? STOPS[s.cleared - 1] : 0);
  const nextStop = () => STOPS[s.cleared];
  const log = t => { s.log = [t, ...s.log].slice(0, 6); msg.textContent = t; save(); };

  function face(v) { const on = {1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8]}[v]; [...die.children].forEach((p, i) => p.classList.toggle('on', on.includes(i))); die.dataset.v = v; }
  face(1);

  function drawBoard() {
    board.replaceChildren();
    const ds = days();
    for (let i = 0; i < N; i++) {
      const {row, col} = cellPos(i), si = stopIndex(i), type = i === 0 ? 'start' : si === STOPS.length - 1 ? 'final' : si >= 0 ? 'stop' : SPECIAL[i] || '';
      let j = STOPS.findIndex(x => x >= i); if (j < 0) j = STOPS.length - 1;
      const dl = dayOf(j), region = dl === 'all' ? 'rf' : 'r' + (ds.findIndex(d => d.id === dl) % 5);
      const cleared = si >= 0 && si < s.cleared, cur = si >= 0 && si === s.cleared;
      const label = type === 'stop' || type === 'final' ? `Casa ${i}: desafio ${si + 1}, ${GNAME[gameOf(si)]}, ${dayLabel(dayOf(si))}${cleared ? ', vencido' : ''}` : type === 'start' ? 'Início' : type ? `Casa ${i}: ${CELLS[type].name}` : `Casa ${i}`;
      const li = h('li', {class: `sg-cell ${region} t-${type || 'plain'}${cleared ? ' cleared' : ''}${cur ? ' cur' : ''}`, style: {gridRow: row + 1, gridColumn: col + 1}, 'data-i': i, title: label, 'aria-label': label},
        h('span', {class: 'sg-num', 'aria-hidden': 'true'}, String(i)),
        type === 'stop' || type === 'final'
          ? h('span', {class: 'sg-ch', 'aria-hidden': 'true'}, h('b', {class: 'g-' + gameOf(si)}, cleared ? '✓' : type === 'final' ? '🚀' : GIC[gameOf(si)]), h('small', {}, type === 'final' ? 'Release' : dayLabel(dayOf(si)).replace('Dia ', 'D')))
          : type === 'start' ? h('span', {class: 'sg-ic', 'aria-hidden': 'true'}, '🚩') : type ? h('span', {class: 'sg-ic', 'aria-hidden': 'true'}, CELLS[type].ic) : null);
      board.append(li);
    }
    placePawn(s.pos, false);
  }
  function placePawn(i, hop = true) {
    const cell = board.querySelector(`[data-i="${i}"]`); if (!cell) return;
    cell.append(pawn);
    if (hop && !reduced()) pawn.animate([{transform: 'translateY(0) scale(1)'}, {transform: 'translateY(-14px) scale(1.1)'}, {transform: 'translateY(0) scale(.92,1.08)'}, {transform: 'none'}], {duration: 170, easing: 'ease-out'});
  }
  function drawHud() {
    hud.replaceChildren(
      h('span', {class: 'sg-chip'}, '🎯 ', h('b', {}, `${s.cleared}/10`), ' desafios'),
      h('span', {class: 'sg-chip'}, '⭐ ', h('b', {}, String(s.stars))),
      h('span', {class: 'sg-chip'}, '🎲 ', h('b', {}, String(s.turns)), ' jogadas'),
      h('span', {class: 'sg-chip' + (s.tokens ? ' hot' : ''), title: CELLS.review.desc}, '🔍 ', h('b', {}, String(s.tokens))));
  }

  /* ---------- Movimento ---------- */
  async function walk(to) {
    const dir = to > s.pos ? 1 : -1;
    while (s.pos !== to) { s.pos += dir; placePawn(s.pos); sfx(dir > 0 ? 'click' : 'whoosh', {pitch: 1 + (s.pos % 8) * .04}); await wait(190); }
    save();
  }
  async function forward(n) { const stop = nextStop(), to = Math.min(s.pos + n, stop, N - 1); await walk(to); }
  async function back(n) { await walk(Math.max(lastCleared(), s.pos - n)); }
  async function land(depth = 0) {
    const i = s.pos;
    if (i === nextStop()) return startChallenge();
    const t = SPECIAL[i]; if (!t || depth > 2) return idle();
    const c = CELLS[t];
    flash(i); sfx(t === 'sexta' || t === 'bug' ? 'err' : 'bonus');
    if (t === 'cafe') { s.free = true; log(`${c.ic} ${c.name}: jogue de novo.`); return idle(); }
    if (t === 'review') { s.tokens = Math.min(3, s.tokens + 1); log(`${c.ic} ${c.name}: +1 segunda opinião.`); return idle(); }
    if (t === 'verde') { log(`${c.ic} ${c.name}: avance 2.`); await wait(500); await forward(2); return land(depth + 1); }
    if (t === 'sexta') { log(`${c.ic} ${c.name}: volte 3.`); shake(board, 1.2); vibrate([40, 40]); await wait(500); await back(3); return land(depth + 1); }
    if (t === 'bug' || t === 'atalho') {
      const ok = await question(t === 'atalho');
      if (t === 'bug') { if (ok) { log('🐞 Bug resolvido: avance 1.'); await forward(1); } else { log('🐞 O bug escapou: volte 2.'); await back(2); } return land(depth + 1); }
      if (ok) { log('⚡ Hotfix aprovado: direto para o próximo desafio!'); await forward(N); return land(depth + 1); }
      log('⚡ O hotfix não passou: você fica onde está.'); return idle();
    }
  }
  function flash(i) { const c = board.querySelector(`[data-i="${i}"]`); if (!c || reduced()) return; c.animate([{boxShadow: '0 0 0 0 rgba(252,211,77,.9)'}, {boxShadow: '0 0 0 14px rgba(252,211,77,0)'}], {duration: 700}); burst(c, {count: 10}); }

  /* ---------- Dado ---------- */
  async function roll() {
    if (busy) return; busy = true; render();
    const v = 1 + Math.floor(Math.random() * 6);
    if (!reduced()) { die.classList.add('rolling'); for (let k = 0; k < 9; k++) { face(1 + Math.floor(Math.random() * 6)); sfx('flip', {pitch: .9 + k * .03}); await wait(70); } die.classList.remove('rolling'); }
    face(v); sfx('land'); vibrate(20);
    if (!rerolled) { if (s.free) s.free = false; else s.turns++; }
    save(); drawHud();
    if (s.tokens > 0 && !rerolled) {
      busy = false;
      msg.textContent = `Tirou ${v}. Quer andar ou pedir uma segunda opinião?`;
      panel.replaceChildren(h('div', {class: 'sg-actions'},
        h('button', {class: 'btn primary lg', type: 'button', onclick: () => move(v)}, `Andar ${v} ${v === 1 ? 'casa' : 'casas'}`),
        h('button', {class: 'btn ghost lg', type: 'button', onclick: () => { s.tokens--; rerolled = true; save(); drawHud(); roll(); }}, '🔍 Jogar de novo')));
      panel.querySelector('.btn').focus({preventScroll: true});
      return;
    }
    await move(v);
  }
  async function move(v) {
    busy = true; rerolled = false; panel.replaceChildren();
    msg.textContent = `Tirou ${v}.`;
    await forward(v);
    await land();
  }

  /* ---------- Pergunta das casas Bug e Hotfix ---------- */
  function question(hard) {
    return new Promise(resolve => {
      const lesson = dayOf(Math.min(s.cleared, STOPS.length - 1));
      let list = pool({lesson}).filter(q => q.options.length <= 4 && !s.used.includes(q.id));
      if (hard) { const hd = list.filter(q => difficulty(q) >= 3 && !isTF(q)); list = hd.length ? hd : list.filter(q => !isTF(q)); }
      const base = shuffle(list)[0]; if (!base) return resolve(false);
      const q = shuffled(base); s.used.push(base.id); save();
      const tf = isTF(q);
      const opts = h('div', {class: 'kr-opts' + (tf ? ' tf' : '')});
      const fb = h('div', {class: 'kr-fb', 'aria-live': 'polite'});
      const box = h('div', {class: 'sg-q', role: 'dialog', 'aria-label': hard ? 'Hotfix: pergunta difícil' : 'Bug em produção'},
        h('p', {class: 'sg-qk'}, hard ? '⚡ Hotfix · pergunta difícil' : '🐞 Bug em produção'),
        h('h2', {class: 'kr-text'}, tf ? statement(q) : q.question), opts, fb);
      q.options.forEach((o, j) => opts.append(h('button', {type: 'button', class: `kr-opt c${j}`, onclick: () => answer(j)}, h('span', {class: 'kr-k', 'aria-hidden': 'true'}, tf ? (j ? '✗' : '✓') : 'ABCD'[j]), h('span', {class: 'kr-l'}, o))));
      const layer = h('div', {class: 'sg-layer'}, box);
      root.append(layer); opts.querySelector('button').focus({preventScroll: true});
      function answer(j) {
        const ok = j === q.correct_index;
        [...opts.children].forEach((b, k) => { b.disabled = true; b.classList.add(k === q.correct_index ? 'right' : k === j ? 'wrong' : 'dim'); });
        recordAttempt(q, j); ok ? sfx('ok') : sfx('err'); if (ok) burst(opts.children[j], {count: 14}); else shake(box, 1);
        fb.append(h('div', {class: 'kr-fbox ' + (ok ? 'ok' : 'no')}, h('div', {class: 'kr-verdict'}, h('strong', {}, ok ? 'Acertou!' : 'Não foi dessa vez.')), h('p', {}, q.explanation),
          h('div', {class: 'row'}, h('span', {class: 'spacer'}), h('button', {class: 'btn primary', type: 'button', onclick: () => { layer.remove(); resolve(ok); }}, 'Continuar', icon('chevron', 16)))));
        fb.querySelector('.btn').focus({preventScroll: true});
      }
    });
  }

  /* ---------- Desafios ---------- */
  async function pickItems(game, lesson, i) {
    let list = await itemsFor(game, lesson);
    if (i === STOPS.length - 1 && game === 'karoop') { const hd = list.filter(q => difficulty(q) >= 2); if (hd.length >= 20) list = hd; }
    const fresh = list.filter(x => !s.used.includes(x.id)), size = SIZE[game];
    const out = shuffle(fresh.slice()).slice(0, size);
    if (out.length < size) out.push(...shuffle(list.filter(x => !out.includes(x))).slice(0, size - out.length));
    return out.map(x => x.id);
  }
  async function startChallenge(tries = 0) {
    busy = true;
    const i = s.cleared, game = gameOf(i), lesson = dayOf(i);
    const ids = await pickItems(game, lesson, i);
    s.pending = {i, game, lesson, ids, tries};
    s.used.push(...ids); save();
    sfx('bonus'); flash(s.pos);
    idle();
  }
  function applyResult() {
    const p = s.pending, r = p.result;
    if (r.passed) {
      s.results.push({i: p.i, game: p.game, stars: r.stars, hits: r.hits, total: r.total});
      s.stars += r.stars; s.points += r.score || 0; s.cleared++; s.pending = null;
      log(`Desafio ${p.i + 1} vencido com ${'⭐'.repeat(r.stars)} (${r.hits}/${r.total}).`);
      if (s.cleared >= STOPS.length) { s.done = true; s.finished = Date.now(); const best = ls.get(BEST, null); if (!best || s.turns < best.turns) ls.set(BEST, {turns: s.turns, stars: s.stars, at: Date.now()}); }
    } else {
      log(`Desafio ${p.i + 1}: ${r.hits}/${r.total}, precisava de ${need(r.total)}. Tente de novo com outras ${noun(p.game, 2)}.`);
      s.pending = null; save();
      return startChallenge((p.tries || 0) + 1);
    }
    save();
  }

  /* ---------- Telas ---------- */
  function idle() { busy = false; render(); }
  function render() {
    drawHud();
    board.querySelectorAll('.sg-cell').forEach(c => { const si = stopIndex(+c.dataset.i); c.classList.toggle('cleared', si >= 0 && si < s.cleared); c.classList.toggle('cur', si >= 0 && si === s.cleared); });
    if (s.done) return victory();
    if (busy) { panel.replaceChildren(); return; }
    const p = s.pending;
    if (p) {
      const size = p.ids.length;
      panel.replaceChildren(h('div', {class: 'sg-card'},
        h('p', {class: 'sg-ck'}, p.i === STOPS.length - 1 ? '🚀 Desafio final: Release' : `🎯 Desafio ${p.i + 1} de ${STOPS.length}`),
        h('h2', {}, `${GNAME[p.game]} · ${dayLabel(p.lesson)}`),
        h('p', {}, `${size} ${noun(p.game, size)} · passe com ${need(size)}` + (p.tries ? ` · tentativa ${p.tries + 1}` : '')),
        h('a', {class: 'btn primary lg sg-go', href: `#minigames/${p.game}/supergame`, onclick: () => sfx('click')}, icon('play', 18), 'Jogar desafio')));
      panel.querySelector('.sg-go').focus({preventScroll: true});
      return;
    }
    panel.replaceChildren(h('div', {class: 'sg-actions'},
      h('button', {class: 'btn primary lg sg-roll', type: 'button', onclick: roll}, '🎲 Jogar o dado'),
      s.free ? h('p', {class: 'small'}, '☕ Jogada extra: não conta.') : null));
    panel.querySelector('.sg-roll').focus({preventScroll: true});
  }
  function victory() {
    const best = ls.get(BEST, null);
    panel.replaceChildren(h('div', {class: 'sg-card win'},
      h('p', {class: 'sg-ck'}, '🚀 Release no ar!'),
      h('h2', {}, 'Você venceu o Supergame'),
      h('p', {}, `${s.turns} jogadas · ${s.stars} de 30 estrelas · ${s.points.toLocaleString('pt-BR')} pontos`),
      best ? h('p', {class: 'small'}, `Seu recorde: ${best.turns} jogadas`) : null,
      h('div', {class: 'sg-actions'}, h('button', {class: 'btn primary lg', type: 'button', onclick: restart}, icon('replay', 18), 'Nova partida'), h('a', {class: 'btn ghost lg', href: '#minigames'}, 'Outros jogos'))));
    if (!s.celebrated) { s.celebrated = true; save(); sfx('record'); confetti(f.stage); }
  }
  function restart() { s = fresh(); save(); busy = false; rerolled = false; face(1); msg.textContent = 'Nova partida. Boa sorte!'; drawBoard(); render(); }
  function confirmRestart(btn) {
    if (btn.dataset.sure) return restart();
    btn.dataset.sure = '1'; btn.textContent = 'Tem certeza? Toque de novo'; setTimeout(() => { if (btn.isConnected) { delete btn.dataset.sure; btn.textContent = 'Recomeçar'; } }, 4000);
  }
  function help() {
    const d = h('dialog', {class: 'tr-dialog sg-help', 'aria-label': 'Como jogar o Supergame'},
      h('h2', {}, 'Como jogar o Supergame'),
      h('ul', {class: 'gm-rules'},
        h('li', {}, 'Jogue o dado e ande pelas 40 casas. Os 10 desafios (🎯) são paradas obrigatórias: o peão para neles mesmo que o dado dê mais.'),
        h('li', {}, `Cada desafio é uma fase de um minigame: KaRoop (10 perguntas), Forca (5 palavras) ou Tepow Ran (10 portas). Passe com 80% de acerto. Perdeu? Tente de novo com outras perguntas.`),
        h('li', {}, 'Os desafios seguem os dias de aula, do Dia 1 em diante. O último, a Release, mistura todos os dias.'),
        h('li', {}, 'Ninguém volta para antes de um desafio vencido. Seu progresso fica salvo: pode sair e voltar.')),
      h('h3', {}, 'Casas especiais'),
      h('ul', {class: 'sg-legend'}, ['cafe', 'verde', 'sexta', 'review', 'bug', 'atalho', 'stop', 'final'].map(k => h('li', {}, h('span', {class: 'sg-ic'}, CELLS[k].ic), h('span', {}, h('strong', {}, CELLS[k].name), ': ', CELLS[k].desc)))),
      prefs(false),
      h('form', {method: 'dialog'}, h('button', {class: 'btn primary', style: {width: '100%'}}, 'Entendi')));
    d.addEventListener('close', () => d.remove()); f.root.append(d); d.showModal();
  }

  const restartBtn = h('button', {class: 'btn ghost sm', type: 'button'}, 'Recomeçar'); restartBtn.onclick = () => confirmRestart(restartBtn);
  root.append(h('h1', {class: 'sr-only'}, 'Supergame'),
    hud,
    h('div', {class: 'sg-main'}, h('div', {class: 'sg-boardwrap'}, board),
      h('div', {class: 'sg-side'}, die, msg, panel,
        h('div', {class: 'sg-tools'}, h('button', {class: 'btn ghost sm', type: 'button', onclick: help}, icon('help', 16), 'Como jogar'), restartBtn))));
  f.stage.replaceChildren(root);
  drawBoard();
  if (s.pending?.result) { const r = s.pending.result; applyResult(); if (r.passed) { sfx('win'); if (!reduced()) confetti(f.stage); } }
  if (!s.log.length && !s.turns) { msg.textContent = 'Jogue o dado para começar. Toque em “Como jogar” para ver as casas.'; if (!ls.get('guia-qa-supergame-visto', false)) { ls.set('guia-qa-supergame-visto', true); setTimeout(help, 300); } }
  else if (!msg.textContent) msg.textContent = s.log[0] || '';
  render();
  return f.root;
}

/** Resumo para a central de minigames. */
export function supergameSummary() {
  const s = ls.get(KEY, null), best = ls.get(BEST, null);
  return {cleared: s?.cleared || 0, done: !!s?.done, turns: s?.turns || 0, best: best?.turns || null};
}
