// Estrelas roxas: conteúdo complementar no ponto do caderno em que falta uma base. Dados em data/gaps.json.
import {h, md, icon, reduced} from './ui.mjs';

export const NIVEL = {essencial: 'Essencial', importante: 'Importante', rapida: 'Consulta rápida'};
let DATA, ANTES = [];
export const loadGaps = (src = 'data/gaps.json') => (DATA ||= fetch(src).then(r => (r.ok ? r.json() : {gaps: []})).then(d => { ANTES = d.antes || []; return d.gaps; }).catch(() => []));

const KEY = id => 'guia-qa-gap-' + id;
export const gapDone = id => { try { return localStorage.getItem(KEY(id)) === '1'; } catch { return false; } };
const setGapDone = (id, v) => { try { v ? localStorage.setItem(KEY(id), '1') : localStorage.removeItem(KEY(id)); } catch {} paint(id, v); };
export const linkTo = (base, u) => (/^(https?:|\.\/)/.test(u) ? u : base + u);
const label = (g, done) => `${done ? 'Assunto já revisado' : 'Assunto complementar'}: ${g.titulo}`;
function paint(id, v) {
  document.querySelectorAll(`.gap-star[data-gap="${id}"]`).forEach(b => { b.classList.toggle('done', v); b.setAttribute('aria-label', label(b.gap, v)); b.title = b.gap.titulo; });
}

const STAR = 'M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9z';
function star(g, opts) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', STAR); s.append(p);
  const done = gapDone(g.id);
  const b = h('button', {type: 'button', class: 'gap-star' + (done ? ' done' : ''), 'data-gap': g.id, title: g.titulo, 'aria-label': label(g, done), 'aria-haspopup': 'dialog', onclick: () => openGap(g, opts)}, s);
  b.gap = g;
  return b;
}

/** Põe a estrela logo antes do trecho-âncora e sublinha o trecho. Devolve false se a âncora não existir no bloco. */
export function addStar(el, g, ancora, opts) {
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) {
    const i = n.data.indexOf(ancora);
    if (i < 0 || n.parentElement.closest('button,a,.gap-ref')) continue;
    const alvo = n.splitText(i); alvo.splitText(ancora.length);
    const ref = h('span', {class: 'gap-ref'}); alvo.replaceWith(ref); ref.append(alvo);
    // dentro de negrito, itálico ou código, a estrela fica do lado de fora
    let at = ref; while (/^(STRONG|EM|CODE)$/.test(at.parentElement.tagName) && !at.previousSibling?.data) at = at.parentElement;
    at.before(star(g, opts));
    return true;
  }
  return false;
}
/** Usado por renderSection: `blocks` são os elementos já montados, na ordem de s.blocks. */
export async function starSection(l, s, blocks) {
  for (const g of await loadGaps()) for (const p of g.pontos) if (p.aula === l.number && p.sec === s.id && blocks[p.bloco]) addStar(blocks[p.bloco], g, p.ancora);
}

export function gapBlock(b) {
  const t = b.title ? h('h3', {}, b.title) : null;
  switch (b.type) {
    case 'defs': return h('div', {}, t, h('dl', {class: 'gap-defs'}, b.items.map(d => h('div', {}, h('dt', {html: md(d.t)}), h('dd', {html: md(d.d)})))));
    case 'list': return h('div', {}, t, h('ul', {}, b.items.map(x => h('li', {html: md(x)}))));
    case 'steps': return h('div', {}, t, h('ol', {class: 'gap-steps'}, b.items.map(x => h('li', {}, h('strong', {html: md(x.t)}), h('p', {html: md(x.d)})))));
    case 'code': return h('div', {}, t, h('pre', {class: 'code', tabindex: '0'}, h('code', {}, b.code)));
    case 'compare': return h('div', {}, t, h('div', {class: 'gap-cmp'}, [b.left, b.right].map(x => h('div', {}, h('strong', {}, x.label), h('ul', {}, x.items.map(i => h('li', {html: md(i)})))))));
    case 'table': return h('div', {}, t, h('div', {class: 'gap-table', tabindex: '0', role: 'region', 'aria-label': b.title || 'Tabela'}, h('table', {}, h('thead', {}, h('tr', {}, b.head.map(x => h('th', {scope: 'col'}, x)))), h('tbody', {}, b.rows.map(r => h('tr', {}, r.map((c, j) => h(j ? 'td' : 'th', {scope: j ? null : 'row', html: md(c)}))))))));
    case 'callout': return h('div', {class: b.tone === 'warn' ? 'gap-warn' : ''}, t, h('p', {html: md(b.text)}));
    default: return h('p', {html: md(b.text || '')});
  }
}

