// Utilidades de interface: criação de elementos, markdown mínimo, ícones, toasts, diálogos e animações.
// Element.append converte null/false em texto; aqui ignoramos esses valores para permitir filhos condicionais.
{
  const orig = Element.prototype.append;
  Element.prototype.append = function (...kids) { return orig.apply(this, kids.flat(Infinity).filter(k => k != null && k !== false)); };
}
// Decisão do projeto (22/12/2026): as animações do site funcionam sempre, mesmo com "reduzir movimento" ligado no aparelho.
export const reduced = () => false;
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const norm = s => String(s ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** Markdown mínimo e seguro: escapa tudo e só então aplica **negrito**, *itálico*, `código` e quebras. */
export function md(text) {
  return esc(text)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
    .replace(/\n/g, '<br>');
}

export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'style' && typeof v === 'object') for (const [sk, sv] of Object.entries(v)) sk.startsWith('--') ? el.style.setProperty(sk, sv) : (el.style[sk] = sv);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

const P = {
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v6M12 7.5h.01',
  alert: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.5v5.5M12 16.5h.01',
  print: 'M7 9V3h10v6M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2M7 14h10v7H7z',
  book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h7',
  pocket: 'M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h5',
  up: 'M6 15l6-6 6 6',
  down: 'M6 9l6 6 6-6',
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  academy: 'M2 8.5 12 4l10 4.5-10 4.5zM6 10.6V15c0 1.7 2.7 3 6 3s6-1.3 6-3v-4.4M22 8.5V14',
  library: 'M4 4h4v16H4zM10 4h4v16h-4zM16.5 4.6l3.8-1 3.2 15.4-3.8.8z',
  folder: 'M3 6a1 1 0 0 1 1-1h5l2 2h8a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z',
  guide: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm3.5 5.5-2 5-5 2 2-5z',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 9a7 7 0 0 1 14 0',
  review: 'M4 6h12v12H4zM8 3h12v12',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm9 16-4.3-4.3',
  zoom: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm9 16-4.3-4.3M11 8v6M8 11h6',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  moon: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z',
  sort: 'M7 4v16M7 20l-3.5-3.5M7 20l3.5-3.5M17 20V4M17 4l-3.5 3.5M17 4l3.5 3.5', check: 'M5 12.5l4.5 4.5L19 7.5',
  chevron: 'M9 6l6 6-6 6',
  back: 'M15 6l-6 6 6 6',
  map: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14',
  download: 'M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 19h14',
  help: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm-2.4-12a2.5 2.5 0 0 1 4.9.6c0 1.7-2.5 2.2-2.5 3.9M12 17h.01',
  flame: 'M12 3s5 4.5 5 9.5a5 5 0 0 1-10 0C7 10 9 8 9 8s.5 2.5 2 3c0-3 1-8 1-8z',
  note: 'M5 4h10l4 4v12H5zM15 4v4h4M8 12h8M8 16h5',
  plus: 'M12 5v14M5 12h14',
  x: 'M6 6l12 12M18 6 6 18',
  bolt: 'M13 2 4 14h7l-1 8 9-12h-7z',
  offline: 'M2 8.8a15 15 0 0 1 20 0M5 12.6a10 10 0 0 1 14 0M8.5 16.4a5 5 0 0 1 7 0M12 20h.01',
  install: 'M12 3v12m-4-4 4 4 4-4M4 17v3h16v-3',
  sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z',
  sound: 'M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11',
  mute: 'M4 9v6h4l5 4V5L8 9zM16 9l5 6M21 9l-5 6',
  expand: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  shrink: 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5',
  phone: 'M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2M3 9a6 6 0 0 1 3-3M21 15a6 6 0 0 1-3 3',
  replay: 'M4 4v6h6M4.6 10A8 8 0 1 1 6 16.5',
  share: 'M18 8a3 3 0 1 0-2.8-4M6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.6 10.6l6.8-4M8.6 13.4l6.8 4',
  play: 'M7 4v16l13-8z',
  game: 'M6 9h4M8 7v4M15 9h.01M18 11h.01M4 7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3l1 8a3 3 0 0 1-5 2l-2-2H10l-2 2a3 3 0 0 1-5-2z',
  bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z',
  trophy: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H4a3 3 0 0 0 4 4M16 6h4a3 3 0 0 1-4 4M12 13v4M8 21h8M9 17h6',
  pause: 'M8 5v14M16 5v14',
};
export function icon(name, size = 20) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size); s.setAttribute('height', size);
  s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'ico');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', P[name] || P.sparkle);
  s.append(p); return s;
}

export function bar(value, total, label) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  const el = h('div', {class: 'bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': pct, 'aria-label': label || 'Progresso'}, h('span'));
  requestAnimationFrame(() => requestAnimationFrame(() => { el.firstChild.style.transform = `scaleX(${pct / 100})`; }));
  return el;
}

export function badge(text, tone = '') { return h('span', {class: 'badge ' + tone}, text); }
export const ORIGIN = {aula: ['Aula', 'o-aula'], complemento: ['Complemento', 'o-comp'], istqb: ['ISTQB', 'o-istqb'], 'registro-anterior': ['Registro anterior', 'o-prev']};
export function originBadge(o) { const [t, c] = ORIGIN[o] || ORIGIN.complemento; return h('span', {class: 'origin ' + c, title: originTitle(o)}, t); }
function originTitle(o) {
  return {aula: 'Apresentado na aula', complemento: 'Explicação adicional do caderno, não apresentada na aula', istqb: 'Referência ao syllabus ISTQB', 'registro-anterior': 'Mantido do registro anterior do caderno'}[o] || '';
}

