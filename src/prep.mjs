// Academia QE: aba "Preparar para a próxima aula" (só aparece quando a aula tem o campo `prep`) com resumo curto e assistente passo a passo.
import {h, md, icon, toast, reduced} from './ui.mjs';
import {S, K, isDone, setDone} from './store.mjs';

const POS = new Map();

export const hasPrep = l => !!(l.prep && Array.isArray(l.prep.steps) && l.prep.steps.length);

function art(a) {
  if (!a) return null;
  const box = h('div', {class: 'mock ' + (a.type === 'panel' ? 'mock-panel' : 'mock-term'), role: 'img', 'aria-label': a.alt || a.title || 'Ilustração do passo'});
  const bar = h('div', {class: 'mock-bar', 'aria-hidden': 'true'}, h('i'), h('i'), h('i'), h('span', {}, a.title || ''));
  const body = h('div', {class: 'mock-body', 'aria-hidden': 'true'});
  if (a.type === 'panel') for (const r of a.rows || []) body.append(h('div', {class: 'mock-row ' + (r.mark || '')}, h('span', {class: 'mock-mark'}, r.mark === 'on' ? '✓' : r.mark === 'off' ? '✕' : '•'), h('span', {class: 'mock-l'}, r.label), r.value ? h('span', {class: 'mock-v'}, r.value) : null));
  else for (const ln of a.lines || []) body.append(h('div', {class: 'mock-ln ' + (ln.k || 'out')}, ln.k === 'cmd' ? h('b', {}, 'PS> ') : null, ln.t));
  box.append(bar, body);
  return box;
}

function codeBox(code) {
  const copy = h('button', {class: 'btn ghost sm copy', type: 'button'}, 'Copiar');
  copy.onclick = async () => { try { await navigator.clipboard.writeText(code); copy.textContent = 'Copiado'; setTimeout(() => copy.textContent = 'Copiar', 1500); } catch { toast('Cópia indisponível', 'err'); } };
  return h('div', {class: 'prep-code'}, h('div', {class: 'blk-head'}, h('span', {class: 'spacer'}), copy), h('pre', {class: 'code', tabindex: '0'}, h('code', {}, code)));
}