export function gapCheck(g) {
  const fb = h('p', {class: 'gap-fb', role: 'status'});
  const opts = g.check.opts.map((o, i) => h('button', {type: 'button', class: 'gap-opt', onclick: e => {
    const ok = i === g.check.ok;
    opts.forEach(x => x.classList.remove('ok', 'no')); e.currentTarget.classList.add(ok ? 'ok' : 'no');
    fb.replaceChildren(h('strong', {}, ok ? 'Isso. ' : 'Ainda não. '), ok ? g.check.why : 'Releia o exemplo e tente outra.');
  }}, o));
  return h('section', {class: 'gap-check'}, h('h3', {}, 'Confira se ficou claro'), h('p', {html: md(g.check.q)}), h('div', {class: 'gap-opts'}, opts), fb);
}

/** Painel lateral no computador, folha que sobe no celular (mesmo dialog.sheet dos Conceitos). Ao fechar, o foco volta para a estrela. */
export function openGap(g, {base = '', back, from = document.activeElement} = {}) {
  document.querySelector('dialog.sheet')?.remove();
  const close = h('button', {type: 'button', class: 'icon-btn', 'aria-label': 'Fechar'}, icon('x'));
  const done = h('button', {type: 'button', class: 'btn primary'});
  const lab = () => { const v = gapDone(g.id); done.textContent = v ? 'Marcar para rever' : back ? 'Entendi, voltar à lista' : 'Entendi, voltar à aula'; done.className = 'btn ' + (v ? 'ghost' : 'primary'); };
  lab();
  const d = h('dialog', {class: 'sheet gap-sheet', 'aria-labelledby': 'gap-t'},
    h('header', {class: 'sheet-head'}, h('div', {}, h('p', {class: 'gap-kind'}, `${NIVEL[g.nivel]} · conteúdo complementar`), h('h2', {id: 'gap-t'}, g.titulo)), close),
    h('div', {class: 'sheet-body', tabindex: '-1', autofocus: true},
      h('section', {class: 'gap-why'}, h('h3', {}, 'Por que você precisa disto agora'), h('p', {html: md(g.porque)})),
      h('section', {class: 'gap-main'}, g.blocos.map(gapBlock)),
      gapCheck(g),
      g.mais.length ? h('section', {}, h('h3', {}, 'Para ir além'), h('ul', {}, g.mais.map(m => h('li', {}, h('a', {class: 'link', href: linkTo(base, m.h), onclick: () => { if (!base && m.h[0] === '#') shut(false); }}, m.t))))) : null),
    h('footer', {class: 'sheet-foot'}, done));
  let closing = false;
  const shut = (ret = true) => {
    if (closing) return; closing = true; d.classList.add('closing');
    setTimeout(() => { d.close(); d.remove(); if (!ret) return; if (back) back(from); else if (from?.isConnected) from.focus({preventScroll: true}); }, reduced() ? 0 : 220);
  };
  done.onclick = () => { const v = !gapDone(g.id); setGapDone(g.id, v); if (v) shut(); else lab(); };
  close.onclick = () => shut();
  d.addEventListener('cancel', e => { e.preventDefault(); shut(); });
  d.addEventListener('click', e => { if (e.target === d) shut(); });
  document.body.append(d); d.showModal();
}

