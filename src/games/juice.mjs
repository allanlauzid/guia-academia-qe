// Efeitos de resposta dos minigames: pontos que voam até o placar, faíscas, tremor de tela, placar que rola e estrelas.
// Tudo respeita "reduzir movimento" e a opção "Tremor da tela" (guardada no aparelho). O HUD nunca treme: só o palco.
import {reduced} from '../ui.mjs';

const LS_SHAKE = 'guia-qa-mg-shake';
export function shakeOn() { if (reduced()) return false; try { return localStorage.getItem(LS_SHAKE) !== '0'; } catch { return true; } }
export function setShake(v) { try { localStorage.setItem(LS_SHAKE, v ? '1' : '0'); } catch {} }

const center = el => { const r = el.getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2}; };
const layer = () => document.querySelector('.gm-root') || document.body;

/** Tremor do palco, proporcional ao peso do evento (1 = erro comum, 2 = batida). */
export function shake(el, power = 1) {
  if (!el || !shakeOn()) return;
  const a = 5 * power;
  el.animate([{transform: 'none'}, {transform: `translate(${-a}px,${a * .4}px)`}, {transform: `translate(${a * .8}px,${-a * .3}px)`}, {transform: `translate(${-a * .5}px,${a * .2}px)`}, {transform: `translate(${a * .2}px,0)`}, {transform: 'none'}],
    {duration: 260 + 90 * power, easing: 'cubic-bezier(.36,.07,.19,.97)'});
}

/** Faíscas saindo do centro de um elemento (no máximo 80 na tela ao mesmo tempo). */
export function burst(el, {colors = ['#FDE047', '#34D399', '#fff'], count = 14, spread = 90} = {}) {
  if (!el || reduced()) return;
  const host = layer(); if (host.querySelectorAll('.jc-spark').length > 80) return;
  const {x, y} = center(el);
  for (let i = 0; i < count; i++) {
    const p = document.createElement('i'); p.className = 'jc-spark'; p.setAttribute('aria-hidden', 'true');
    const size = 5 + Math.random() * 6; p.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px;background:${colors[i % colors.length]}`;
    host.append(p);
    const ang = (i / count) * Math.PI * 2 + Math.random() * .5, dist = spread * (.55 + Math.random() * .6);
    p.animate([{transform: 'translate(-50%,-50%) scale(1)', opacity: 1}, {transform: `translate(calc(-50% + ${Math.cos(ang) * dist}px), calc(-50% + ${Math.sin(ang) * dist + 18}px)) scale(.3)`, opacity: 0}],
      {duration: 520 + Math.random() * 260, easing: 'cubic-bezier(.16,1,.3,1)'}).onfinish = () => p.remove();
  }
}

/** Pulinho de destaque num contador ou selo. */
export function bump(el, k = 1.22) {
  if (!el || reduced()) return;
  el.animate([{transform: 'scale(1)'}, {transform: `scale(${k})`}, {transform: 'scale(1)'}], {duration: 260, easing: 'cubic-bezier(.34,1.56,.64,1)'});
}

/** Texto ("+850") que sai de um elemento e voa até outro; ao chegar, o alvo dá um pulinho. */
export function flyText(from, to, text, {cls = ''} = {}) {
  if (!from) return Promise.resolve();
  const a = center(from);
  const t = document.createElement('b'); t.className = 'jc-fly ' + cls; t.textContent = text; t.setAttribute('aria-hidden', 'true');
  t.style.cssText = `left:${a.x}px;top:${a.y}px`; layer().append(t);
  if (reduced() || !to) {
    return new Promise(res => t.animate([{opacity: 1}, {opacity: 0}], {duration: 700}).onfinish = () => { t.remove(); res(); });
  }
  const b = center(to);
  return new Promise(res => {
    t.animate([
      {transform: 'translate(-50%,-50%) scale(.6)', opacity: 0},
      {transform: 'translate(-50%,-130%) scale(1.25)', opacity: 1, offset: .25},
      {transform: `translate(calc(-50% + ${b.x - a.x}px), calc(-50% + ${b.y - a.y}px)) scale(.7)`, opacity: .9}
    ], {duration: 780, easing: 'cubic-bezier(.5,0,.75,0)'}).onfinish = () => { t.remove(); bump(to); res(); };
  });
}

/** Contador que rola até o novo valor (formato brasileiro). */
export function rollTo(el, to, {from = null, dur = 600} = {}) {
  if (!el) return;
  const start = from ?? (Number(String(el.textContent).replace(/\D/g, '')) || 0);
  if (reduced() || start === to) { el.textContent = to.toLocaleString('pt-BR'); return; }
  const t0 = performance.now(); el._roll = t0;
  const step = now => { if (el._roll !== t0) return; const k = Math.min(1, (now - t0) / dur); el.textContent = Math.round(start + (to - start) * (1 - Math.pow(1 - k, 3))).toLocaleString('pt-BR'); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

/** Estrelas de 0 a 3 a partir da fração do resultado ideal. */
export const starsFor = ratio => ratio >= 1 ? 3 : ratio >= .6 ? 2 : ratio >= .2 ? 1 : 0;
