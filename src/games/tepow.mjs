// Tepow Ran: corrida em pseudo-3D com portas de verdadeiro ou falso, caixas de madeira para pular e moedas com pergunta fechada.
// Acertar a moeda dá +100 m ou uma mola, que lança o corredor por cima da próxima porta.
// Simulação em passo fixo (1/120 s) separada do desenho; canvas com densidade limitada para rodar bem no celular.
import {h, icon, reduced} from '../ui.mjs';
import {GAMES, gameFrame, countdown, showResults, pool, difficulty, isTF, shuffle, shuffled, recordAttempt, sfx, vibrate, enterFs, touchFirst, statement} from './common.mjs';
import {flyText, burst as sparks, shake} from './juice.mjs';
import {trailMap, phaseResult, sgChallenge, resolveItems, coinsFor} from './trails.mjs';

const STEP = 1 / 120;
const LANE_X = 1.35;            // metros do centro até o meio de cada faixa
const PLAYER_Z = 3.2;           // o jogador fica parado nesta profundidade; o mundo vem até ele
const PTS_M = 10, PTS_DOOR = 250, PTS_STREAK = 50, BONUS_M = 100;
const CONTACT = .35;            // a porta é decidida quando encosta no corredor (não antes: não dá para ver a porta abrir e trocar de faixa)
const DOOR_W = 1.3, DOOR_H = 2.7, COIN_Y = .58, SPRING_MAX = 3, SPRING_H = .32;
const TUT_KEY = 'guia-qa-tp-mola-tutorial';
const SPRING_SVG = '<svg viewBox="0 0 64 58" aria-hidden="true"><rect x="5" y="5" width="54" height="11" rx="5" fill="#FACC15" stroke="#1E0B45" stroke-width="3"/><rect x="9" y="7" width="20" height="3" rx="1.5" fill="#FEF9C3"/><path d="M17 17 46 23 17 29 46 35 17 41 46 47" fill="none" stroke="#CBD5E1" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"/><path d="M17 17 46 23 17 29 46 35 17 41 46 47" fill="none" stroke="#1E0B45" stroke-width="1.2" stroke-linejoin="round" opacity=".5"/><rect x="9" y="47" width="46" height="8" rx="3" fill="#475569" stroke="#1E0B45" stroke-width="3"/></svg>';
const DPR = () => Math.min(devicePixelRatio || 1, touchFirst() ? 1.5 : 2);

/* ---------- Cenários (22 variações) ---------- */
const T = (name, sky, ground, road, edge, prop, pc, extra = {}) => ({name, sky, ground, road, edge, prop, pc, ...extra});
export const THEMES = [
  T('Pista de atletismo', ['#7DD3FC', '#E0F2FE'], '#4ADE80', '#C2410C', '#FFFFFF', 'tree', ['#15803D', '#7C2D12'], {lines: true}),
  T('Praia', ['#38BDF8', '#BAE6FD'], '#FDE68A', '#F5D08A', '#FFF7ED', 'palm', ['#15803D', '#92400E'], {sea: '#0EA5E9'}),
  T('Ponte sobre o rio', ['#93C5FD', '#DBEAFE'], '#2563EB', '#78716C', '#E7E5E4', 'rail', ['#57534E', '#A8A29E'], {water: true}),
  T('Floresta', ['#86EFAC', '#DCFCE7'], '#166534', '#713F12', '#A16207', 'pine', ['#14532D', '#422006']),
  T('Deserto', ['#FDBA74', '#FEF3C7'], '#FBBF24', '#D97706', '#FDE68A', 'cactus', ['#15803D', '#166534']),
  T('Montanha nevada', ['#BFDBFE', '#F8FAFC'], '#F1F5F9', '#CBD5E1', '#FFFFFF', 'pine', ['#1E3A8A', '#334155'], {snow: true}),
  T('Cidade', ['#A5B4FC', '#E0E7FF'], '#64748B', '#334155', '#FACC15', 'building', ['#475569', '#1E293B'], {lines: true}),
  T('Metrô', ['#1F2937', '#374151'], '#111827', '#4B5563', '#F59E0B', 'pillar', ['#6B7280', '#374151'], {tunnel: true}),
  T('Caverna de cristais', ['#312E81', '#4C1D95'], '#1E1B4B', '#3730A3', '#A78BFA', 'crystal', ['#C084FC', '#22D3EE'], {tunnel: true}),
  T('Vulcão', ['#7F1D1D', '#F97316'], '#292524', '#44403C', '#F97316', 'rock', ['#1C1917', '#DC2626']),
  T('Cais do porto', ['#7DD3FC', '#F0F9FF'], '#0369A1', '#A16207', '#FDE68A', 'container', ['#DC2626', '#2563EB'], {water: true}),
  T('Plantação', ['#BAE6FD', '#FEF9C3'], '#84CC16', '#A16207', '#FDE047', 'crop', ['#65A30D', '#CA8A04']),
  T('Cânion', ['#FDBA74', '#FFEDD5'], '#C2410C', '#9A3412', '#FED7AA', 'rock', ['#9A3412', '#7C2D12']),
  T('Ruínas antigas', ['#FDE68A', '#FEF3C7'], '#A3A35A', '#A8A29E', '#E7E5E4', 'pillar', ['#D6D3D1', '#78716C']),
  T('Noite estrelada', ['#0F172A', '#1E3A8A'], '#14532D', '#1F2937', '#FDE047', 'lamp', ['#FDE047', '#334155'], {stars: true}),
  T('Chuva na cidade', ['#475569', '#94A3B8'], '#334155', '#1E293B', '#E2E8F0', 'building', ['#64748B', '#334155'], {rain: true, lines: true}),
  T('Pôr do sol', ['#F97316', '#FDE68A'], '#A16207', '#78350F', '#FED7AA', 'palm', ['#78350F', '#451A03']),
  T('Fábrica', ['#9CA3AF', '#E5E7EB'], '#6B7280', '#4B5563', '#FBBF24', 'chimney', ['#9CA3AF', '#B91C1C']),
  T('Estação espacial', ['#020617', '#1E1B4B'], '#0F172A', '#334155', '#22D3EE', 'antenna', ['#94A3B8', '#22D3EE'], {stars: true}),
  T('Campo florido', ['#A5F3FC', '#ECFEFF'], '#4ADE80', '#BE185D', '#FBCFE8', 'flower', ['#EC4899', '#FACC15']),
  T('Outono', ['#FDE68A', '#FFF7ED'], '#B45309', '#78350F', '#FDBA74', 'tree', ['#EA580C', '#78350F']),
  T('Pântano', ['#A3E635', '#ECFCCB'], '#3F6212', '#365314', '#BEF264', 'reed', ['#4D7C0F', '#1A2E05'], {water: true}),
];
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, k) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; };