/* ---------- Antes da aula: o que rever ou aprender para chegar pronto ---------- */
/** Botão com a estrela, para o topo da aula e para o cartão da aula que ainda vai acontecer. */
export async function beforeButton(n, opts = {}) {
  const gaps = await loadGaps(), a = ANTES.find(x => x.aula === n); if (!a) return null;
  const s = star(gaps[0], {}).firstChild;
  return h('button', {type: 'button', class: 'gap-before', 'aria-haspopup': 'dialog', onclick: () => openBefore(a, gaps, opts)}, s, h('span', {}, h('strong', {}, typeof n === 'number' ? 'Antes desta aula' : 'Antes de janeiro'), h('small', {}, `${a.itens.length} assuntos para chegar pronto`)));
}
export function openBefore(a, gaps, {base = '', from = document.activeElement} = {}) {
  document.querySelector('dialog.sheet')?.remove();
  const close = h('button', {type: 'button', class: 'icon-btn', 'aria-label': 'Fechar'}, icon('x'));
  let ret = true;
  const item = i => {
    const g = i.tipo === 'base' && gaps.find(x => x.id === i.gap), ok = g && gapDone(g.id);
    const go = g ? h('button', {type: 'button', class: 'gap-go', onclick: () => openGap(g, {base, from, back: f => openBefore(a, gaps, {base, from: f})})}, g.titulo)
      : h('a', {class: 'gap-go', href: base + i.h, onclick: () => { if (!base) { ret = false; shut(); } }}, i.t);
    return h('li', {class: ok ? 'ok' : ''}, h('p', {}, i.pergunta), h('div', {}, h('span', {class: 'gap-tag ' + i.tipo}, ok ? 'Revisado' : g ? 'Base nova' : 'Rever'), go));
  };
  const d = h('dialog', {class: 'sheet gap-sheet', 'aria-labelledby': 'gap-t'},
    h('header', {class: 'sheet-head'}, h('div', {}, h('p', {class: 'gap-kind'}, typeof a.aula === 'number' ? `Antes da Aula ${String(a.aula).padStart(2, '0')}` : 'Para as aulas de janeiro'), h('h2', {id: 'gap-t'}, a.titulo)), close),
    h('div', {class: 'sheet-body', tabindex: '-1', autofocus: true},
      h('section', {class: 'gap-why'}, h('p', {}, a.porque)),
      h('section', {}, h('h3', {}, 'Responda de cabeça'), h('p', {}, 'Se a resposta sair fácil, pule. Se travar, abra o assunto ao lado.'), h('ul', {class: 'gap-pre'}, a.itens.map(item)))));
  let closing = false;
  const shut = () => { if (closing) return; closing = true; d.classList.add('closing'); setTimeout(() => { d.close(); d.remove(); if (ret && from?.isConnected) from.focus({preventScroll: true}); }, reduced() ? 0 : 220); };
  close.onclick = shut;
  d.addEventListener('cancel', e => { e.preventDefault(); shut(); });
  d.addEventListener('click', e => { if (e.target === d) shut(); });
  document.body.append(d); d.showModal();
}

