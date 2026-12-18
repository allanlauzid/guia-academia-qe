// Trilhas dos minigames: um mundo por dia de aula (Dia 1, Dia 2…), 10 fases liberadas em ordem e fases extras para platinar.
// As fases são fixas por jogo e por dia (embaralhamento com semente) e ficam da mais leve para a mais pesada.
// O progresso fica só neste navegador (localStorage). A Maratona é o jogo clássico com todas as aulas misturadas:
// só ela conta para recorde e ranking da turma, porque partidas de tamanhos diferentes não se comparam.
import {h, icon, reduced} from '../ui.mjs';
import {S} from '../store.mjs';
import {GAMES, pool, difficulty, loadMinigames, sfx, vibrate, bestOf, prefs, confetti} from './common.mjs';
import {shake} from './juice.mjs';

export const MAIN = 10;                                   // fases principais de cada trilha
export const SIZE = {karoop: 10, tepow: 10, forca: 5};    // itens por fase
export const need = n => Math.ceil(n * .8);               // para passar: 8 de 10, 4 de 5
const NOUN = {karoop: ['pergunta', 'perguntas'], tepow: ['porta', 'portas'], forca: ['palavra', 'palavras']};
export const noun = (game, n) => NOUN[game][n === 1 ? 0 : 1];
const KEY = 'guia-qa-mg-trilhas', LAST = 'guia-qa-mg-trilha-atual', SG = 'guia-qa-supergame';
const ls = {get(k, f) { try { const v = localStorage.getItem(k); return v === null ? f : JSON.parse(v); } catch { return f; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }};

/* ---------- Dias e itens ---------- */
export const days = () => S.lessons.slice().sort((a, b) => a.number - b.number).map(l => ({id: l.lesson_id, n: l.number, label: `Dia ${l.number}`, title: l.title}));
export const dayLabel = id => id === 'all' ? 'Todos os dias' : (days().find(d => d.id === id)?.label || id);
/** Itens de um jogo num dia: perguntas do KaRoop (até 5 alternativas), afirmações V/F das portas do Tepow Ran ou palavras da Forca. */
export async function itemsFor(game, lesson) {
  if (game === 'forca') return ((await loadMinigames()).forca || []).filter(w => lesson === 'all' || w.lesson === lesson);
  if (game === 'tepow') return pool({lesson, type: 'tf'});
  return pool({lesson}).filter(q => q.options.length <= 5);
}
/** Perguntas das moedas do Tepow Ran (alternativas): vêm do mesmo dia, mas não contam para a fase. */
export const coinsFor = lesson => pool({lesson, type: 'mc'}).filter(q => q.options.length <= 4);

const hash = s => { let x = 2166136261; for (const c of s) { x ^= c.codePointAt(0); x = Math.imul(x, 16777619); } return x >>> 0; };
function rng(seed) { let a = seed; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function seededShuffle(a, seed) { const r = rng(seed); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
/** Divide os itens em fases fixas. Sobra pequena (menos da metade de uma fase) entra na fase anterior. */
export function phasesOf(game, items, lesson) {
  const size = SIZE[game];
  const list = seededShuffle(items.slice().sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)), hash(game + ':' + lesson));
  const chunks = [];
  for (let i = 0; i < list.length; i += size) chunks.push(list.slice(i, i + size));
  if (chunks.length > 1 && chunks.at(-1).length < Math.ceil(size / 2)) chunks.at(-2).push(...chunks.pop());
  if (game === 'forca') return chunks;
  // dificuldade sobe ao longo da trilha (separadamente nas 10 principais e nas extras)
  const avg = c => c.reduce((s, q) => s + difficulty(q), 0) / c.length, by = (a, b) => avg(a) - avg(b);
  return [...chunks.slice(0, MAIN).sort(by), ...chunks.slice(MAIN).sort(by)];
}

/* ---------- Progresso (só neste navegador) ---------- */
const all = () => ls.get(KEY, {});
export function status(game, lesson, chunks) {
  const p = all()[game]?.[lesson] || {};
  const main = Math.min(MAIN, chunks.length), done = k => !!p[k];
  const range = n => Array.from({length: n}, (_, i) => i + 1);
  const passedMain = range(main).filter(done).length, passedAll = range(chunks.length).filter(done).length;
  return {main, total: chunks.length, passedMain, passedAll, done, starsOf: k => p[k]?.s || 0, bestOf: k => p[k]?.b || 0,
    stars: range(chunks.length).reduce((s, k) => s + (p[k]?.s || 0), 0),
    zerada: main > 0 && passedMain === main, platinada: chunks.length > 0 && passedAll === chunks.length,
    unlocked: k => k === 1 || done(k - 1)};
}
export const starsFor = (hits, total) => (hits < need(total) ? 0 : hits === total ? 3 : hits >= total - 1 ? 2 : 1);
function record(game, lesson, k, hits, total) {
  const a = all(); const g = a[game] || (a[game] = {}); const t = g[lesson] || (g[lesson] = {});
  const s = starsFor(hits, total), prev = t[k];
  if (s) t[k] = {s: Math.max(prev?.s || 0, s), b: Math.max(prev?.b || 0, hits)};
  ls.set(KEY, a);
  return {passed: s > 0, stars: s, first: s > 0 && !prev};
}
/** Resumo para a central: quantas trilhas zeradas e platinadas em cada jogo. */
export async function summary(game) {
  const ds = days(); let zer = 0, plat = 0;
  for (const d of ds) { const st = status(game, d.id, phasesOf(game, await itemsFor(game, d.id), d.id)); zer += st.zerada; plat += st.platinada; }
  return {days: ds.length, zer, plat};
}

/* ---------- Supergame: desafio vindo do tabuleiro ---------- */
export function sgChallenge(game) {
  if (!/\/supergame$/.test(decodeURIComponent(location.hash))) return null;
  const p = ls.get(SG, null)?.pending;
  return p && p.game === game && !p.result ? p : null;
}
function sgReport(res) { const s = ls.get(SG, null); if (!s?.pending) return; s.pending.result = res; ls.set(SG, s); }
export async function resolveItems(game, ids) { const m = new Map((await itemsFor(game, 'all')).map(x => [x.id, x])); return ids.map(id => m.get(id)).filter(Boolean); }

/* ---------- Mapa de trilhas (primeira tela de cada jogo) ---------- */
/**
 * @param f      moldura do jogo (gameFrame)
 * @param o      {rules, controls, timed, onPlay(items, ctx), onMaratona()}; ctx = {lesson, k, label, coins?}
 */
export function trailMap(f, game, o) {
  const g = GAMES[game], ds = days();
  let cur = ls.get(LAST, {})[game];
  if (cur !== 'maratona' && !ds.some(d => d.id === cur)) cur = ds[0]?.id || 'maratona';
  let sel = null, msg = '';
  const root = h('div', {class: 'tr'});
  f.stage.replaceChildren(root);
  f.slot.replaceChildren();
  const how = () => {
    const d = h('dialog', {class: 'tr-dialog', 'aria-label': 'Como jogar'},
      h('h2', {}, `Como jogar ${g.title}`), h('ul', {class: 'gm-rules'}, o.rules.map(r => h('li', {}, r))),
      o.controls ? h('p', {class: 'small'}, o.controls) : null,
      h('ul', {class: 'gm-rules tr-rules'},
        h('li', {}, `Cada dia de aula é uma trilha com ${MAIN} fases de ${SIZE[game]} ${noun(game, 2)}. Para passar, acerte ${need(SIZE[game])} de ${SIZE[game]}.`),
        h('li', {}, 'Passar libera a próxima fase. 1 a 3 estrelas pelo número de acertos.'),
        h('li', {}, 'Zerou as 10 fases? Liberam as fases extras. Passe em todas para platinar o dia: é ver todo o conteúdo daquele dia no jogo.'),
        h('li', {}, 'Maratona: todas as aulas misturadas. Só ela vale para recorde e ranking.')),
      h('form', {method: 'dialog'}, h('button', {class: 'btn primary', style: {width: '100%'}}, 'Entendi')));
    d.addEventListener('close', () => d.remove());
    f.root.append(d); d.showModal();
  };
  const pick = id => { cur = id; sel = null; msg = ''; const last = ls.get(LAST, {}); last[game] = id; ls.set(LAST, last); sfx('click'); render(); };
  async function render() {
    const tabs = h('div', {class: 'tr-worlds', role: 'group', 'aria-label': 'Escolha a trilha'});
    const sums = await Promise.all(ds.map(async d => status(game, d.id, phasesOf(game, await itemsFor(game, d.id), d.id))));
    ds.forEach((d, i) => tabs.append(h('button', {type: 'button', class: 'tr-world' + (cur === d.id ? ' on' : ''), 'aria-pressed': String(cur === d.id), onclick: () => pick(d.id)},
      h('span', {class: 'tr-wn'}, d.label), sums[i].platinada ? h('span', {class: 'tr-medal plat', title: 'Platinado'}, '💎') : sums[i].zerada ? h('span', {class: 'tr-medal', title: 'Zerado'}, '🏆') : h('span', {class: 'tr-wp'}, `${sums[i].passedMain}/${sums[i].main}`))));
    tabs.append(h('button', {type: 'button', class: 'tr-world mara' + (cur === 'maratona' ? ' on' : ''), 'aria-pressed': String(cur === 'maratona'), onclick: () => pick('maratona')}, h('span', {class: 'tr-wn'}, 'Maratona'), h('span', {class: 'tr-wp'}, '∞')));
    const head = h('div', {class: 'tr-head'}, h('div', {class: 'gm-logo tr-logo', 'aria-hidden': 'true'}, g.title), h('h1', {class: 'sr-only'}, `${g.title}: trilhas`),
      h('button', {class: 'btn ghost sm tr-how', type: 'button', onclick: how}, icon('help', 16), 'Como jogar'));
    const panel = h('section', {class: 'tr-panel', 'aria-live': 'polite'});
    if (cur === 'maratona') {
      panel.append(h('h2', {class: 'tr-title'}, 'Maratona'),
        h('p', {class: 'tr-meta'}, 'Todas as aulas misturadas, no formato clássico do jogo. Só a Maratona vale para recorde e ranking da turma.'),
        h('p', {class: 'tr-meta'}, icon('trophy', 16), ` Seu recorde: ${bestOf(game).toLocaleString('pt-BR')} pontos`),
        h('button', {class: 'btn primary lg tr-play', type: 'button', onclick: () => { sfx('click'); o.onMaratona(); }}, icon('play', 18), 'Jogar maratona'));
    } else {
      const d = ds.find(x => x.id === cur), items = await itemsFor(game, cur), chunks = phasesOf(game, items, cur), st = status(game, cur, chunks);
      if (!chunks.length) panel.append(h('p', {}, 'Ainda não há conteúdo deste dia para este jogo.'));
      else {
        if (sel === null || sel > st.total) { sel = 1; for (let k = 1; k <= st.total; k++) if (st.unlocked(k) && !st.done(k)) { sel = k; break; } }
        const node = k => {
          const done = st.done(k), open = st.unlocked(k), s = st.starsOf(k);
          const b = h('button', {type: 'button', class: 'tr-node' + (done ? ' done' : open ? ' open' : ' locked') + (k === sel ? ' sel' : '') + (k > MAIN ? ' xtra' : ''), 'aria-pressed': String(k === sel),
            'aria-label': `Fase ${k}: ${done ? `concluída, ${s} de 3 estrelas` : open ? 'liberada' : 'bloqueada'}`},
            h('span', {class: 'tr-n'}, open ? String(k) : '🔒'), done ? h('span', {class: 'tr-st', 'aria-hidden': 'true'}, '★'.repeat(s) + '☆'.repeat(3 - s)) : null);
          b.onclick = () => { if (!open) { msg = k > MAIN && !st.zerada ? 'As fases extras liberam quando você zera as 10 fases.' : `Passe a fase ${k - 1} para liberar esta.`; sfx('err'); vibrate(20); shake(b, .8); showGo(); return; } sel = k; msg = ''; sfx('click'); render(); };
          return b;
        };
        const path = h('ol', {class: 'tr-path', style: {'--rows': Math.ceil(st.main / 5)}});
        const pts = [], ptsDone = [];
        for (let k = 1; k <= st.main; k++) {
          const i = k - 1, row = Math.floor(i / 5), col = row % 2 ? 4 - (i % 5) : i % 5;
          path.append(h('li', {style: {gridRow: row + 1, gridColumn: col + 1}}, node(k)));
          pts.push(`${col * 100 + 50},${row * 100 + 50}`); if (st.done(k)) ptsDone.push(pts.at(-1));
        }
        const rows = Math.ceil(st.main / 5);
        const line = h('div', {class: 'tr-line', 'aria-hidden': 'true', html: `<svg viewBox="0 0 500 ${rows * 100}" preserveAspectRatio="none"><polyline points="${pts.join(' ')}" class="l0"/>${ptsDone.length > 1 ? `<polyline points="${ptsDone.join(' ')}" class="l1"/>` : ''}</svg>`});
        panel.append(h('div', {class: 'tr-info'},
          h('h2', {class: 'tr-title'}, `${d.label} · ${d.title}`),
          h('p', {class: 'tr-meta'}, `${st.passedMain} de ${st.main} fases · ${st.stars} ★ · ${items.length} ${noun(game, items.length)}`),
          st.platinada ? h('p', {class: 'tr-badge plat'}, '💎 Platinado: você passou por todo o conteúdo deste dia') : st.zerada ? h('p', {class: 'tr-badge'}, '🏆 Trilha zerada' + (st.total > st.main ? `: faltam ${st.total - st.passedAll} fases extras para platinar` : '')) : null),
          h('div', {class: 'tr-map'}, line, path));
        if (st.total > st.main) {
          const xs = h('div', {class: 'tr-xs'}); for (let k = st.main + 1; k <= st.total; k++) xs.append(node(k));
          panel.append(h('div', {class: 'tr-extra'}, h('h3', {}, st.zerada ? `Fases extras: ${st.passedAll - st.passedMain} de ${st.total - st.main}` : `Fases extras (${st.total - st.main}): liberam ao zerar`), xs));
        }
        const go = h('div', {class: 'tr-go'});
        panel.append(go);
        showGo = () => {
          const ch = chunks[sel - 1], s = st.starsOf(sel);
          go.replaceChildren(...[
            h('p', {class: 'tr-gi'}, h('strong', {}, `Fase ${sel}`), ` · ${ch.length} ${noun(game, ch.length)} · passe com ${need(ch.length)}`, s ? h('span', {class: 'tr-gs'}, ` · melhor: ${'★'.repeat(s)}`) : null),
            msg ? h('p', {class: 'tr-msg', role: 'status'}, msg) : null,
            h('button', {class: 'btn primary lg tr-play', type: 'button', onclick: () => { sfx('click'); o.onPlay(ch, {lesson: cur, k: sel, label: d.label, coins: game === 'tepow' ? coinsFor(cur) : null}); }}, icon('play', 18), st.done(sel) ? `Jogar de novo a fase ${sel}` : `Jogar fase ${sel}`)].filter(Boolean));
        };
        showGo();
      }
    }
    root.replaceChildren(head, tabs, panel, prefs(o.timed !== false));
    root.querySelector('.tr-play')?.focus({preventScroll: true});
  }
  let showGo = () => {};
  render();
}

/* ---------- Resultado da fase ---------- */
/**
 * ctx {lesson, k, label} (trilha) ou {sg} (desafio do Supergame).
 * o {hits, total, score, completed, extra, practice, onPlay(items, ctx), onMap()}
 */
export async function phaseResult(f, game, ctx, o) {
  const g = GAMES[game], total = o.total, n = need(total);
  const completed = o.completed !== false;
  const hits = o.hits, s = completed ? starsFor(hits, total) : 0, passed = s > 0;
  let rec = {passed, stars: s, first: false}, before = null, after = null, chunks = null;
  if (ctx.sg) sgReport({passed, hits, total, stars: s, score: o.score || 0});
  else {
    chunks = phasesOf(game, await itemsFor(game, ctx.lesson), ctx.lesson);
    before = status(game, ctx.lesson, chunks);
    rec = completed ? record(game, ctx.lesson, ctx.k, hits, total) : rec;
    after = status(game, ctx.lesson, chunks);
  }
  const zerou = after && !before.zerada && after.zerada, platinou = after && !before.platinada && after.platinada;
  const stars = h('div', {class: 'res-stars', role: 'img', 'aria-label': `${s} de 3 estrelas`}, [0, 1, 2].map(i => h('span', {class: 'res-star' + (i < s ? ' on' : ''), html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9z"/></svg>'})));
  const nextK = ctx.k + 1, hasNext = !ctx.sg && passed && chunks && nextK <= chunks.length;
  const actions = h('div', {class: 'res-actions'});
  if (ctx.sg) actions.append(h('a', {class: 'btn primary lg', href: '#minigames/supergame'}, icon('back', 18), 'Voltar ao tabuleiro'));
  else {
    if (hasNext) actions.append(h('button', {class: 'btn primary lg', type: 'button', onclick: () => { sfx('click'); o.onPlay(chunks[nextK - 1], {...ctx, k: nextK}); }}, 'Próxima fase', icon('chevron', 18)));
    actions.append(h('button', {class: 'btn ' + (hasNext ? 'ghost' : 'primary') + ' lg', type: 'button', onclick: () => { sfx('click'); o.onPlay(chunks[ctx.k - 1], ctx); }}, icon('replay', 18), passed ? 'Repetir fase' : 'Tentar de novo'),
      h('button', {class: 'btn ghost lg', type: 'button', onclick: () => { sfx('click'); o.onMap(); }}, icon('map', 18), 'Mapa'));
  }
  const card = h('section', {class: 'res-card', role: 'dialog', 'aria-label': 'Resultado da fase'},
    h('div', {class: 'res-main'},
      h('p', {class: 'res-kicker'}, ctx.sg ? `${g.title} · Desafio do Supergame` : `${g.title} · ${ctx.label} · Fase ${ctx.k}`),
      stars,
      h('h2', {class: 'res-head'}, !completed ? 'Acabaram as vidas' : s === 3 ? 'Perfeito!' : passed ? (ctx.sg ? 'Desafio vencido!' : 'Fase concluída!') : 'Quase lá!'),
      h('strong', {class: 'res-score'}, `${hits}/${total}`),
      h('p', {class: 'res-unit'}, `${noun(game, 2)} certas · precisava de ${n}`),
      zerou ? h('p', {class: 'tr-badge big'}, `🏆 ${ctx.label} zerado!` + (after.total > after.main ? ' As fases extras foram liberadas.' : '')) : null,
      platinou ? h('p', {class: 'tr-badge big plat'}, `💎 ${ctx.label} platinado: todo o conteúdo do dia!`) : null,
      o.practice ? h('p', {class: 'res-best muted'}, 'Sem tempo (treino): conta para a trilha, não para recorde.') : null),
    h('div', {class: 'res-side'},
      h('ul', {class: 'res-stats'}, h('li', {}, h('strong', {}, (o.score || 0).toLocaleString('pt-BR')), h('span', {}, 'pontos')), ...(o.stats || []).map(x => h('li', {}, h('strong', {}, String(x.value)), h('span', {}, x.label)))),
      o.extra || null, actions));
  f.slot.replaceChildren();
  f.stage.replaceChildren(h('div', {class: 'res-wrap'}, card));
  [...stars.children].forEach((st, i) => { if (i >= s || reduced()) return; st.classList.add('wait'); setTimeout(() => { st.classList.remove('wait'); st.classList.add('pop'); sfx('star', {pitch: 1 + i * .12}); }, 420 + i * 260); });
  if (passed) { setTimeout(() => sfx(zerou || platinou ? 'record' : 'win'), 420 + s * 260); confetti(f.stage); } else setTimeout(() => sfx('lose'), 300);
  card.querySelector('.btn.primary')?.focus({preventScroll: true});
}
