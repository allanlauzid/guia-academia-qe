// KaRoop: quiz-relâmpago solo. Trilhas por dia (fases de 10 perguntas) e Maratona (5 perguntas de todas as aulas, no máximo 2 difíceis
// e 3 médias). 30 s cada; quanto mais rápido o acerto, mais pontos.
import {h, icon, reduced} from '../ui.mjs';
import {S} from '../store.mjs';
import {GAMES, gameFrame, isUntimed, countdown, showResults, pool, difficulty, isTF, shuffle, shuffled, recordAttempt, conceptOf, sfx, vibrate, enterFs, touchFirst, statement} from './common.mjs';
import {flyText, burst, shake, rollTo} from './juice.mjs';
import {trailMap, phaseResult, sgChallenge, resolveItems} from './trails.mjs';

const ROUND = 5, TIME = 30;
const LETTERS = 'ABCDE';
const SHAPES = ['▲', '◆', '●', '■', '★'];

/** Sorteia 5 questões: até 2 difíceis, até 3 médias, o resto fácil; mistura V/F e múltipla escolha quando houver. */
export function pickRound(list, n = ROUND) {
  const by = {1: shuffle(list.filter(q => difficulty(q) === 1)), 2: shuffle(list.filter(q => difficulty(q) === 2)), 3: shuffle(list.filter(q => difficulty(q) >= 3))};
  const hard = Math.min(by[3].length, 1 + (Math.random() < .5 ? 1 : 0));
  const med = Math.min(by[2].length, 1 + Math.floor(Math.random() * 3), n - hard);
  let out = [...by[3].slice(0, hard), ...by[2].slice(0, med)];
  const rest = by[1].filter(q => !out.includes(q));
  out.push(...rest.slice(0, n - out.length));
  if (out.length < n) out.push(...shuffle(list.filter(q => !out.includes(q) && difficulty(q) < 3)).slice(0, n - out.length));
  // garante pelo menos um V/F e uma múltipla escolha quando o banco tiver os dois tipos
  const tf = list.filter(isTF), mc = list.filter(q => !isTF(q));
  if (tf.length && !out.some(isTF)) { const i = out.findIndex(q => difficulty(q) === 1) ; const cand = tf.find(q => !out.includes(q) && difficulty(q) <= difficulty(out[Math.max(0, i)])); if (cand) out[Math.max(0, i)] = cand; }
  if (mc.length && out.every(isTF)) { const cand = mc.find(q => difficulty(q) === 1 && !out.includes(q)); if (cand) out[out.length - 1] = cand; }
  return shuffle(out.slice(0, n));
}
export const pointsFor = (secs, streak) => Math.round(1000 * (1 - (Math.min(secs, TIME) / TIME) / 2)) + Math.min(300, Math.max(0, streak - 1) * 100);