/* Toasts */
let toastHost;
export function toast(msg, tone = 'ok') {
  toastHost ||= document.body.appendChild(h('div', {class: 'toasts', role: 'status', 'aria-live': 'polite'}));
  const t = h('div', {class: 'toast ' + tone}, icon(tone === 'err' ? 'x' : 'check', 16), h('span', {}, msg));
  toastHost.append(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), reduced() ? 0 : 260); }, 2600);
}

/* Diálogo de confirmação com promessa */
export function confirmDialog({title, body, confirm = 'Confirmar', cancel = 'Cancelar', danger = false, require = null, extra = null}) {
  return new Promise(resolve => {
    const input = require ? h('input', {type: 'text', class: 'field', 'aria-label': `Digite ${require} para confirmar`, autocomplete: 'off'}) : null;
    const ok = h('button', {class: danger ? 'btn danger' : 'btn primary', disabled: !!require}, confirm);
    const no = h('button', {class: 'btn ghost', autofocus: true}, cancel);
    const d = h('dialog', {class: 'dialog', 'aria-labelledby': 'dlg-t'},
      h('h2', {id: 'dlg-t'}, title),
      typeof body === 'string' ? h('p', {html: md(body)}) : body,
      extra,
      input ? h('label', {class: 'stack'}, h('span', {class: 'muted'}, `Digite ${require} para confirmar`), input) : null,
      h('div', {class: 'dialog-actions'}, no, ok));
    if (input) input.addEventListener('input', () => { ok.disabled = input.value.trim() !== require; });
    const close = v => { d.classList.add('closing'); setTimeout(() => { d.close(); d.remove(); resolve(v); }, reduced() ? 0 : 160); };
    ok.onclick = () => close(true); no.onclick = () => close(false);
    d.addEventListener('cancel', e => { e.preventDefault(); close(false); });
    document.body.append(d); d.showModal();
  });
}

/* Listas que aparecem como listas entram em sequência curta (máx. ~240 ms). O conteúdo nunca fica oculto por padrão. */
export function reveal(root) {
  const groups = new Map();
  root.querySelectorAll('[data-reveal]').forEach(e => { const p = e.parentElement; groups.set(p, [...(groups.get(p) || []), e]); });
  for (const els of groups.values()) {
    // só itens de uma mesma lista entram em sequência; blocos de leitura já nascem na tela
    if (els.length < 3 || els[0].parentElement.matches('.page,.nb-sec,.tab-panel,.reader')) continue;
    els.forEach((e, i) => { e.style.setProperty('--d', Math.min(i, 5) * 20 + 'ms'); e.classList.add('stagger'); });
  }
}

/* Acordeão com altura animada (details/summary) */
export function accordion(summary, content, {open = false, cls = ''} = {}) {
  const d = h('details', {class: 'acc ' + cls}, h('summary', {}, h('span', {class: 'acc-title'}, summary), icon('chevron', 18)), h('div', {class: 'acc-body'}, content));
  if (open) d.open = true;
  const sum = d.querySelector('summary'), body = d.querySelector('.acc-body');
  sum.addEventListener('click', e => {
    if (reduced() || CSS.supports?.('interpolate-size', 'allow-keywords')) return;
    e.preventDefault();
    if (d.open) {
      const a = body.animate([{height: body.scrollHeight + 'px', opacity: 1}, {height: '0px', opacity: 0}], {duration: 200, easing: 'cubic-bezier(.2,.7,.2,1)'});
      d.classList.add('closing'); a.onfinish = () => { d.open = false; d.classList.remove('closing'); };
    } else {
      d.open = true;
      body.animate([{height: '0px', opacity: 0}, {height: body.scrollHeight + 'px', opacity: 1}], {duration: 240, easing: 'cubic-bezier(.2,.7,.2,1)'});
    }
  });
  return d;
}

export function download(name, text, type = 'application/json') {
  const u = URL.createObjectURL(new Blob([text], {type}));
  const a = h('a', {href: u, download: name}); document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 1500);
}

export function fmtDate(iso) {
  const [y, m, d] = String(iso).split('-').map(Number);
  if (!y) return iso;
  return new Date(y, m - 1, d).toLocaleDateString('pt-BR', {day: '2-digit', month: 'short', year: 'numeric'}).replace('.', '');
}

/** Executa fn quando el estiver no documento (as transições de página inserem o conteúdo de forma assíncrona). */
export function whenMounted(el, fn, tries = 60) {
  if (el.isConnected) return requestAnimationFrame(() => fn());
  if (tries > 0) requestAnimationFrame(() => whenMounted(el, fn, tries - 1));
}

/** Tabelas com 3 ou mais colunas: marca cada célula com o nome da coluna para virarem cartões em telas estreitas (CSS em mobile.css). */
export function stackTables(root) {
  for (const t of root.querySelectorAll('table:not([data-stacked])')) {
    t.dataset.stacked = '';
    const head = t.tHead?.rows[0] || (t.rows[0] && [...t.rows[0].cells].every(c => c.tagName === 'TH') ? t.rows[0] : null);
    if (!head || head.cells.length < 3) continue;
    if (head.parentElement !== t.tHead) head.classList.add('stack-head');
    const labels = [...head.cells].map(c => c.textContent.trim());
    for (const tb of t.tBodies) for (const r of tb.rows) { if (r === head) continue; [...r.cells].forEach((c, i) => { if (labels[i]) c.dataset.label = labels[i]; }); }
    t.classList.add('stack');
  }
}