/* ---------- Botão da estrela no cabeçalho e setas de aviso ---------- */
const PREF = 'guia-qa-gaps', SETA = 'guia-qa-gaps-seta', AVISO_MS = 10000;
const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} return null; };
/** Seta em loop com mensagem, presa a um elemento. `lado`: de que lado do alvo ela fica ("baixo" aponta para cima; "cima" aponta para baixo). */
function hint(alvo, texto, lado, dentroDe = document.body) {
  const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path');
  s.setAttribute('viewBox', '0 0 24 32'); p.setAttribute('d', lado === 'baixo' ? 'M12 2 21.5 12.5H15.5V30H8.5V12.5H2.5Z' : 'M12 30 2.5 19.5H8.5V2H15.5V19.5H21.5Z'); s.append(p);
  const msg = h('span', {class: 'gap-hint-t'}, texto), el = h('div', {class: 'gap-hint ' + lado, 'aria-hidden': 'true'}, h('span', {class: 'gap-hint-a'}, s), msg);
  dentroDe.append(el);
  let id = 0, vivo = true;
  const place = () => {
    if (!vivo) return;
    const t = alvo(), r = t?.isConnected ? t.getBoundingClientRect() : null, on = !!r && r.width > 0;
    el.style.visibility = on ? '' : 'hidden';
    if (on) {
      const x = r.left + r.width / 2;
      el.style.left = x + 'px'; el.style.top = (lado === 'baixo' ? r.bottom + 4 : r.top - 4) + 'px';
      // a mensagem nunca sai da tela: desloca só o texto, a seta continua em cima do alvo
      const m = msg.offsetWidth / 2 + 8; msg.style.translate = Math.max(m - x, Math.min(0, innerWidth - m - x)) + 'px 0';
    }
    id = requestAnimationFrame(place);
  };
  place();
  return () => { if (!vivo) return; el.classList.add('out'); setTimeout(() => { vivo = false; cancelAnimationFrame(id); el.remove(); }, 450); };
}

/** Liga o botão `btn` às estrelas de `main`: some onde não há gaps, lembra a escolha e controla as duas setas. */
export function initGapToggle(btn, main, pageKey = () => location.hash) {
  const root = document.documentElement;
  const first = () => main.querySelector('.gap-star');
  const isOn = () => root.dataset.gaps === 'on';
  let page = null, fimAviso = null, timer = 0, fimSeta = null, alvo = null;
  const sairAviso = () => { clearTimeout(timer); root.classList.remove('gap-aviso'); fimAviso?.(); fimAviso = null; };
  const sairSeta = () => { fimSeta?.(); fimSeta = null; alvo = null; };
  const apontar = () => { const f = first(); if (!f || f === alvo) return; sairSeta(); alvo = f; fimSeta = hint(() => f, 'clique para abrir', 'cima'); };
  const paintBtn = () => { btn.setAttribute('aria-pressed', String(isOn())); btn.title = isOn() ? 'Ocultar tópicos complementares' : 'Mostrar tópicos complementares'; };
  const sync = () => {
    const has = !!first(), key = pageKey();
    btn.hidden = !has; root.classList.toggle('has-gaps', has);
    if (!has) { page = null; sairAviso(); sairSeta(); return; }
    if (alvo && !alvo.isConnected) sairSeta();
    if (isOn()) { if (ls(SETA) === '1') apontar(); }
    else if (key !== page) { sairAviso(); root.classList.add('gap-aviso'); root.classList.remove('hide-top'); /* celular: o cabeçalho fica à vista durante o aviso */ fimAviso = hint(() => btn, 'tópicos complementares', 'baixo'); timer = setTimeout(sairAviso, AVISO_MS); }
    page = key;
  };
  if (ls(PREF) === '1') root.dataset.gaps = 'on';
  paintBtn();
  btn.addEventListener('click', () => {
    const on = !isOn();
    if (on) root.dataset.gaps = 'on'; else delete root.dataset.gaps;
    ls(PREF, on ? '1' : null); ls(SETA, on ? '1' : null); paintBtn(); sairAviso(); sairSeta();
    if (!on) return;
    apontar();
    const r = first()?.getBoundingClientRect();
    if (r && (r.top < 170 || r.bottom > innerHeight - 90)) first().scrollIntoView({behavior: 'smooth', block: 'center'});
  });
  // a seta da primeira estrela só sai quando essa estrela é aberta (ou quando as estrelas são desligadas)
  main.addEventListener('click', e => { const s = e.target.closest?.('.gap-star'); if (s && s === first()) { ls(SETA, null); sairSeta(); } }, true);
  let t = 0; const later = () => { clearTimeout(t); t = setTimeout(sync, 80); };
  new MutationObserver(later).observe(main, {childList: true, subtree: true});
  addEventListener('hashchange', later);
  later();
}
export function gapIcon() { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', STAR); s.append(p); return s; }
