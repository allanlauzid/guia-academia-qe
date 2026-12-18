// Forca: trilhas por dia (fases de 5 palavras) e Maratona (5 palavras de todas as aulas), com termos das aulas, três dicas, ajudas e o boneco da Sala de Estudo (em roxo).
// Cada rodada começa com 1.000 pontos: erros, tempo, dicas extras e ajudas descontam. 45 s por tentativa; se o tempo acabar, conta como erro.
import {h, icon, reduced, norm} from '../ui.mjs';
import {GAMES, gameFrame, isUntimed, showResults, loadMinigames, shuffle, sfx, vibrate, enterFs, touchFirst} from './common.mjs';
import {POSES, PIECE_ORDER} from './forca-poses.mjs';
import {flyText, rollTo, shake, burst} from './juice.mjs';
import {trailMap, phaseResult, sgChallenge, resolveItems} from './trails.mjs';

const ROUNDS = 5, MAX_ERR = 6, TURN = 45;
const COST = {error: 120, second: 2, hint: 50, aid: 100, elim: 50};
const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
const VOWELS = new Set('AEIOU');
const PURPLE = '#6236A8';
const base = ch => norm(ch).toUpperCase();
const isLetter = ch => /[A-Z]/.test(base(ch));

let gsapReady = null;
function loadGsap() {
  if (window.gsap) return Promise.resolve(window.gsap);
  return gsapReady || (gsapReady = new Promise(res => { const s = document.createElement('script'); s.src = 'assets/vendor/gsap.min.js'; s.onload = () => res(window.gsap || null); s.onerror = () => res(null); document.head.append(s); }));
}