export function viewKaRoop() {
  const game = GAMES.karoop;
  let timer = null, paused = false;
  const sg = sgChallenge('karoop');
  const f = gameFrame(game, {onPause: () => { paused = true; }, onResume: () => { paused = false; }, exitHref: sg ? '#minigames/supergame' : '#minigames'});
  const RULES = ['Perguntas de múltipla escolha e de verdadeiro ou falso: 10 por fase; 5 na Maratona.', '30 segundos para cada uma. Acertar rápido vale até 1.000 pontos.', 'Acertos seguidos dão bônus. Errar ou deixar o tempo acabar vale zero.', 'Depois de cada resposta, leia a explicação: é aí que você aprende.'];
  const CONTROLS = touchFirst() ? 'Toque na alternativa.' : 'Teclado: 1 a 4 ou A a D; V ou F; Enter para continuar.';
  const showMap = () => trailMap(f, 'karoop', {rules: RULES, controls: CONTROLS, onPlay: go, onMaratona: () => go(null, null)});
  function go(items, ctx) { if (touchFirst()) enterFs(); countdown(f.stage, () => play(items, ctx)); }

  function play(items, ctx) {
    const list = (items ? shuffle(items.slice()) : pickRound(pool({lesson: 'all'}).filter(q => q.options.length <= 5))).map(shuffled);
    const N = list.length;
    let i = 0, score = 0, streak = 0, best = 0, hits = 0; const t0 = Date.now(); const times = []; const free = isUntimed();
    const dots = h('ol', {class: 'kr-dots', 'aria-label': 'Progresso'}, list.map(() => h('li')));
    const scoreEl = h('span', {class: 'kr-score', 'aria-live': 'polite'}, '0');
    f.slot.replaceChildren(h('span', {class: 'kr-pts'}, icon('trophy', 16), scoreEl));
    const next = () => {
      clearInterval(timer);
      const q = list[i]; if (!q) return finish();
      const tf = isTF(q);
      // cronômetro em anel: o número no centro e o arco que esvazia
      const left = h('span', {class: 'kr-secs', role: 'progressbar', 'aria-label': 'Segundos restantes', 'aria-valuemin': 0, 'aria-valuemax': TIME, style: {'--p': 1}}, h('b', {}, String(TIME)));
      const opts = h('div', {class: 'kr-opts' + (tf ? ' tf' : ''), role: 'group', 'aria-label': 'Alternativas'});
      const fb = h('div', {class: 'kr-fb', 'aria-live': 'polite'});
      const card = h('div', {class: 'kr-q'},
        h('div', {class: 'kr-top'}, dots, h('span', {class: 'kr-diff d' + difficulty(q)}, ['', 'Fácil', 'Média', 'Difícil'][Math.min(3, difficulty(q))]), free ? h('span', {class: 'kr-diff'}, 'Sem tempo') : left),
        h('h2', {class: 'kr-text'}, tf ? statement(q) : q.question), fb, opts);
      dots.children[i].classList.add('now');
      q.options.forEach((o, j) => opts.append(h('button', {type: 'button', class: `kr-opt c${j}`, 'data-k': tf ? (j ? 'F' : 'V') : LETTERS[j], onclick: () => answer(j)},
        h('span', {class: 'kr-k', 'aria-hidden': 'true'}, tf ? (j ? '✗' : '✓') : SHAPES[j]), h('span', {class: 'kr-l'}, tf ? o : `${LETTERS[j]}. ${o}`))));
      f.stage.replaceChildren(card);
      const started = performance.now(); let elapsed = 0, last = started, done = false;
      timer = setInterval(() => {
        const now = performance.now(); if (!paused) elapsed += (now - last) / 1000; last = now;
        if (free) return;
        const rem = Math.max(0, TIME - elapsed);
        left.firstChild.textContent = String(Math.ceil(rem)); left.style.setProperty('--p', (rem / TIME).toFixed(3)); left.setAttribute('aria-valuenow', Math.ceil(rem));
        left.classList.toggle('low', rem <= 5);
        if (rem <= 5 && Math.ceil(rem) !== Math.ceil(rem + .1)) sfx('tick');
        if (rem <= 0) answer(-1);
      }, 100);
      const keys = e => {
        if (done) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fb.querySelector('button')?.click(); } return; }
        const k = e.key.toUpperCase(); let j = -1;
        if (tf) j = k === 'V' || k === '1' ? 0 : k === 'F' || k === '2' ? 1 : -1;
        else { j = '12345'.indexOf(k); if (j < 0) j = LETTERS.indexOf(k); }
        if (j >= 0 && j < q.options.length) { e.preventDefault(); answer(j); }
      };
      document.addEventListener('keydown', keys);
      addEventListener('hashchange', () => { document.removeEventListener('keydown', keys); clearInterval(timer); }, {once: true});
      function answer(j) {
        if (done) return; done = true; clearInterval(timer);
        const secs = Math.min(TIME, elapsed); times.push(secs);
        const ok = j === q.correct_index; const btns = [...opts.children]; opts.classList.add('answered');
        btns.forEach((b, k) => { b.disabled = true; const mark = b.querySelector('.kr-k'); if (k === q.correct_index) { b.classList.add('right'); mark.textContent = '✓'; } else if (k === j) { b.classList.add('wrong'); mark.textContent = '✗'; } else b.classList.add('dim'); });
        let pts = 0;
        const before = score;
        if (ok) {
          streak++; hits++; best = Math.max(best, streak); pts = pointsFor(secs, streak); score += pts;
          sfx('ok', {pitch: 1 + Math.min(4, streak - 1) * .07}); if (streak > 1) setTimeout(() => sfx('streak', {pitch: 1 + Math.min(4, streak - 2) * .07}), 160); vibrate(30);
          const btn = btns[j]; burst(btn, {colors: ['#FDE047', '#34D399', '#fff', '#A78BFA'], count: 16});
          flyText(btn, scoreEl.parentElement, `+${pts}`).then(() => rollTo(scoreEl, score, {from: before}));
        } else { streak = 0; sfx('err'); vibrate([40, 40, 40]); shake(f.stage, 1.2); }
        dots.children[i].classList.remove('now'); dots.children[i].classList.add(ok ? 'ok' : 'no');
        if (!ok) scoreEl.textContent = score.toLocaleString('pt-BR');
        recordAttempt(q, j);
        const c = conceptOf(q);
        fb.append(h('div', {class: 'kr-fbox ' + (ok ? 'ok' : 'no')},
          h('div', {class: 'kr-verdict'}, h('strong', {}, ok ? 'Acertou!' : j < 0 ? 'Tempo esgotado.' : 'Não foi dessa vez.'), ok ? h('span', {class: 'kr-plus'}, `+${pts}`) : null, ok && streak > 1 ? h('span', {class: 'kr-streak'}, `${streak} seguidas`) : null),
          h('p', {}, q.explanation),
          h('div', {class: 'row'}, c ? h('span', {class: 'muted small'}, `Conceito: ${c.pt}`) : null, h('span', {class: 'spacer'}),
            h('button', {class: 'btn primary', type: 'button', onclick: () => { document.removeEventListener('keydown', keys); i++; next(); }}, i + 1 < list.length ? 'Próxima' : 'Ver pontuação', icon('chevron', 16)))));
        if (!reduced()) fb.firstChild.animate([{opacity: 0, transform: 'translateY(10px)'}, {opacity: 1, transform: 'none'}], {duration: 260, easing: 'cubic-bezier(.16,1,.3,1)'});
        fb.querySelector('button').focus({preventScroll: true});
        fb.scrollIntoView({block: 'nearest', behavior: reduced() ? 'auto' : 'smooth'});
      }
    };
    const finish = () => {
      f.slot.replaceChildren();
      const avg = times.length ? (times.reduce((a, b) => a + b, 0) / times.length) : 0;
      const stats = [{label: 'Melhor sequência', value: best}, {label: 'Tempo médio', value: `${avg.toFixed(1).replace('.', ',')} s`}];
      if (ctx) return phaseResult(f, 'karoop', ctx, {hits, total: N, score, practice: free, stats, onPlay: go, onMap: showMap});
      showResults(f.stage, {game: 'karoop', practice: free, score, hits, ratio: hits / N, duration: (Date.now() - t0) / 1000,
        headline: hits === N ? 'Gabaritou!' : hits >= 3 ? 'Mandou bem!' : 'Bora mais uma?',
        stats: [{label: 'Acertos', value: `${hits} de ${N}`}, ...stats],
        onReplay: () => countdown(f.stage, () => play(null, null))});
      f.stage.querySelector('.res-actions')?.append(h('button', {class: 'btn ghost lg', type: 'button', onclick: showMap}, icon('map', 18), 'Trilhas'));
    };
    next();
  }
  if (sg) resolveItems('karoop', sg.ids).then(items => go(items, {sg: true}));
  else showMap();
  return f.root;
}