export function prepTab(p, l) {
  const pr = l.prep, steps = pr.steps, n = steps.length;
  const first = steps.findIndex(s => !isDone(K.prep(l, s.id)));
  let i = Math.min(POS.get(l.lesson_id) ?? Math.max(0, first), n - 1);

  const head = h('div', {class: 'card prep-head', 'data-reveal': ''},
    h('h2', {class: 'h3'}, 'Resumo da aula de hoje'),
    h('ul', {class: 'prep-sum'}, (pr.summary || []).slice(0, 5).map(t => h('li', {html: md(t)}))));
  const next = h('div', {class: 'card accent prep-next', 'data-reveal': ''},
    pr.for ? h('p', {class: 'meta'}, pr.for) : null,
    h('h2', {}, pr.title),
    pr.intro ? h('p', {html: md(pr.intro)}) : null);
  p.append(h('div', {class: 'grid-2 prep-top'}, head, next));

  const wiz = h('section', {class: 'wiz', 'aria-label': `Passo a passo: ${pr.title}`, 'data-reveal': ''});
  const dots = h('ol', {class: 'wiz-dots'});
  const stage = h('div', {class: 'wiz-stage'});
  const nav = h('div', {class: 'wiz-nav'});
  const prev = h('button', {class: 'btn ghost', type: 'button'}, h('span', {class: 'flip', 'aria-hidden': 'true'}, icon('chevron', 16)), 'Voltar');
  const nextBtn = h('button', {class: 'btn primary', type: 'button'});
  nav.append(prev, nextBtn);
  wiz.append(dots, stage, nav);
  p.append(wiz);

  if (pr.help?.length) p.append(h('div', {class: 'prep-help', 'data-reveal': ''}, h('h2', {class: 'h3'}, 'Deu erro?'),
    pr.help.map(x => h('details', {}, h('summary', {html: md(x.q)}), h('p', {html: md(x.a)})))));

  const allDone = () => steps.every(s => isDone(K.prep(l, s.id)));

  function paint(dir, focus) {
    const s = steps[i], key = K.prep(l, s.id);
    POS.set(l.lesson_id, i);
    dots.replaceChildren(...steps.map((x, j) => {
      const b = h('button', {type: 'button', class: 'wiz-dot' + (j === i ? ' on' : '') + (isDone(K.prep(l, x.id)) ? ' done' : ''), 'aria-label': `Passo ${j + 1} de ${n}: ${x.title}${isDone(K.prep(l, x.id)) ? ' (concluído)' : ''}`, 'aria-current': j === i ? 'step' : null}, isDone(K.prep(l, x.id)) ? icon('check', 14) : String(j + 1));
      b.onclick = () => { const d = j > i ? 1 : -1; i = j; paint(d, true); };
      return h('li', {}, b);
    }));
    const input = h('input', {type: 'checkbox', id: 'prep-' + s.id, checked: isDone(key), disabled: !S.repo});
    const row = h('label', {class: 'toggle-row' + (isDone(key) ? ' done' : ''), for: 'prep-' + s.id}, input, h('span', {class: 'box'}, icon('check', 14)), h('span', {}, 'Concluí este passo'));
    input.onchange = async () => {
      input.disabled = true;
      try { await setDone(key, input.checked); row.classList.toggle('done', input.checked); paint(0, false); const c = document.getElementById('prep-' + s.id); c?.focus(); }
      catch (e) { input.checked = !input.checked; toast('Não foi possível salvar: ' + e.message, 'err'); input.disabled = !S.repo; }
    };
    const title = h('h3', {tabindex: '-1', class: 'wiz-title'}, h('span', {class: 'wiz-n'}, `Passo ${i + 1} de ${n}`), s.title);
    const card = h('div', {class: 'wiz-card' + (dir && !reduced() ? (dir > 0 ? ' in-next' : ' in-prev') : '')},
      title,
      s.text ? h('p', {html: md(s.text)}) : null,
      art(s.art),
      s.code ? codeBox(s.code) : null,
      s.note ? h('div', {class: 'callout-lite', html: md(s.note)}) : null,
      s.link ? h('p', {}, h('a', {href: s.link.href}, s.link.text)) : null,
      s.check ? h('div', {class: 'wiz-check'}, h('strong', {}, 'Como saber que deu certo: '), h('span', {html: md(s.check)})) : null,
      row,
      i === n - 1 && allDone() ? h('div', {class: 'wiz-done', role: 'status'}, icon('check', 18), h('p', {html: md(pr.done || 'Tudo pronto.')})) : null);
    stage.replaceChildren(card);
    prev.disabled = i === 0;
    nextBtn.replaceChildren(i === n - 1 ? 'Terminar' : 'Avançar', icon('chevron', 16));
    if (focus) title.focus({preventScroll: false});
  }
  prev.onclick = () => { if (i > 0) { i--; paint(-1, true); } };
  nextBtn.onclick = () => {
    if (i < n - 1) { i++; paint(1, true); return; }
    if (allDone()) { toast('Preparação concluída'); paint(0, true); }
    else { const k = steps.findIndex(s => !isDone(K.prep(l, s.id))); toast(`Falta marcar o passo ${k + 1}`, 'warn'); i = k; paint(-1, true); }
  };
  wiz.addEventListener('keydown', e => {
    if (e.target.matches('input,textarea,summary') || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight' && i < n - 1) { e.preventDefault(); i++; paint(1, true); }
    else if (e.key === 'ArrowLeft' && i > 0) { e.preventDefault(); i--; paint(-1, true); }
  });
  let x0 = null;
  stage.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, {passive: true});
  stage.addEventListener('touchend', e => {
    if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) < 70) return;
    if (dx < 0 && i < n - 1) { i++; paint(1, true); } else if (dx > 0 && i > 0) { i--; paint(-1, true); }
  }, {passive: true});
  paint(0, false);
}