export function viewTepow() {
  const game = GAMES.tepow;
  let running = false, paused = false, raf = 0;
  const sg = sgChallenge('tepow');
  const f = gameFrame(game, {onPause: () => pause(true), onResume: () => {}, exitHref: sg ? '#minigames/supergame' : '#minigames'});
  // modo: null = Maratona (corrida sem fim, todas as aulas); {items, ctx} = fase de trilha ou desafio do Supergame (3 vidas, termina nas portas da fase)
  let mode = null;
  const LIVES = 3;
  const canvas = h('canvas', {class: 'tp-canvas', 'aria-hidden': 'true'});
  const banner = h('div', {class: 'tp-banner', 'aria-live': 'polite', hidden: true});
  const hud = h('div', {class: 'tp-hud'}, h('span', {class: 'tp-chip m'}, icon('bolt', 16), h('b', {class: 'tp-m'}, '0'), ' m'), h('span', {class: 'tp-chip s'}, icon('trophy', 16), h('b', {class: 'tp-s'}, '0')),
    h('span', {class: 'tp-chip ph', hidden: true, 'aria-live': 'polite'}, h('b', {class: 'tp-lv'}), h('span', {class: 'tp-pd'})));
  function syncPhase() {
    const c = hud.querySelector('.tp-chip.ph'); c.hidden = !st?.ph; if (!st?.ph) return;
    c.querySelector('.tp-lv').textContent = '♥'.repeat(st.ph.lives) + '♡'.repeat(LIVES - st.ph.lives);
    c.querySelector('.tp-lv').setAttribute('aria-label', `${st.ph.lives} vidas`);
    c.querySelector('.tp-pd').textContent = ` ${st.ph.answered}/${st.ph.total}`;
  }
  const hint = h('div', {class: 'tp-hint'});
  const pauseBtn = h('button', {class: 'gm-ic', type: 'button', 'aria-label': 'Pausar'}, icon('pause', 20));
  const overlay = h('div', {class: 'tp-overlay', hidden: true});
  const springBtn = h('button', {class: 'tp-spring', type: 'button', hidden: true, 'aria-label': 'Usar a mola: pula a próxima porta (tecla E)', title: 'Mola: pula a próxima porta (E)'}, h('span', {class: 'tp-spring-art', html: SPRING_SVG}), h('b', {class: 'tp-spring-n'}, '0'));
  springBtn.addEventListener('pointerdown', e => e.stopPropagation());
  springBtn.addEventListener('click', e => { e.preventDefault(); useSpring(); });
  const wrap = h('div', {class: 'tp-wrap'}, canvas, banner, hint, springBtn, overlay);
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1;
  const resize = () => { const r = wrap.getBoundingClientRect(); dpr = DPR(); W = Math.max(1, r.width); H = Math.max(1, r.height); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  const ro = new ResizeObserver(() => { resize(); if (!running) draw(); });

  /* ---------- Estado ---------- */
  let st;
  const tfPool = () => shuffle(mode ? mode.items.slice() : pool({type: 'tf'}));
  const hardPool = () => shuffle(mode?.coins ? mode.coins.slice() : pool({type: 'mc'}).filter(q => q.options.length <= 4)); // perguntas fechadas (alternativas); na fase, do mesmo dia
  function reset() {
    st = {t: 0, dist: 0, speed: 9, lane: 0, laneX: -LANE_X, laneTarget: -LANE_X, y: 0, vy: 0, run: 0, entities: [], props: [], nextProp: 0,
      theme: Math.floor(Math.random() * THEMES.length), prevTheme: null, themeK: 1, doors: 0, streak: 0, best: 0, score: 0, hits: 0,
      qs: tfPool(), hq: hardPool(), lastBonusAt: -99, cycle: 0, crash: null, dash: 0, knock: 0, current: null, startedAt: Date.now(), particles: [], squash: 0, learned: {lane: false, jump: false}, springs: 0, spring: null, skipped: 0, grace: 0,
      ph: mode ? {total: mode.items.length, answered: 0, lives: LIVES, wrong: []} : null};
    st.lane = -1; st.laneX = st.laneTarget = -LANE_X;
    syncSpring(); syncPhase();
    for (let z = 4; z < 120; z += 9) spawnProps(z);
    nextDoor(55);
  }
  const theme = () => THEMES[st.theme];
  const words = q => statement(q).trim().split(/\s+/).filter(Boolean).length;
  // Tempo até a porta: 1,2 s por palavra da afirmação, no mínimo 6 s (5 palavras = 6 s; 12 = 14,4 s; 18 = 21,6 s).
  // Fixo, para não depender da afirmação mais curta do banco (uma afirmação curta nova deixava todas as portas mais lentas).
  const SEC_PER_WORD = 1.2, MIN_READ = 6;
  function nextDoor(minAhead) {
    let q = st.qs.pop(); if (!q) { if (st.ph) { st.current = null; banner.hidden = true; return; } st.qs = tfPool(); q = st.qs.pop(); }
    q = shuffled(q);
    const read = Math.max(MIN_READ, SEC_PER_WORD * words(q));
    const z = Math.max(minAhead, st.speed * read);
    const vLeft = Math.random() < .5;
    st.entities.push({type: 'door', z, q, vLeft, open: 0, decided: null});
    st.current = {q, z};
    showBanner(q);
    // obstáculos entre agora e a porta, longe dela
    const gapEnd = z - 26;
    for (let oz = 26; oz < gapEnd; oz += 30 + Math.random() * 25) if (Math.random() < .55) st.entities.push({type: 'obst', z: oz, lanes: Math.random() < .35 ? [-1, 1] : [Math.random() < .5 ? -1 : 1], kind: 'crate', v: Math.random()});
    // moeda com pergunta fechada: em ciclos alternados, em média uma a cada 3 portas
    st.cycle++;
    if (st.hq.length && st.cycle - st.lastBonusAt > 1 && Math.random() < .6 && gapEnd > 40) {
      st.lastBonusAt = st.cycle;
      const bz = 20 + Math.random() * (gapEnd - 30);
      st.entities = st.entities.filter(e => !(e.type === 'obst' && Math.abs(e.z - bz) < 10));
      st.entities.push({type: 'bonus', z: bz, lane: Math.random() < .5 ? -1 : 1, spin: 0});
    }
  }
  function spawnProps(z) { st.props.push({z, side: -1, v: Math.random()}, {z, side: 1, v: Math.random()}); }
  function showBanner(q) {
    banner.hidden = false;
    banner.replaceChildren(h('span', {class: 'tp-ask'}, 'Verdadeiro ou falso?'), h('p', {}, statement(q)));
    if (!reduced()) banner.animate([{opacity: 0, transform: 'translate(-50%,-10px)'}, {opacity: 1, transform: 'translate(-50%,0)'}], {duration: 280, easing: 'cubic-bezier(.16,1,.3,1)'});
  }

  /* ---------- Entrada ---------- */
  const act = {left: () => setLane(-1), right: () => setLane(1), jump: () => { if (st && !st.spring && st.y <= 0.001 && !st.crash && !paused) { st.vy = 7.2; sfx('jump'); dust(6); learn('jump'); } }};
  function learn(k) { if (!st || st.learned[k]) return; st.learned[k] = true; if (st.learned.lane && st.learned.jump) hint.classList.add('gone'); }
  function setLane(l) { if (!st || st.crash || paused || st.spring) return; if (st.lane !== l) { st.lane = l; st.laneTarget = l * LANE_X; sfx('whoosh'); dust(8); learn('lane'); } }
  const keys = e => {
    if (!running) return;
    const k = e.code;
    if (k === 'ArrowLeft' || k === 'KeyA') { e.preventDefault(); act.left(); }
    else if (k === 'ArrowRight' || k === 'KeyD') { e.preventDefault(); act.right(); }
    else if (k === 'ArrowUp' || k === 'KeyW' || k === 'Space') { e.preventDefault(); act.jump(); }
    else if (k === 'KeyE' || k === 'ArrowDown' || k === 'KeyS') { e.preventDefault(); useSpring(); }
    else if (k === 'KeyP' || k === 'Escape') { e.preventDefault(); pause(!paused); }
  };
  let sx = 0, sy = 0, st0 = 0, swiped = false;
  canvas.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; st0 = performance.now(); swiped = false; canvas.setPointerCapture?.(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (swiped || !e.buttons && e.pointerType === 'mouse') return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(dy)) { swiped = true; dx < 0 ? act.left() : act.right(); }
    else if (dy < -28 && Math.abs(dy) > Math.abs(dx)) { swiped = true; act.jump(); }
  });
  canvas.addEventListener('pointerup', e => { if (!swiped && performance.now() - st0 < 300) { const r = canvas.getBoundingClientRect(); (e.clientX - r.left) < r.width / 2 ? act.left() : act.right(); } });
  canvas.addEventListener('touchmove', e => e.preventDefault(), {passive: false});

  /* ---------- Simulação ---------- */
  function update(dt) {
    st.t += dt;
    if (st.crash) {
      st.crash.t += dt;
      // bateu na porta errada: o corredor quica para trás (o mundo recua um pouco)
      if (st.crash.kind === 'door' && st.crash.t < .3) { const back = st.speed * .9 * (1 - st.crash.t / .3) * dt; for (const e of st.entities) e.z += back; for (const p of st.props) p.z += back; }
      return;
    }
    const sp = st.speed * (st.dash > 0 ? 2.6 : 1) * (st.knock > 0 ? -1.4 : 1);
    if (st.dash > 0) st.dash -= dt; if (st.knock > 0) st.knock -= dt;
    const dz = sp * dt;
    st.dist = Math.max(0, st.dist + dz); st.score = Math.max(0, st.score + dz * PTS_M);
    st.run += Math.abs(dz);
    st.laneX += (st.laneTarget - st.laneX) * Math.min(1, dt * 14);
    if (st.spring) springStep(dt);
    else if (st.y > 0 || st.vy > 0) { st.vy -= 22 * dt; st.y = Math.max(0, st.y + st.vy * dt); if (st.y === 0) { st.vy = 0; st.squash = .18; sfx('land'); dust(7); } }
    if (st.squash > 0) st.squash = Math.max(0, st.squash - dt);
    if (st.grace > 0) st.grace -= dt;
    if (st.themeK < 1) st.themeK = Math.min(1, st.themeK + dt / 1.6);
    for (const p of st.props) p.z -= dz;
    st.props = st.props.filter(p => p.z > -6);
    const far = st.props.reduce((m, p) => Math.max(m, p.z), 0);
    if (far < 120) spawnProps(far + 9);
    for (const e of st.entities) e.z -= dz;
    for (const e of st.entities) {
      if (e.type === 'door') {
        // decide só no contato: o corredor bate na porta; a certa gira na dobradiça, a errada o derruba
        if (e.decided === null && !e.skipped && e.z <= PLAYER_Z + CONTACT) {
          if (st.spring && st.y > DOOR_H - .3) { e.skipped = true; if (st.spring) st.spring.used = true; st.skipped++; sfx('whoosh'); const at = anchor(); flyText(at, null, 'Porta pulada!').then(() => at.remove()); }
          else {
            const pickedV = (st.lane === -1) === e.vLeft;
            const correctIsV = e.q.correct_index === 0;
            e.decided = pickedV === correctIsV; e.pickedV = pickedV; e.side = st.lane;
            recordAttempt(e.q, pickedV ? 0 : 1);
            if (!e.decided) { if (!st.ph) return crash('door', e); if (phaseMiss(e)) return; continue; }
            sfx('bump', {vol: .45}); sfx('open'); vibrate(20); st.squash = .18; shake(wrap, .5);
          }
        }
        if (e.decided) e.open = Math.min(1, e.open + dt * 2.6);
        if ((e.decided || e.skipped) && e.z < PLAYER_Z - 1 && !e.scored) {
          e.scored = true;
          if (e.decided) {
            st.doors++; st.hits++; st.streak++; st.best = Math.max(st.best, st.streak);
            const gain = PTS_DOOR + Math.min(10, st.streak - 1) * PTS_STREAK;
            st.score += gain; st.speed = Math.min(18, st.speed + .25);
            burst('#34D399'); sfx('door', {pitch: 1 + Math.min(6, st.streak - 1) * .05});
            const at = anchor(); flyText(at, hud.querySelector('.tp-chip.s'), `+${gain}`).then(() => at.remove());
            if (st.doors % 3 === 0) { st.prevTheme = st.theme; st.theme = (st.theme + 1 + Math.floor(Math.random() * (THEMES.length - 1))) % THEMES.length; st.themeK = 0; }
          }
          if (st.ph && e.skipped) st.qs.unshift(e.q); // na fase, a porta pulada com a mola volta para o fim da fila
          if (st.ph && e.decided) { st.ph.answered++; syncPhase(); if (st.ph.answered >= st.ph.total) return phaseEnd(); }
          nextDoor(40);
        }
      } else if (e.type === 'obst') {
        if (!e.hit && !st.spring && st.grace <= 0 && Math.abs(e.z - PLAYER_Z) < .55 && e.lanes.includes(st.lane) && st.y < .55) {
          e.hit = true;
          if (!st.ph) return crash('obst', e);
          if (loseLife('Tropeçou: −1 vida')) return crash('obst', e);
        }
      } else if (e.type === 'bonus') {
        e.spin += dt * 4.5;
        // pega a moeda só no chão e na mesma faixa: dá para desviar trocando de faixa ou pular por cima
        if (!e.taken && !st.spring && Math.abs(e.z - PLAYER_Z) < .8 && e.lane === st.lane && st.y < .55) { e.taken = true; bonusQuestion(); }
      }
    }
    st.entities = st.entities.filter(e => e.z > -2 && !e.gone && !(e.type === 'bonus' && e.taken));
    for (const p of st.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.dust ? 120 : 600) * dt; p.life -= dt; }
    st.particles = st.particles.filter(p => p.life > 0);
    if (Math.floor(st.dist / 5) !== st._m) { st._m = Math.floor(st.dist / 5); hud.querySelector('.tp-m').textContent = Math.round(st.dist).toLocaleString('pt-BR'); hud.querySelector('.tp-s').textContent = Math.round(st.score).toLocaleString('pt-BR'); }
  }
  function burst(color) { if (reduced()) return; const p = proj(st.laneX, 1, PLAYER_Z); for (let i = 0; i < 18; i++) st.particles.push({x: p.x, y: p.y, vx: (Math.random() - .5) * 420, vy: -Math.random() * 420, life: .7, c: color, sz: 6}); }
  // poeira nos pés: troca de pista, pulo e pouso
  function dust(n) { if (reduced() || !st) return; const p = proj(st.laneX, 0, PLAYER_Z); for (let i = 0; i < n; i++) st.particles.push({x: p.x + (Math.random() - .5) * p.s * .6, y: p.y - 2, vx: (Math.random() - .5) * 160, vy: -40 - Math.random() * 90, life: .45, c: 'rgba(255,255,255,.75)', sz: 5 + Math.random() * 5, dust: true}); }
  // ponto da tela (sobre o jogador) de onde saem os textos de pontos
  function anchor() { const p = proj(st.laneX, 1.4, PLAYER_Z), r = canvas.getBoundingClientRect(); const a = h('span', {class: 'tp-anchor', style: {left: `${r.left + p.x}px`, top: `${r.top + p.y}px`}}); document.body.append(a); setTimeout(() => a.remove(), 1500); return a; }
  /* Fase: errar a porta ou bater na caixa tira uma vida e o corredor recua; sem vidas, a fase acaba. */
  function loseLife(text) {
    st.ph.lives--; st.streak = 0; st.knock = .6; st.grace = 1.2; syncPhase();
    sfx('err'); vibrate([40, 40, 40]); shake(wrap, 1.6);
    const at = anchor(); flyText(at, null, text, {cls: 'bad'}).then(() => at.remove());
    return st.ph.lives <= 0;
  }
  function phaseMiss(e) {
    st.ph.answered++; st.ph.wrong.push(e.q); e.scored = true; e.gone = true;
    if (loseLife('Porta errada: −1 vida')) { crash('door', e); return true; }
    if (st.ph.answered >= st.ph.total) { phaseEnd(); return true; }
    nextDoor(40); return false;
  }
  function phaseEnd() { st.crash = {kind: 'phase', t: 0}; banner.hidden = true; sfx('win'); setTimeout(() => finish('phase', null), reduced() ? 200 : 700); }
  function crash(kind, e) {
    st.crash = {kind, e, t: 0}; sfx('bump'); vibrate([60, 40, 120]); shake(wrap, 2.4); setTimeout(() => sfx('lose'), 450);
    banner.hidden = true;
    setTimeout(() => finish(kind, e), reduced() ? 300 : 1300);
  }
  function bonusQuestion() {
    let q = st.hq.pop(); if (!q) { st.hq = hardPool(); q = st.hq.pop(); } if (!q) return;
    q = shuffled(q); paused = true; sfx('bonus'); vibrate(30);
    const opts = h('div', {class: 'tp-bopts'});
    const box = h('div', {class: 'tp-bonus', role: 'dialog', 'aria-label': 'Pergunta bônus'},
      h('p', {class: 'tp-bk'}, icon('sparkle', 18), difficulty(q) >= 3 ? ' Pergunta bônus · difícil' : ' Pergunta bônus'),
      h('p', {class: 'tp-bsub'}, `Acertou: escolha entre avançar ${BONUS_M} m (+${(BONUS_M * PTS_M).toLocaleString('pt-BR')} pontos) ou ganhar uma mola que pula a próxima porta. Errou: volta ${BONUS_M} m.`),
      h('h3', {}, q.question), opts);
    q.options.forEach((o, j) => opts.append(h('button', {class: `kr-opt c${j}`, type: 'button', onclick: () => answer(j)}, h('span', {class: 'kr-k'}, 'ABCD'[j]), h('span', {class: 'kr-l'}, o))));
    overlay.replaceChildren(box); overlay.hidden = false; opts.querySelector('button').focus({preventScroll: true});
    const onKey = e => { const j = '1234'.indexOf(e.key) >= 0 ? '1234'.indexOf(e.key) : 'ABCD'.indexOf(e.key.toUpperCase()); if (j >= 0 && j < q.options.length) { e.preventDefault(); answer(j); } };
    document.addEventListener('keydown', onKey);
    function answer(j) {
      document.removeEventListener('keydown', onKey);
      const ok = j === q.correct_index; const btns = [...opts.children];
      btns.forEach((b, k) => { b.disabled = true; if (k === q.correct_index) b.classList.add('right'); else if (k === j) b.classList.add('wrong'); else b.classList.add('dim'); });
      recordAttempt(q, j);
      ok ? sfx('ok') : sfx('err');
      if (ok) sparks(btns[j], {count: 16});
      const full = st.springs >= SPRING_MAX;
      const actions = ok
        ? h('div', {class: 'tp-choice'},
            h('button', {class: 'btn primary', type: 'button', onclick: () => { overlay.hidden = true; resumeAfterBonus('run'); }}, icon('bolt', 16), `Correr +${BONUS_M} m`),
            h('button', {class: 'btn tp-pick-spring', type: 'button', disabled: full || undefined, title: full ? `Você já tem ${SPRING_MAX} molas` : '', onclick: () => { overlay.hidden = true; resumeAfterBonus('spring'); }}, h('span', {class: 'tp-mini-spring', html: SPRING_SVG}), full ? `Molas cheias (${SPRING_MAX})` : 'Pegar a mola: pula a próxima porta'))
        : h('div', {class: 'row'}, h('span', {class: 'spacer'}), h('button', {class: 'btn primary', type: 'button', onclick: () => { overlay.hidden = true; resumeAfterBonus('lose'); }}, 'Continuar correndo', icon('chevron', 16)));
      box.append(h('div', {class: 'kr-fbox ' + (ok ? 'ok' : 'no')}, h('div', {class: 'kr-verdict'}, h('strong', {}, ok ? 'Acertou! Escolha o prêmio' : `Errou: −${BONUS_M} m`)), h('p', {}, q.explanation), actions));
      box.querySelector('.kr-fbox .btn').focus({preventScroll: true});
    }
  }
  function resumeAfterBonus(kind) {
    const at = anchor();
    if (kind === 'spring') {
      st.springs = Math.min(SPRING_MAX, st.springs + 1); syncSpring(); sfx('bonus'); burst('#FACC15');
      flyText(at, springBtn, '+1 mola').then(() => at.remove());
      let seen = false; try { seen = localStorage.getItem(TUT_KEY) === '1'; } catch {}
      if (!seen) return springTutorial();
      springBtn.classList.add('tease'); setTimeout(() => springBtn.classList.remove('tease'), 4000);
      paused = false; last = performance.now(); return;
    }
    if (kind === 'run') { st.dist += BONUS_M; st.score += BONUS_M * PTS_M; st.dash = 1.1; burst('#FACC15'); sfx('bonus'); flyText(at, hud.querySelector('.tp-chip.m'), `+${BONUS_M} m`); }
    else { st.dist = Math.max(0, st.dist - BONUS_M); st.score = Math.max(0, st.score - BONUS_M * PTS_M); st.knock = .6; shake(wrap, 1.2); flyText(at, null, `−${BONUS_M} m`, {cls: 'bad'}); }
    hud.querySelector('.tp-m').textContent = Math.round(st.dist).toLocaleString('pt-BR'); hud.querySelector('.tp-s').textContent = Math.round(st.score).toLocaleString('pt-BR');
    paused = false; last = performance.now();
  }

  /* ---------- Mola: plataforma amarela que lança o corredor por cima da próxima porta ---------- */
  function syncSpring() {
    springBtn.hidden = !st || st.springs <= 0;
    springBtn.querySelector('.tp-spring-n').textContent = String(st?.springs || 0);
    springBtn.disabled = !!st?.spring;
  }
  function useSpring() {
    if (!st || !running || paused || st.crash || st.spring || st.springs <= 0) return;
    st.springs--; 
    const x = st.laneTarget, z = PLAYER_Z + 2;
    // abre espaço: sem caixa entre o corredor e a plataforma
    st.entities = st.entities.filter(e => !(e.type === 'obst' && e.z > PLAYER_Z - 1 && e.z < z + 3));
    const ent = {type: 'spring', z, x, comp: 0, pop: 0};
    st.entities.push(ent);
    st.spring = {t: 0, T1: 2 / st.speed, ent, stage: 'approach', used: false, startY: st.y};
    st.vy = 0; syncSpring(); sfx('whoosh'); vibrate(15);
  }
  function springStep(dt) {
    const sp = st.spring; sp.t += dt; sp.ent.pop = Math.min(1, sp.ent.pop + dt * 7);
    const TS = .16, TL = .42, TA = 2, TF = .5, T1 = sp.T1, TOP = 34;
    const t = sp.t;
    if (t < T1) { const u = t / T1; sp.stage = 'approach'; st.y = sp.startY * (1 - u) + SPRING_H * u + Math.sin(Math.PI * u) * .75; }
    else if (t < T1 + TS) { const u = (t - T1) / TS; sp.stage = 'squash'; sp.ent.comp = Math.sin(u * Math.PI / 2); st.y = SPRING_H * (1 - .55 * sp.ent.comp); }
    else if (t < T1 + TS + TL) {
      if (sp.stage !== 'launch') { sp.stage = 'launch'; sp.ent.comp = 0; sp.ent.boing = st.t; sfx('jump', {pitch: .55}); sfx('bonus', {pitch: 1.3}); vibrate([20, 30, 40]); burst('#FACC15'); dust(12); const at = anchor(); flyText(at, null, 'BOING!').then(() => at.remove()); }
      const u = (t - T1 - TS) / TL; st.y = SPRING_H + TOP * Math.pow(u, 1.7);
    }
    else if (t < T1 + TS + TL + TA) { sp.stage = 'air'; st.y = TOP + SPRING_H; }
    else if (t < T1 + TS + TL + TA + TF) { const u = (t - T1 - TS - TL - TA) / TF; sp.stage = 'fall'; st.y = (TOP + SPRING_H) * (1 - u * u); }
    else {
      st.y = 0; st.vy = 0; st.squash = .18; st.grace = .35; sfx('land'); dust(12); shake(wrap, .8);
      if (!sp.used) { const at = anchor(); flyText(at, null, 'Mola gasta à toa', {cls: 'bad'}).then(() => at.remove()); }
      st.spring = null; syncSpring();
    }
  }
  function springTutorial() {
    const scene = h('div', {class: 'tp-tut-scene', 'aria-hidden': 'true'},
      h('div', {class: 'tt-sky'}), h('div', {class: 'tt-road'}),
      h('div', {class: 'tt-door'}, 'V'), h('div', {class: 'tt-pad', html: SPRING_SVG}), h('div', {class: 'tt-runner'}, h('i')),
      h('div', {class: 'tt-btn', html: SPRING_SVG}), h('div', {class: 'tt-hand'}, '👆'));
    const ok = h('button', {class: 'btn primary lg', type: 'button', onclick: () => {
      try { localStorage.setItem(TUT_KEY, '1'); } catch {}
      overlay.hidden = true; paused = false; last = performance.now();
      springBtn.classList.add('tease'); setTimeout(() => springBtn.classList.remove('tease'), 5000);
    }}, 'Entendi, bora correr', icon('chevron', 16));
    const box = h('div', {class: 'tp-bonus tp-tut', role: 'dialog', 'aria-label': 'Como usar a mola'},
      h('p', {class: 'tp-bk'}, icon('sparkle', 18), ' Nova habilidade · Mola'),
      scene,
      h('ol', {class: 'tp-tut-steps'},
        h('li', {}, touchFirst() ? 'A mola fica no canto de baixo, à esquerda. ' : 'A mola fica no canto de baixo, à esquerda (ou use a tecla E). ', 'O número mostra quantas você tem.'),
        h('li', {}, 'Quando chegar perto de uma porta que você não quer responder, toque na mola.'),
        h('li', {}, 'O corredor pula na plataforma, voa por cima da porta e cai uns 2 segundos depois.'),
        h('li', {}, 'Longe da porta, ele só dá o pulo e não passa por cima de nada: a mola é gasta à toa.')),
      h('div', {class: 'row'}, h('span', {class: 'spacer'}), ok));
    overlay.replaceChildren(box); overlay.hidden = false; paused = true; ok.focus({preventScroll: true});
  }

  /* ---------- Desenho ---------- */
  const horizon = () => H * .36;
  const cam = {h: 2.2, focal: () => H * .9, z0: 1.6};
  function proj(x, y, z) { const s = cam.focal() / (z + cam.z0); return {x: W / 2 + (x - st.laneX * .35) * s, y: horizon() + (cam.h - y) * s, s}; }
  function col(key) { const a = theme(); if (st.themeK >= 1 || st.prevTheme === null) return a[key]; const b = THEMES[st.prevTheme]; return Array.isArray(a[key]) ? a[key].map((c, i) => mix(b[key][i], c, st.themeK)) : mix(b[key], a[key], st.themeK); }
  function draw() {
    if (!st) return;
    const th = theme(), hz = horizon();
    const sky = col('sky'); const g = ctx.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, hz + 1);
    if (th.stars) { ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 40; i++) ctx.fillRect((i * 137.5) % W, (i * 71.3) % (hz * .9), 1.6, 1.6); }
    if (!th.tunnel) { ctx.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 3; i++) { const cx = ((i * 263 + st.t * 6) % (W + 200)) - 100, cy = hz * (.25 + i * .18); ctx.beginPath(); ctx.ellipse(cx, cy, 46, 14, 0, 0, 7); ctx.ellipse(cx + 30, cy - 6, 30, 12, 0, 0, 7); ctx.fill(); } }
    ctx.fillStyle = col('ground'); ctx.fillRect(0, hz, W, H - hz);
    if (th.sea) { ctx.fillStyle = th.sea; ctx.fillRect(0, hz, W * .3, H - hz); }
    // estrada em segmentos (faixas claras e escuras dão a sensação de velocidade)
    const road = col('road'), edge = col('edge');
    const seg = 3, off = st.run % (seg * 2);
    for (let z = 60; z > -1.5; z -= seg) {
      const z1 = z - off, z2 = z1 + seg; if (z2 < -1.4) continue;
      const a = proj(-3, 0, Math.max(z1, -1.4)), b = proj(3, 0, Math.max(z1, -1.4)), c = proj(3, 0, z2), d = proj(-3, 0, z2);
      const dark = Math.round((z1 + st.run) / seg) % 2 === 0;
      ctx.fillStyle = th.water && !dark ? mix(th.ground, '#ffffff', .15) : col('ground');
      if (th.water) { ctx.fillRect(0, d.y, W, a.y - d.y + 1); }
      ctx.fillStyle = dark ? road : mix(th.road, '#000000', .08);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.fill();
      ctx.fillStyle = edge;
      const w1 = a.s * .18, w2 = d.s * .18;
      ctx.beginPath(); ctx.moveTo(a.x - w1, a.y); ctx.lineTo(a.x, a.y); ctx.lineTo(d.x, d.y); ctx.lineTo(d.x - w2, d.y); ctx.fill();
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x + w1, b.y); ctx.lineTo(c.x + w2, c.y); ctx.lineTo(c.x, c.y); ctx.fill();
      if (dark || th.lines) { const m1 = proj(0, 0, Math.max(z1, -1.4)), m2 = proj(0, 0, z2); ctx.strokeStyle = th.lines ? '#ffffffcc' : edge; ctx.lineWidth = Math.max(1, m1.s * .06); ctx.beginPath(); ctx.moveTo(m1.x, m1.y); ctx.lineTo(m2.x, m2.y); ctx.stroke(); }
    }
    // objetos do cenário, entidades e jogador, de trás para a frente
    const items = [...st.props.map(p => ({k: 'prop', z: p.z, p})), ...st.entities.map(e => ({k: e.type, z: e.z, e}))].filter(i => i.z < 70 && i.z > -1.4).sort((a, b) => b.z - a.z);
    const drawIt = it => { if (it.k === 'prop') drawProp(it.p); else if (it.k === 'door') drawDoor(it.e); else if (it.k === 'obst') drawObst(it.e); else if (it.k === 'bonus') drawBonus(it.e); else if (it.k === 'spring') drawSpring(it.e); };
    items.filter(i => i.z >= PLAYER_Z).forEach(drawIt);
    drawPlayer();
    items.filter(i => i.z < PLAYER_Z).forEach(drawIt);
    if (th.rain || th.snow) { ctx.strokeStyle = th.rain ? 'rgba(226,232,240,.55)' : 'rgba(255,255,255,.85)'; ctx.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 70; i++) { const x = (i * 97 + st.t * (th.rain ? 60 : 20)) % W, y = (i * 53 + st.t * (th.rain ? 700 : 70)) % H; if (th.rain) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 12); ctx.stroke(); } else ctx.fillRect(x, y, 2.5, 2.5); } }
    for (const p of st.particles) { ctx.globalAlpha = Math.max(0, p.life / (p.dust ? .45 : .7)); ctx.fillStyle = p.c; if (p.dust) { ctx.beginPath(); ctx.arc(p.x, p.y, p.sz * (1.4 - p.life), 0, 7); ctx.fill(); } else ctx.fillRect(p.x, p.y, p.sz || 6, p.sz || 6); }
    ctx.globalAlpha = 1;
    if (st.dash > 0 && !reduced()) { ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2; for (let i = 0; i < 16; i++) { const y = (i * 61 + st.t * 900) % H, x = (i * 113) % W; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 40); ctx.stroke(); } }
    if (st.themeK < 1 && st.themeK > 0) { ctx.fillStyle = `rgba(255,255,255,${.6 * (1 - st.themeK)})`; ctx.font = `800 ${Math.round(Math.min(W, H) * .06)}px "Bricolage Grotesque", sans-serif`; ctx.textAlign = 'center'; ctx.fillText(theme().name, W / 2, hz * .55); }
  }
  function drawProp(p) {
    const th = theme(), x = p.side * (4.4 + p.v * 2.2), b = proj(x, 0, p.z); const s = b.s, [c1, c2] = col('pc');
    if (b.y < horizon()) return;
    ctx.save(); ctx.translate(b.x, b.y);
    switch (th.prop) {
      case 'tree': ctx.fillStyle = c2; ctx.fillRect(-s * .12, -s * 1.2, s * .24, s * 1.2); ctx.fillStyle = c1; ctx.beginPath(); ctx.arc(0, -s * 1.6, s * .75, 0, 7); ctx.fill(); break;
      case 'pine': ctx.fillStyle = c2; ctx.fillRect(-s * .1, -s * .5, s * .2, s * .5); ctx.fillStyle = c1; ctx.beginPath(); ctx.moveTo(0, -s * 2.6); ctx.lineTo(s * .8, -s * .4); ctx.lineTo(-s * .8, -s * .4); ctx.fill(); if (th.snow) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, -s * 2.6); ctx.lineTo(s * .3, -s * 1.8); ctx.lineTo(-s * .3, -s * 1.8); ctx.fill(); } break;
      case 'palm': ctx.strokeStyle = c2; ctx.lineWidth = s * .16; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(s * .3 * p.side, -s, s * .1, -s * 2.2); ctx.stroke(); ctx.fillStyle = c1; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(s * .1 + Math.cos(i * 1.25) * s * .5, -s * 2.2 + Math.sin(i * 1.25) * s * .2, s * .6, s * .14, i * 1.25, 0, 7); ctx.fill(); } break;
      case 'cactus': ctx.fillStyle = c1; const cw = s * .26; ctx.fillRect(-cw / 2, -s * 1.6, cw, s * 1.6); ctx.fillRect(-s * .5, -s * 1.1, s * .5, cw * .7); ctx.fillRect(-s * .5, -s * 1.4, cw * .7, s * .4); break;
      case 'building': ctx.fillStyle = p.v > .5 ? c1 : c2; const bw = s * (1.4 + p.v), bh = s * (2.5 + p.v * 3); ctx.fillRect(-bw / 2, -bh, bw, bh); ctx.fillStyle = 'rgba(253,224,71,.75)'; for (let wy = bh * .1; wy < bh - s * .3; wy += s * .45) for (let wx = -bw / 2 + s * .2; wx < bw / 2 - s * .2; wx += s * .4) if ((wx * 7 + wy * 3 | 0) % 3) ctx.fillRect(wx, -bh + wy, s * .18, s * .22); break;
      case 'pillar': ctx.fillStyle = c1; ctx.fillRect(-s * .25, -s * 2.4, s * .5, s * 2.4); ctx.fillStyle = c2; ctx.fillRect(-s * .35, -s * 2.5, s * .7, s * .2); break;
      case 'crystal': ctx.fillStyle = p.v > .5 ? c1 : c2; ctx.beginPath(); ctx.moveTo(0, -s * 1.8); ctx.lineTo(s * .35, -s * .4); ctx.lineTo(0, 0); ctx.lineTo(-s * .35, -s * .4); ctx.fill(); break;
      case 'rock': ctx.fillStyle = p.v > .5 ? c1 : c2; ctx.beginPath(); ctx.moveTo(-s * .9, 0); ctx.lineTo(-s * .5, -s * .9); ctx.lineTo(s * .2, -s * 1.1); ctx.lineTo(s * .8, 0); ctx.fill(); break;
      case 'container': ctx.fillStyle = p.v > .5 ? c1 : c2; ctx.fillRect(-s * .9, -s * 1.1, s * 1.8, s * 1.1); ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = s * .05; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * s * .25, -s * 1.1); ctx.lineTo(i * s * .25, 0); ctx.stroke(); } break;
      case 'crop': ctx.fillStyle = c1; for (let i = -2; i <= 2; i++) ctx.fillRect(i * s * .3, -s * .8, s * .08, s * .8); ctx.fillStyle = c2; for (let i = -2; i <= 2; i++) ctx.fillRect(i * s * .3 - s * .05, -s * .95, s * .18, s * .22); break;
      case 'lamp': ctx.fillStyle = c2; ctx.fillRect(-s * .05, -s * 2.2, s * .1, s * 2.2); ctx.fillStyle = c1; ctx.beginPath(); ctx.arc(0, -s * 2.25, s * .16, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(253,224,71,.18)'; ctx.beginPath(); ctx.arc(0, -s * 2.2, s * .6, 0, 7); ctx.fill(); break;
      case 'rail': ctx.fillStyle = c1; ctx.fillRect(-s * .06, -s * .9, s * .12, s * .9); ctx.fillRect(-s * .8, -s * .9, s * 1.6, s * .1); break;
      case 'chimney': ctx.fillStyle = c1; ctx.fillRect(-s * .3, -s * 3, s * .6, s * 3); ctx.fillStyle = c2; ctx.fillRect(-s * .3, -s * 2.6, s * .6, s * .2); ctx.fillStyle = 'rgba(229,231,235,.6)'; ctx.beginPath(); ctx.arc(s * .2, -s * 3.3 - (st.t * 20 % 10), s * .35, 0, 7); ctx.fill(); break;
      case 'antenna': ctx.strokeStyle = c1; ctx.lineWidth = s * .08; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s * 2); ctx.stroke(); ctx.fillStyle = c2; ctx.beginPath(); ctx.arc(0, -s * 2, s * .14, 0, 7); ctx.fill(); break;
      case 'flower': ctx.fillStyle = '#15803D'; ctx.fillRect(-s * .03, -s * .6, s * .06, s * .6); ctx.fillStyle = p.v > .5 ? c1 : c2; ctx.beginPath(); ctx.arc(0, -s * .65, s * .18, 0, 7); ctx.fill(); break;
      case 'reed': ctx.strokeStyle = c1; ctx.lineWidth = s * .05; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * s * .12, 0); ctx.lineTo(i * s * .2, -s * 1.2); ctx.stroke(); } ctx.fillStyle = c2; ctx.fillRect(-s * .05, -s * 1.3, s * .1, s * .3); break;
    }
    ctx.restore();
  }
  function drawDoor(e) {
    // porta pulada com a mola: passa por baixo do corredor e some antes de chegar na câmera
    if (e.skipped && e.z < PLAYER_Z) { const a = Math.max(0, (e.z + .3) / (PLAYER_Z + .3)); if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; drawDoorBody(e); ctx.restore(); return; }
    drawDoorBody(e);
  }
  function drawDoorBody(e) {
    const shakeX = st.crash && st.crash.e === e ? Math.sin(st.crash.t * 55) * Math.max(0, .09 - st.crash.t * .12) : 0;
    for (const side of [-1, 1]) {
      const isV = (side === -1) === e.vLeft;
      const cx = side * LANE_X + shakeX, base = proj(cx, 0, e.z), top = proj(cx, DOOR_H, e.z), s = base.s, hgt = base.y - top.y;
      // folha da porta: gira na dobradiça (lado de fora da faixa) para dentro do cenário, com um leve passo de mola
      const o = e.decided && e.side === side ? e.open : 0;
      const ease = o <= 0 ? 0 : 1 + 2.2 * Math.pow(o - 1, 3) + 1.2 * Math.pow(o - 1, 2);
      const a = Math.min(1.95, ease * 1.75);
      const hx = cx + side * DOOR_W / 2, fx = hx - side * DOOR_W * Math.cos(a), fz = e.z + DOOR_W * Math.sin(a);
      const P = (x, y, z) => proj(x, y, z);
      const hb = P(hx, 0, e.z), ht = P(hx, DOOR_H, e.z), fb = P(fx, 0, fz), ft = P(fx, DOOR_H, fz);
      const poly = (pts, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); for (const q of pts.slice(1)) ctx.lineTo(q.x, q.y); ctx.closePath(); ctx.fill(); };
      const shade = a > .05 ? Math.min(.45, a * .25) : 0;
      const color = isV ? '#047857' : '#B91C1C';
      poly([hb, ht, ft, fb], shade ? mix(color, '#000000', shade) : color);
      ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = Math.max(1, s * .03); ctx.stroke();
      // brilho e letra acompanham a folha (somem quando ela fica de lado)
      const k = Math.cos(a);
      if (k > .25) {
        const L = (u, v) => { const x = hx - side * DOOR_W * u * Math.cos(a), z = e.z + DOOR_W * u * Math.sin(a); return P(x, DOOR_H * v, z); };
        poly([L(.1, .57), L(.1, .92), L(.9, .92), L(.9, .57)], 'rgba(255,255,255,.14)');
        const c = L(.5, .55), c2 = L(.5, .22);
        ctx.save(); ctx.translate(c.x, c.y); ctx.scale(Math.max(.2, k), 1);
        ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = `900 ${Math.round(c.s * .9)}px "Bricolage Grotesque", sans-serif`; ctx.fillText(isV ? 'V' : 'F', 0, 0);
        ctx.restore();
        if (s > 24) { ctx.save(); ctx.translate(c2.x, c2.y); ctx.scale(Math.max(.2, k), 1); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `700 ${Math.round(c2.s * .22)}px "Atkinson Hyperlegible Next", sans-serif`; ctx.fillText(isV ? 'Verdadeiro' : 'Falso', 0, 0); ctx.restore(); }
      }
      // batente: dois montantes e a verga (o vão aberto mostra o cenário)
      const fr = '#3B2A1A', t = s * .1, w = s * DOOR_W;
      ctx.fillStyle = fr;
      ctx.fillRect(base.x - w / 2 - t, top.y - t, t, hgt + t); ctx.fillRect(base.x + w / 2, top.y - t, t, hgt + t); ctx.fillRect(base.x - w / 2 - t, top.y - t, w + t * 2, t);
      // dobradiças
      ctx.fillStyle = '#9CA3AF'; const hxp = side < 0 ? base.x - w / 2 - t * .2 : base.x + w / 2 - t * .3;
      for (const v of [.2, .78]) ctx.fillRect(hxp, top.y + hgt * v, t * .5, s * .18);
      // placa redonda acima da porta com ✓ ou ✗
      const r = s * .3, cy = top.y - s * .42;
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1E0B45'; ctx.lineWidth = Math.max(1, s * .06); ctx.beginPath(); ctx.arc(base.x, cy, r, 0, 7); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = isV ? '#047857' : '#B91C1C'; ctx.lineWidth = Math.max(1.5, s * .1); ctx.lineCap = 'round'; ctx.beginPath();
      if (isV) { ctx.moveTo(base.x - r * .45, cy); ctx.lineTo(base.x - r * .1, cy + r * .38); ctx.lineTo(base.x + r * .5, cy - r * .4); }
      else { ctx.moveTo(base.x - r * .4, cy - r * .4); ctx.lineTo(base.x + r * .4, cy + r * .4); ctx.moveTo(base.x + r * .4, cy - r * .4); ctx.lineTo(base.x - r * .4, cy + r * .4); }
      ctx.stroke();
    }
  }
  // Obstáculo: caixa de madeira com volume (frente, tampa e a lateral que a câmera enxerga), tábuas, moldura e travessa em X.
  const CRATE = {w: 1.05, h: .62, d: .85};
  function drawObst(e) {
    const camX = st.laneX * .35;
    for (const l of e.lanes) {
      const x0 = l * LANE_X - CRATE.w / 2, x1 = x0 + CRATE.w, z0 = e.z, z1 = e.z + CRATE.d, H = CRATE.h;
      if (z0 < -1.3) continue;
      const P = (x, y, z) => proj(x, y, z);
      const fbl = P(x0, 0, z0), fbr = P(x1, 0, z0), ftr = P(x1, H, z0), ftl = P(x0, H, z0), btl = P(x0, H, z1), btr = P(x1, H, z1), bbl = P(x0, 0, z1), bbr = P(x1, 0, z1);
      const s = fbl.s, light = e.v > .5;
      const wood = light ? '#C98A4B' : '#B5743A', dark = light ? '#8A5528' : '#7A4520', top = light ? '#E0A96A' : '#CF9457', side = light ? '#A86C35' : '#94592A', ink = '#3B2412';
      const quad = (a, b, c, d, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1, s * .025); ctx.lineJoin = 'round'; ctx.stroke(); };
      // sombra no chão
      ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.moveTo(fbl.x - s * .06, fbl.y + s * .02); ctx.lineTo(fbr.x + s * .06, fbr.y + s * .02); ctx.lineTo(bbr.x + s * .04, bbr.y); ctx.lineTo(bbl.x - s * .04, bbl.y); ctx.fill();
      // lateral visível (a que fica do lado da câmera)
      if (x1 < camX) quad(fbr, bbr, btr, ftr, side);
      else if (x0 > camX) quad(fbl, bbl, btl, ftl, side);
      // tampa com duas tábuas
      quad(ftl, ftr, btr, btl, top);
      ctx.strokeStyle = 'rgba(59,36,18,.45)'; ctx.lineWidth = Math.max(1, s * .02);
      const tm1 = P((x0 + x1) / 2, H, z0), tm2 = P((x0 + x1) / 2, H, z1); ctx.beginPath(); ctx.moveTo(tm1.x, tm1.y); ctx.lineTo(tm2.x, tm2.y); ctx.stroke();
      // frente: tábuas horizontais
      quad(fbl, fbr, ftr, ftl, wood);
      const fw = fbr.x - fbl.x, fh = fbl.y - ftl.y, fx = fbl.x, fy = ftl.y, b = Math.max(2, fh * .15);
      ctx.strokeStyle = 'rgba(59,36,18,.4)'; ctx.lineWidth = Math.max(1, s * .015);
      for (let k = 1; k < 3; k++) { const yy = fy + fh * k / 3; ctx.beginPath(); ctx.moveTo(fx + b, yy); ctx.lineTo(fx + fw - b, yy); ctx.stroke(); }
      // moldura e travessa em X
      ctx.fillStyle = dark;
      ctx.fillRect(fx, fy, fw, b); ctx.fillRect(fx, fy + fh - b, fw, b); ctx.fillRect(fx, fy, b, fh); ctx.fillRect(fx + fw - b, fy, b, fh);
      ctx.save(); ctx.beginPath(); ctx.rect(fx + b, fy + b, fw - b * 2, fh - b * 2); ctx.clip();
      ctx.strokeStyle = dark; ctx.lineWidth = b * .9; ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.moveTo(fx + b, fy + fh - b); ctx.lineTo(fx + fw - b, fy + b); ctx.moveTo(fx + b, fy + b); ctx.lineTo(fx + fw - b, fy + fh - b); ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1, s * .025); ctx.strokeRect(fx, fy, fw, fh); ctx.strokeRect(fx + b, fy + b, fw - b * 2, fh - b * 2);
      // pregos nos cantos e brilho na quina de cima
      if (s > 18) { ctx.fillStyle = '#E7E5E4'; for (const [nx, ny] of [[fx + b / 2, fy + b / 2], [fx + fw - b / 2, fy + b / 2], [fx + b / 2, fy + fh - b / 2], [fx + fw - b / 2, fy + fh - b / 2]]) { ctx.beginPath(); ctx.arc(nx, ny, Math.max(1, b * .18), 0, 7); ctx.fill(); } }
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = Math.max(1, s * .02); ctx.beginPath(); ctx.moveTo(ftl.x + b * .4, ftl.y + 1); ctx.lineTo(ftr.x - b * .4, ftr.y + 1); ctx.stroke();
    }
  }
  // Bônus raro: moeda dourada girando no próprio eixo, com "?" amarelo, brilho pulsando e faíscas.
  function drawBonus(e) {
    const g = proj(e.lane * LANE_X, 0, e.z), b = proj(e.lane * LANE_X, COIN_Y + Math.sin(st.t * 3) * .07, e.z), s = b.s, R = s * .44;
    const k = Math.cos(e.spin), w = Math.max(.08, Math.abs(k)), thick = R * .17 * Math.abs(Math.sin(e.spin)), dir = k >= 0 ? 1 : -1;
    // sombra no chão, menor quando a moeda está de lado
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(g.x, g.y, R * (.45 + .45 * w), R * .16, 0, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(b.x, b.y);
    const pulse = .75 + Math.sin(st.t * 6) * .25;
    const glow = ctx.createRadialGradient(0, 0, R * .3, 0, 0, R * 1.7); glow.addColorStop(0, `rgba(253,224,71,${.55 * pulse})`); glow.addColorStop(1, 'rgba(253,224,71,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, R * 1.7, 0, 7); ctx.fill();
    // borda (espessura da moeda) aparece quando ela gira de lado
    if (thick > .5) { ctx.fillStyle = '#B45309'; ctx.beginPath(); ctx.ellipse(-dir * thick / 2, 0, R * w, R, 0, 0, 7); ctx.fill(); ctx.fillRect(-thick / 2, -R, thick, R * 2); }
    ctx.translate(dir * thick / 2, 0);
    // face
    const face = ctx.createLinearGradient(-R, -R, R, R); face.addColorStop(0, '#FEF08A'); face.addColorStop(.45, '#FACC15'); face.addColorStop(1, '#D97706');
    ctx.fillStyle = face; ctx.strokeStyle = '#92400E'; ctx.lineWidth = Math.max(1, s * .035);
    ctx.beginPath(); ctx.ellipse(0, 0, R * w, R, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#F59E0B'; ctx.strokeStyle = 'rgba(146,64,14,.7)'; ctx.lineWidth = Math.max(1, s * .025);
    ctx.beginPath(); ctx.ellipse(0, 0, R * .74 * w, R * .74, 0, 0, 7); ctx.fill(); ctx.stroke();
    // "?" amarelo com contorno, achatado junto com a face
    ctx.save(); ctx.scale(w, 1);
    ctx.font = `900 ${Math.round(R * 1.15)}px "Bricolage Grotesque", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = Math.max(2, s * .07); ctx.strokeStyle = '#7C2D12'; ctx.lineJoin = 'round'; ctx.strokeText('?', 0, R * .06);
    ctx.fillStyle = '#FEF08A'; ctx.fillText('?', 0, R * .06);
    ctx.restore();
    // reflexo que corre pela face
    ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, R * w, R, 0, 0, 7); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; const sx = Math.sin(e.spin * 1.3) * R; ctx.fillRect(sx - R * .12, -R, R * .14, R * 2);
    ctx.restore();
    ctx.restore();
    // faíscas em volta
    if (!reduced()) { ctx.fillStyle = '#FFFBEB'; for (let i = 0; i < 4; i++) { const a = st.t * 1.6 + i * Math.PI / 2, tw = Math.max(0, Math.sin(st.t * 5 + i * 1.7)); if (tw < .2) continue; const px = b.x + Math.cos(a) * R * 1.35, py = b.y + Math.sin(a) * R * 1.15, r = s * .09 * tw; ctx.beginPath(); ctx.moveTo(px, py - r * 2); ctx.lineTo(px + r * .5, py - r * .5); ctx.lineTo(px + r * 2, py); ctx.lineTo(px + r * .5, py + r * .5); ctx.lineTo(px, py + r * 2); ctx.lineTo(px - r * .5, py + r * .5); ctx.lineTo(px - r * 2, py); ctx.lineTo(px - r * .5, py - r * .5); ctx.fill(); } }
  }
  // Plataforma amarela com mola: aparece com um "pop", amassa quando o corredor pisa e balança depois do lançamento.
  function drawSpring(e) {
    const g = proj(e.x, 0, e.z), s = g.s;
    let comp = e.comp || 0;
    if (e.boing != null) { const t = st.t - e.boing; comp = -Math.sin(t * 24) * Math.exp(-t * 5) * .45; }
    const pop = e.pop >= 1 ? 1 : 1 + Math.sin(e.pop * Math.PI) * .35 * (1 - e.pop) - (1 - e.pop) * .9;
    const hgt = SPRING_H * (1 - .55 * comp) * pop, w = .9 * Math.max(.1, pop);
    const top = proj(e.x, hgt, e.z), bw = s * w, th = Math.max(2, s * .09);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(g.x, g.y, bw * .62, s * .1, 0, 0, 7); ctx.fill();
    // base cinza
    ctx.fillStyle = '#475569'; ctx.strokeStyle = '#1E0B45'; ctx.lineWidth = Math.max(1, s * .03);
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(g.x - bw * .45, g.y - th, bw * .9, th, th * .3) : ctx.rect(g.x - bw * .45, g.y - th, bw * .9, th); ctx.fill(); ctx.stroke();
    // mola em zigue-zague
    const y0 = g.y - th, y1 = top.y + th * .6, n = 6;
    ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = Math.max(1.5, s * .06); ctx.lineJoin = 'round'; ctx.beginPath();
    for (let i = 0; i <= n; i++) { const yy = y0 + (y1 - y0) * i / n, xx = g.x + (i % 2 ? 1 : -1) * bw * .26; i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); }
    ctx.stroke(); ctx.strokeStyle = 'rgba(30,11,69,.55)'; ctx.lineWidth = Math.max(1, s * .015); ctx.stroke();
    // tábua amarela
    ctx.fillStyle = '#FACC15'; ctx.strokeStyle = '#1E0B45'; ctx.lineWidth = Math.max(1, s * .035);
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(top.x - bw / 2, top.y - th * .4, bw, th * 1.2, th * .5) : ctx.rect(top.x - bw / 2, top.y - th * .4, bw, th * 1.2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FEF9C3'; ctx.fillRect(top.x - bw * .4, top.y - th * .25, bw * .3, th * .25);
  }
  function drawPlayer() {
    // corredor visto de costas: contorno escuro em tudo (lê bem em qualquer cenário), faixa dourada na cabeça com pontas ao vento
    const c = st.crash, p = proj(st.laneX, st.y, PLAYER_Z), s = p.s * .3;
    const PURPLE = '#7C3AED', DEEP = '#5B21B6', LIGHT = '#A78BFA', LINE = '#1E0B45', GOLD = '#FBBF24';
    const ground = proj(st.laneX, 0, PLAYER_Z);
    ctx.save(); ctx.translate(p.x, p.y);
    const sh = Math.max(.4, 1 - st.y * .25); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, ground.y - p.y, s * .95 * sh, s * .24 * sh, 0, 0, 7); ctx.fill();
    if (c && c.kind === 'door') {
      // bate de cara: amassa contra a porta e cai para trás (na direção da câmera)
      const hit = Math.min(1, c.t / .12), u = Math.max(0, Math.min(1, (c.t - .12) / .5));
      const k = u < .7 ? Math.pow(u / .7, 2) : 1 - Math.sin((u - .7) / .3 * Math.PI) * .08; // cai e quica um pouco no chão
      ctx.translate(0, k * s * .3);                                   // vem um pouco para perto da câmera
      ctx.scale((1 + hit * .1) * (1 + k * .28), (1 - hit * .08) * (1 - k * .58)); // deitado de costas: fica baixo e mais largo
      ctx.rotate(Math.sin(u * Math.PI) * .1);
    }
    else if (c && c.kind === 'phase') { ctx.translate(0, -Math.abs(Math.sin(c.t * 9)) * s * .5); } // venceu a fase: pulinhos de comemoração
    else if (c) { const k = Math.min(1, c.t / .5); ctx.translate(0, k * s * 1.2); ctx.rotate(-k * 1.35); }
    else if (st.spring) {
      const sg = st.spring.stage;
      if (sg === 'squash') { const q = st.spring.ent.comp; ctx.scale(1 + q * .22, 1 - q * .28); }
      else if (sg === 'launch' || sg === 'fall') ctx.scale(.8, 1.32);
    }
    else {
      const lean = Math.max(-.3, Math.min(.3, (st.laneTarget - st.laneX) * .22));
      ctx.rotate(lean);
      if (st.squash > 0) { const q = st.squash / .18; ctx.scale(1 + q * .14, 1 - q * .14); }
    }
    const ph = st.run * 2.2, sw = c ? 0 : Math.sin(ph), air = st.y > .05;
    const hip = -s * 1.55, neck = -s * 2.95, bob = air || c ? 0 : Math.abs(Math.cos(ph)) * s * .08;
    ctx.translate(0, -bob);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const limb = (pts, w, color) => { for (const [lw, st2] of [[w + s * .14, LINE], [w, color]]) { ctx.strokeStyle = st2; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.stroke(); } };
    // pernas: a de trás mais escura; tênis brancos
    for (const sgn of [-1, 1]) {
      const a = air ? sgn * .35 : sw * sgn * .6;
      const kx = sgn * s * .28 + Math.sin(a) * s * .45, ky = hip + s * .72;
      const fx = kx + Math.sin(a) * s * .18, fy = ky + s * .72 - (air ? s * .3 : Math.max(0, Math.sin(a * sgn)) * s * .28);
      limb([sgn * s * .22, hip, kx, ky, fx, fy], s * .3, sgn * sw > 0 ? DEEP : PURPLE);
      ctx.fillStyle = '#fff'; ctx.strokeStyle = LINE; ctx.lineWidth = s * .07; ctx.beginPath(); ctx.ellipse(fx, fy + s * .06, s * .2, s * .12, 0, 0, 7); ctx.fill(); ctx.stroke();
    }
    // tronco: camiseta arredondada com listra
    const tw = s * .78, th = hip - neck;
    ctx.fillStyle = PURPLE; ctx.strokeStyle = LINE; ctx.lineWidth = s * .08;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-tw / 2, neck, tw, th, s * .28) : ctx.rect(-tw / 2, neck, tw, th); ctx.fill(); ctx.stroke();
    ctx.fillStyle = LIGHT; ctx.fillRect(-tw / 2 + s * .06, neck + th * .42, tw - s * .12, s * .14);
    // braços balançando em oposição às pernas
    for (const sgn of [-1, 1]) {
      const a = air ? -1.2 : -sw * sgn * .75;
      const ex = sgn * s * .62, ey = neck + s * .62 + Math.sin(a) * s * .3;
      limb([sgn * s * .3, neck + s * .18, ex, ey, ex + sgn * s * .06, ey + s * .5 * Math.cos(a)], s * .24, sgn * sw < 0 ? DEEP : PURPLE);
    }
    // cabeça com faixa dourada; as pontas da faixa tremulam para trás (na direção da câmera)
    const hy = neck - s * .62;
    ctx.fillStyle = PURPLE; ctx.strokeStyle = LINE; ctx.lineWidth = s * .08; ctx.beginPath(); ctx.arc(0, hy, s * .5, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = GOLD; ctx.fillRect(-s * .5, hy - s * .12, s, s * .2); ctx.strokeRect(-s * .5, hy - s * .12, s, s * .2);
    const fl = c ? 0 : Math.sin(st.t * 18) * s * .12;
    limb([s * .12, hy - s * .02, s * .42, hy + s * .2 + fl, s * .62, hy + s * .12 - fl], s * .12, GOLD);
    if (c) { ctx.fillStyle = '#FDE047'; ctx.font = `900 ${Math.round(s * .9)}px sans-serif`; ctx.textAlign = 'center'; for (let i = 0; i < 3; i++) ctx.fillText('★', Math.cos(c.t * 6 + i * 2.1) * s, neck - s * 1.6 + Math.sin(c.t * 6 + i * 2.1) * s * .3); }
    ctx.restore();
  }

  /* ---------- Laço ---------- */
  let last = 0, acc = 0;
  function loop(now) {
    if (!running) return;
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    if (!paused) { acc += dt; while (acc >= STEP) { update(STEP); acc -= STEP; if (!running) break; } }
    draw();
    raf = requestAnimationFrame(loop);
  }
  function pause(v) {
    if (!running || st?.crash) return;
    if (!overlay.hidden && overlay.querySelector('.tp-bonus')) return; // pergunta bônus ou tutorial da mola aberto: já está pausado
    paused = v;
    if (v) { overlay.replaceChildren(h('div', {class: 'tp-paused'}, h('h2', {}, 'Pausado'), h('button', {class: 'btn primary lg', type: 'button', onclick: () => pause(false)}, icon('play', 18), 'Continuar'))); overlay.hidden = false; overlay.querySelector('button').focus({preventScroll: true}); }
    else { overlay.hidden = true; last = performance.now(); }
  }
  pauseBtn.onclick = () => pause(!paused);
  function finish(kind, e) {
    running = false; cancelAnimationFrame(raf); document.removeEventListener('keydown', keys); f.slot.replaceChildren();
    if (st.ph) {
      springBtn.hidden = true;
      const wrong = st.ph.wrong.concat(kind === 'door' && e && !st.ph.wrong.includes(e.q) ? [e.q] : []);
      const extra = wrong.length ? h('div', {class: 'res-extra'}, h('p', {}, h('strong', {}, wrong.length === 1 ? 'A porta que você errou:' : 'As portas que você errou:')),
        wrong.map(q => h('p', {}, `${q.question} `, h('strong', {}, q.correct_index === 0 ? 'Verdadeiro.' : 'Falso.'), ` ${q.explanation}`))) : null;
      return phaseResult(f, 'tepow', mode.ctx, {hits: st.hits, total: st.ph.total, completed: kind === 'phase', score: Math.round(st.score), extra,
        stats: [{label: 'Distância', value: `${Math.round(st.dist).toLocaleString('pt-BR')} m`}, {label: 'Vidas restantes', value: Math.max(0, st.ph.lives)}],
        onPlay: playPhase, onMap: showMap});
    }
    const doorsRatio = Math.min(1, st.hits / 12); springBtn.hidden = true;
    const score = Math.round(st.score);
    let extra = null;
    if (kind === 'door') {
      const q = e.q; const right = q.correct_index === 0 ? 'Verdadeiro' : 'Falso';
      extra = h('div', {class: 'res-extra'}, h('p', {}, h('strong', {}, 'A afirmação: '), q.question), h('p', {}, h('strong', {}, 'Resposta: '), right), h('p', {}, q.explanation));
    } else extra = h('div', {class: 'res-extra'}, h('p', {}, h('strong', {}, 'Bateu numa caixa de madeira. '), 'Pule (seta para cima, W, espaço ou deslize para cima) quando ele chegar perto.'));
    showResults(f.stage, {game: 'tepow', score, hits: st.hits, ratio: doorsRatio, duration: (Date.now() - st.startedAt) / 1000,
      headline: kind === 'door' ? 'Bateu de cara na porta!' : 'Tropeçou!',
      stats: [{label: 'Distância', value: `${Math.round(st.dist).toLocaleString('pt-BR')} m`}, {label: 'Portas certas', value: st.hits}, {label: 'Melhor sequência', value: st.best}, ...(st.skipped ? [{label: 'Portas puladas com a mola', value: st.skipped}] : [])],
      extra, onReplay: () => start(true)});
    f.stage.querySelector('.res-actions')?.append(h('button', {class: 'btn ghost lg', type: 'button', onclick: showMap}, icon('map', 18), 'Trilhas'));
  }
  function start(again = false) {
    f.stage.replaceChildren(wrap); f.slot.replaceChildren(hud, pauseBtn);
    hud.querySelector('.tp-m').textContent = '0'; hud.querySelector('.tp-s').textContent = '0';
    hint.replaceChildren(touchFirst() ? 'Deslize para os lados para trocar de porta e para cima para pular.' : 'Setas ou A/D trocam de porta · Seta para cima, W ou espaço pulam · E usa a mola · P pausa');
    hint.classList.remove('gone'); setTimeout(() => hint.classList.add('gone'), 15000); // some antes quando a pessoa já trocou de pista e pulou
    ro.observe(wrap); resize(); reset(); draw();
    overlay.hidden = true; paused = false;
    const go = () => { running = true; last = performance.now(); acc = 0; document.addEventListener('keydown', keys); raf = requestAnimationFrame(loop); };
    if (again) go(); else countdownOver(go);
  }
  function countdownOver(go) {
    if (reduced()) return go();
    let n = 3; const el = h('div', {class: 'gm-count'}); overlay.replaceChildren(el); overlay.hidden = false;
    const step = () => { if (n === 0) { overlay.hidden = true; sfx('go'); return go(); } el.textContent = String(n); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); sfx('count', {pitch: 1 + (3 - n) * .06}); n--; setTimeout(step, 650); };
    step();
  }
  addEventListener('hashchange', () => { running = false; cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('keydown', keys); }, {once: true});
  const RULES = ['Leia a afirmação no alto e corra para a porta certa: V (verdadeiro) ou F (falso). A porta só se decide quando você encosta nela.', 'Porta certa: ela gira na dobradiça e você passa e acelera. Errada: você bate de cara, cai para trás e a corrida acaba.', 'Pule as caixas de madeira no caminho.', `Moedas douradas com “?” trazem uma pergunta de alternativas. Para pegar, passe por elas no chão; para evitar, pule ou troque de faixa. Acertou: escolha +${BONUS_M} m ou uma mola que pula a próxima porta. Errou: volta ${BONUS_M} m.`];
  const CONTROLS = touchFirst() ? 'Celular: deslize para a esquerda ou a direita para trocar de porta e para cima para pular. Tocar em cada metade da tela também troca de lado. A mola fica no canto de baixo, à esquerda.' : 'PC: setas ← → ou A/D trocam de porta; ↑, W ou espaço pulam; E (ou ↓) usa a mola; P pausa.';
  RULES.splice(1, 1, 'Porta certa: ela gira na dobradiça e você passa e acelera. Errada: na Maratona você bate de cara e a corrida acaba; na fase, perde uma das 3 vidas.', 'Fase: 10 portas do mesmo dia. Termine com 8 certas para passar. Bater numa caixa também tira uma vida.');
  function showMap() { mode = null; f.stage.replaceChildren(); trailMap(f, 'tepow', {rules: RULES, controls: CONTROLS, timed: false, onPlay: playPhase, onMaratona: () => { mode = null; if (touchFirst()) enterFs(); start(); }}); }
  function playPhase(items, ctx) { mode = {items, ctx, coins: ctx.coins || null}; if (touchFirst()) enterFs(); start(); }
  if (sg) resolveItems('tepow', sg.ids).then(items => playPhase(items, {sg: true, coins: coinsFor(sg.lesson)}));
  else showMap();
  return f.root;
}