function poseSvg(pose) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', pose.viewBox.join(' ')); svg.setAttribute('class', 'fc-svg'); svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Forca com o boneco');
  const parts = {};
  const add = (html, attrs) => { const g = document.createElementNS(NS, 'g'); for (const [k, v] of Object.entries(attrs)) g.setAttribute(k, v); g.innerHTML = html; svg.append(g); return g; };
  add(pose.gallows, {fill: 'none', stroke: '#8B5A2B', 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', class: 'fc-gallows'});
  if (pose.rope) add(pose.rope, {fill: 'none', stroke: '#C19A6B', 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', class: 'fc-rope'});
  const fig = document.createElementNS(NS, 'g'); fig.setAttribute('class', 'fc-fig'); svg.append(fig);
  for (const k of PIECE_ORDER) { const g = document.createElementNS(NS, 'g'); g.setAttribute('fill', PURPLE); g.setAttribute('class', 'fc-piece'); g.dataset.k = k; g.innerHTML = pose.pieces[k] || ''; g.style.opacity = '0'; fig.append(g); parts[k] = g; }
  return {svg, parts, fig};
}

export function viewForca() {
  const game = GAMES.forca;
  let paused = false, timer = null;
  const sg = sgChallenge('forca');
  const f = gameFrame(game, {landscape: true, onPause: () => { paused = true; }, onResume: () => { paused = false; }, exitHref: sg ? '#minigames/supergame' : '#minigames'});
  let words = [], round = 0, total = 0, results = [], phase = null; // phase = {items, ctx}: fase de trilha ou desafio do Supergame
  let t0 = Date.now();

  async function begin() {
    const [mg] = await Promise.all([loadMinigames(), loadGsap()]);
    words = phase ? shuffle(phase.items.slice()) : shuffle([...(mg.forca || [])]).slice(0, ROUNDS);
    t0 = Date.now();
    if (!words.length) { f.stage.replaceChildren(h('p', {}, 'Banco de palavras indisponível.')); return; }
    round = 0; total = 0; results = []; playRound();
  }

  function playRound() {
    const w = words[round]; if (!w) return finish();
    const pose = POSES[Math.floor(Math.random() * POSES.length)];
    const {svg, parts, fig} = poseSvg(pose);
    const order = pose.order || PIECE_ORDER; // a primeira peça é a que segura na forca, para o boneco nunca aparecer solto no ar
    const letters = [...w.palavra];
    const target = new Set(letters.filter(isLetter).map(base));
    const guessed = new Set(), wrong = new Set();
    let errors = 0, hintIdx = 0, aidUsed = false, elimLeft = 3, deductions = 0, elapsed = 0, turn = TURN, over = false;
    const shownPieces = [];
    // cada palavra fica num grupo que não quebra no meio; espaços separam os grupos
    const slot = ch => isLetter(ch) ? h('span', {class: 'fc-slot', 'data-b': base(ch)}, h('i', {}, ch)) : h('span', {class: 'fc-sep'}, ch);
    const longest = Math.max(...w.palavra.split(' ').map(p => p.length));
    const slots = h('div', {class: 'fc-word', 'aria-label': 'Palavra', style: `--n:${longest}`}, w.palavra.split(' ').map(part => h('span', {class: 'fc-wgrp'}, [...part].map(slot))));
    const hintText = h('p', {class: 'fc-hint-t'}, w.dicas[0]);
    const hintBtn = h('button', {class: 'fc-mini hint', type: 'button', title: `Mostrar outra dica (−${COST.hint} pontos)`}, '+1 dica ', h('b', {}, String(w.dicas.length - 1)));
    const elimBtn = h('button', {class: 'fc-mini', type: 'button', title: `Some com uma letra errada (−${COST.elim} pontos)`}, 'Eliminar letra ', h('b', {}, `×${elimLeft}`));
    const aidBtn = h('button', {class: 'fc-mini aid', type: 'button'}, icon('bulb', 16), 'Ajudas');
    const ptsEl = h('strong', {class: 'fc-pts'}, '1.000');
    const errEl = h('span', {class: 'fc-err'}, `0/${MAX_ERR} erros`);
    const tbar = h('div', {class: 'fc-timer', role: 'progressbar', 'aria-label': 'Tempo para a próxima letra', 'aria-valuemax': TURN}, h('span'));
    const tsec = h('span', {class: 'fc-tsec'}, `${TURN}s`);
    if (isUntimed()) { tbar.hidden = true; tsec.textContent = 'Sem tempo'; }
    const msg = h('p', {class: 'fc-msg', 'aria-live': 'polite'});
    const kb = h('div', {class: 'fc-kb', role: 'group', 'aria-label': 'Teclado'}, ROWS.map(r => h('div', {class: 'fc-row'}, [...r].map(L => h('button', {type: 'button', class: 'fc-key', 'data-l': L, onclick: () => guess(L)}, L)))));
    const panel = h('div', {class: 'fc-panel'},
      h('div', {class: 'fc-top'}, h('span', {class: 'fc-round'}, `Palavra ${round + 1} de ${words.length}`), h('span', {class: 'fc-theme'}, w.tema), h('span', {class: 'spacer'}), errEl, ptsEl),
      h('div', {class: 'fc-hint'}, h('span', {class: 'fc-hint-l'}, 'Dica'), hintText),
      h('div', {class: 'fc-tools'}, hintBtn, elimBtn, aidBtn),
      slots, h('div', {class: 'fc-tline'}, tbar, tsec), msg, kb);
    const art = h('div', {class: 'fc-art'}, svg, h('p', {class: 'fc-pose muted small'}, `Pose desta rodada: ${pose.name}`));
    f.stage.replaceChildren(h('div', {class: 'fc-game'}, art, panel));
    f.slot.replaceChildren(h('span', {class: 'kr-pts'}, icon('trophy', 16), h('span', {class: 'fc-total'}, total.toLocaleString('pt-BR'))));
    const G = window.gsap;
    if (G && !reduced()) G.from(svg.querySelectorAll('.fc-gallows,.fc-rope'), {opacity: 0, y: 14, duration: .5, stagger: .08, ease: 'power2.out'});

    const roundScore = () => Math.max(0, Math.round(1000 - errors * COST.error - elapsed * COST.second - deductions));
    const paint = () => { ptsEl.textContent = roundScore().toLocaleString('pt-BR'); errEl.textContent = `${errors}/${MAX_ERR} erros`; errEl.classList.toggle('warn', errors >= 4); hintBtn.disabled = hintIdx >= w.dicas.length - 1 || over; elimBtn.lastChild.textContent = `×${elimLeft}`; hintBtn.lastChild.textContent = String(Math.max(0, w.dicas.length - 1 - hintIdx)); elimBtn.disabled = !elimLeft || over || !wrongCandidates().length; aidBtn.disabled = aidUsed || over; };
    const wrongCandidates = () => ROWS.join('').split('').filter(L => !target.has(L) && !guessed.has(L) && !wrong.has(L) && !kb.querySelector(`[data-l="${L}"]`).classList.contains('gone'));
    const hiddenLetters = () => [...target].filter(L => !guessed.has(L));

    function showPiece() {
      const k = order[errors - 1]; const g = parts[k]; shownPieces.push(k);
      if (G && !reduced()) G.fromTo(g, {opacity: 0, y: -60, scale: .4, rotation: -25, transformOrigin: '50% 50%'}, {opacity: 1, y: 0, scale: 1, rotation: 0, duration: .6, ease: 'back.out(2)'});
      else g.style.opacity = '1';
    }
    function hidePiece() {
      const k = shownPieces.pop(); if (!k) return; const g = parts[k];
      if (G && !reduced()) G.to(g, {opacity: 0, y: -50, scale: .5, duration: .45, ease: 'power2.in'}); else g.style.opacity = '0';
    }
    function reveal(L) {
      // cada letra vira como uma peça; o som sobe de tom a cada letra revelada
      slots.querySelectorAll(`.fc-slot[data-b="${L}"]`).forEach((s, i) => {
        s.classList.add('on');
        if (G && !reduced()) { G.fromTo(s, {rotationY: 90}, {rotationY: 0, duration: .45, delay: i * .09, ease: 'back.out(2)'}); G.fromTo(s.firstChild, {scale: .4}, {scale: 1, duration: .4, delay: i * .09 + .1, ease: 'back.out(2.5)'}); }
        setTimeout(() => sfx('flip', {pitch: 1 + i * .1}), i * 90);
      });
    }
    function resetTurn() { turn = TURN; }
    function guess(L) {
      if (over || paused || guessed.has(L) || wrong.has(L)) return;
      const key = kb.querySelector(`[data-l="${L}"]`);
      if (target.has(L)) { guessed.add(L); key.classList.add('ok'); reveal(L); sfx('ok'); msg.textContent = `Tem ${L}!`; vibrate(15); if (G && !reduced()) G.fromTo(fig, {y: 0}, {y: -10, duration: .14, yoyo: true, repeat: 1, ease: 'power2.out'}); }
      else { wrong.add(L); key.classList.add('no'); errors++; showPiece(); sfx('piece'); vibrate([30, 30, 30]); shake(art, 1); if (G && !reduced()) G.fromTo(fig, {x: -6}, {x: 0, duration: .6, ease: 'elastic.out(1,.3)'}); msg.textContent = `Não tem ${L}. ${MAX_ERR - errors} ${MAX_ERR - errors === 1 ? 'chance' : 'chances'}.`; }
      key.disabled = true; resetTurn(); paint(); check();
    }
    function timeout() { errors++; showPiece(); sfx('piece'); shake(art, 1); msg.textContent = 'O tempo acabou: contou como erro.'; resetTurn(); paint(); check(); }
    function check() {
      if (!hiddenLetters().length) return end(true);
      if (errors >= MAX_ERR) return end(false);
    }
    function end(won) {
      over = true; clearInterval(timer); document.removeEventListener('keydown', onKey);
      kb.querySelectorAll('button').forEach(b => b.disabled = true);
      slots.querySelectorAll('.fc-slot:not(.on)').forEach(s => s.classList.add('miss', 'on'));
      const pts = won ? roundScore() : 0; const before = total; total += pts; ptsEl.textContent = pts.toLocaleString('pt-BR');
      results.push({word: w.palavra, won, pts, errors, aid: aidUsed});
      if (won) { sfx('win'); burst(slots, {count: 22, spread: 140}); if (G && !reduced()) G.to(fig, {y: -18, duration: .25, yoyo: true, repeat: 3, ease: 'power1.out'}); slots.classList.add('won'); }
      else { sfx('lose'); if (G && !reduced()) { PIECE_ORDER.forEach(k => { if (!shownPieces.includes(k)) G.to(parts[k], {opacity: 1, duration: .3}); }); G.fromTo(fig, {rotation: -6, transformOrigin: '50% 0%'}, {rotation: 6, duration: .7, yoyo: true, repeat: 3, ease: 'sine.inOut'}); } else PIECE_ORDER.forEach(k => parts[k].style.opacity = '1'); }
      const totalEl = f.slot.querySelector('.fc-total');
      if (won && pts > 0) flyText(ptsEl, totalEl.parentElement, `+${pts.toLocaleString('pt-BR')}`).then(() => rollTo(totalEl, total, {from: before})); else totalEl.textContent = total.toLocaleString('pt-BR');
      const last = round + 1 >= words.length;
      panel.querySelector('.fc-tools').hidden = true;
      kb.replaceWith(h('div', {class: 'fc-end ' + (won ? 'ok' : 'no')},
        h('p', {}, h('strong', {}, won ? `Acertou! +${pts.toLocaleString('pt-BR')} pontos` : 'Não foi dessa vez: 0 ponto nesta palavra.'), ' A palavra era ', h('b', {}, w.palavra), '.'),
        h('button', {class: 'btn primary lg', type: 'button', onclick: () => { round++; playRound(); }}, last ? 'Ver pontuação' : 'Próxima palavra', icon('chevron', 16))));
      panel.querySelector('.fc-end button').focus({preventScroll: true});
      tbar.parentElement.hidden = true;
    }
    hintBtn.onclick = () => { if (hintIdx >= w.dicas.length - 1) return; hintIdx++; deductions += COST.hint; hintText.textContent = w.dicas[hintIdx]; if (G && !reduced()) G.from(hintText, {opacity: 0, x: 12, duration: .3}); sfx('click'); paint(); };
    elimBtn.onclick = () => { const c = wrongCandidates(); if (!c.length || !elimLeft) return; elimLeft--; deductions += COST.elim; const L = c[Math.floor(Math.random() * c.length)]; const k = kb.querySelector(`[data-l="${L}"]`); k.classList.add('gone'); k.disabled = true; msg.textContent = `A letra ${L} não está na palavra.`; sfx('click'); paint(); };
    aidBtn.onclick = () => openAids();
    function openAids() {
      if (aidUsed || over) return;
      paused = true;
      const lettersLeft = hiddenLetters(); const first = base(letters.find(isLetter));
      const vow = letters.filter(ch => isLetter(ch) && VOWELS.has(base(ch))).length, cons = letters.filter(ch => isLetter(ch) && !VOWELS.has(base(ch))).length;
      const lastChance = errors === MAX_ERR - 1;
      const d = h('dialog', {class: 'dlg fc-aids', 'aria-label': 'Escolha uma ajuda'});
      const opt = (ic, title, desc, disabled, run) => h('button', {class: 'fc-aid', type: 'button', disabled, onclick: () => { d.close(); aidUsed = true; deductions += COST.aid; run(); paint(); sfx('bonus'); }}, h('span', {class: 'fc-aid-ic', 'aria-hidden': 'true'}, ic), h('strong', {}, title), h('small', {}, desc));
      d.append(h('h2', {}, 'Escolha uma ajuda'), h('p', {class: 'muted small'}, `Só uma ajuda por palavra. Cada uma custa ${COST.aid} pontos.`),
        h('div', {class: 'fc-aid-grid'},
          opt('🔤', 'Revelar uma letra', 'Mostra uma das letras que faltam.', !lettersLeft.length, () => { const L = lettersLeft[Math.floor(Math.random() * lettersLeft.length)]; guessed.add(L); kb.querySelector(`[data-l="${L}"]`)?.classList.add('ok'); reveal(L); msg.textContent = `Ajuda: a palavra tem ${L}.`; check(); }),
          opt('🩹', 'Perdoar um erro', 'Desfaz um erro e tira um membro do boneco.', errors === 0, () => { errors--; hidePiece(); msg.textContent = 'Ajuda: um erro foi perdoado.'; }),
          opt('🅰️', 'Quantas vogais', 'Mostra quantas vogais a palavra tem.', false, () => { msg.textContent = `Ajuda: a palavra tem ${vow} ${vow === 1 ? 'vogal' : 'vogais'}.`; }),
          opt('🔢', 'Quantas consoantes', 'Mostra quantas consoantes a palavra tem.', false, () => { msg.textContent = `Ajuda: a palavra tem ${cons} ${cons === 1 ? 'consoante' : 'consoantes'}.`; }),
          opt('1️⃣', 'Primeira letra', 'Revela a primeira letra.', guessed.has(first), () => { guessed.add(first); kb.querySelector(`[data-l="${first}"]`)?.classList.add('ok'); reveal(first); msg.textContent = `Ajuda: a primeira letra é ${first}.`; check(); }),
          opt('✂️', 'Remover metade das erradas', 'Só na última chance: some com metade das letras erradas do teclado.', !lastChance, () => { const c = shuffle(wrongCandidates()); c.slice(0, Math.ceil(c.length / 2)).forEach(L => { const k = kb.querySelector(`[data-l="${L}"]`); k.classList.add('gone'); k.disabled = true; }); msg.textContent = 'Ajuda: metade das letras erradas sumiu.'; })),
        h('form', {method: 'dialog'}, h('button', {class: 'btn ghost', style: {width: '100%'}}, 'Voltar sem ajuda')));
      d.addEventListener('close', () => { d.remove(); paused = false; resetTurn(); });
      f.root.append(d); d.showModal();
    }
    const onKey = e => {
      if (over || paused || e.ctrlKey || e.metaKey || e.altKey) return;
      const L = base(e.key); if (/^[A-Z]$/.test(L)) { e.preventDefault(); guess(L); }
    };
    document.addEventListener('keydown', onKey);
    addEventListener('hashchange', () => { document.removeEventListener('keydown', onKey); clearInterval(timer); }, {once: true});
    let lastT = performance.now();
    timer = setInterval(() => {
      const now = performance.now(), dt = (now - lastT) / 1000; lastT = now;
      if (paused || over || f.needsRotate()) return;
      elapsed += dt; if (!isUntimed()) turn -= dt;
      tbar.firstChild.style.transform = `scaleX(${Math.max(0, turn) / TURN})`; if (!isUntimed()) tsec.textContent = `${Math.max(0, Math.ceil(turn))}s`; tbar.classList.toggle('low', turn <= 10);
      if (turn <= 5 && Math.ceil(turn) !== Math.ceil(turn + dt)) sfx('tick');
      if (Math.floor(elapsed) !== Math.floor(elapsed - dt)) paint();
      if (turn <= 0) timeout();
    }, 100);
    paint();
  }

  function finish() {
    f.slot.replaceChildren();
    const won = results.filter(r => r.won).length, errs = results.reduce((a, r) => a + r.errors, 0);
    const list = h('div', {class: 'res-extra ok'}, h('p', {}, h('strong', {}, 'Palavras: '), results.map(r => `${r.word}${r.won ? ' ✓' : ' ✗'}`).join(' · ')));
    if (phase) return phaseResult(f, 'forca', phase.ctx, {hits: won, total: words.length, score: total, practice: isUntimed(), extra: list,
      stats: [{label: 'Erros', value: errs}, {label: 'Ajudas usadas', value: results.filter(r => r.aid).length}], onPlay: playPhase, onMap: showMap});
    showResults(f.stage, {game: 'forca', practice: isUntimed(), score: total, hits: won, ratio: won / ROUNDS, duration: (Date.now() - t0) / 1000,
      headline: won === ROUNDS ? 'Salvou todos!' : won >= 3 ? 'Mandou bem!' : 'Bora mais uma?',
      stats: [{label: 'Palavras certas', value: `${won} de ${ROUNDS}`}, {label: 'Erros', value: errs}, {label: 'Ajudas usadas', value: results.filter(r => r.aid).length}],
      extra: h('div', {class: 'res-extra ok'}, h('p', {}, h('strong', {}, 'Palavras: '), results.map(r => `${r.word}${r.won ? ' ✓' : ' ✗'}`).join(' · '))),
      onReplay: begin});
    f.stage.querySelector('.res-actions')?.append(h('button', {class: 'btn ghost lg', type: 'button', onclick: showMap}, icon('map', 18), 'Trilhas'));
  }

  const RULES = ['5 palavras das aulas. Cada uma começa valendo 1.000 pontos.', `Cada erro desenha um membro do boneco e tira ${COST.error} pontos. No 6º erro, a rodada acaba.`, `Você tem ${TURN} segundos para cada letra; se o tempo acabar, conta como erro. Demorar também desconta pontos.`, 'Use a dica, peça mais dicas ou escolha uma ajuda por palavra (cada uma custa pontos).'];
  const CONTROLS = touchFirst() ? 'No celular, o jogo fica na horizontal. Toque nas letras.' : 'Digite as letras no teclado ou clique nelas.';
  function showMap() { phase = null; clearInterval(timer); trailMap(f, 'forca', {rules: RULES, controls: CONTROLS, onPlay: playPhase, onMaratona: () => { phase = null; if (touchFirst()) enterFs({landscape: true}); begin(); }}); }
  function playPhase(items, ctx) { phase = {items, ctx}; if (touchFirst()) enterFs({landscape: true}); begin(); }
  if (sg) resolveItems('forca', sg.ids).then(items => playPhase(items, {sg: true}));
  else showMap();
  return f.root;
}
