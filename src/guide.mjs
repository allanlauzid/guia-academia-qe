// Guia QA: lista de módulos, trilhas, página do módulo, glossário compartilhado e ferramentas embutidas.
// Fonte de verdade: data/guia/index.json (arquitetura) e data/guia/<id>.json (conteúdo de cada módulo).
import {h, md, icon, bar, toast, reveal, norm, whenMounted} from './ui.mjs';
import {S, isDone, setDone, get, save, rec} from './store.mjs';
import {exportButton} from './export.mjs';

const docs = new Map();
const loadJSON = p => fetch(p).then(r => (r.ok ? r.json() : null)).catch(() => null);

/** Carrega o conteúdo de um módulo (fica em cache na memória e, offline, no Service Worker). */
export async function loadModule(id) {
  if (!docs.has(id)) docs.set(id, loadJSON(`data/guia/${encodeURIComponent(id)}.json`));
  return docs.get(id);
}
export const guideMeta = () => S.guia || {groups: [], modules: {}, tools: [], tracks: [], levels: {}};
export const moduleIds = () => guideMeta().groups.flatMap(g => g.modules);
export const catalogEntry = id => S.catalog.find(c => c.id === id);
export const levelName = id => guideMeta().levels[guideMeta().modules[id]?.level] || '';
const title = id => { const c = catalogEntry(id); return c ? c.title.replace(/^\d+ · /, '') : id; };
const num = id => catalogEntry(id)?.title.split(' · ')[0] || '';
const isFav = id => !!get('bookmarks', 'guia:' + id)?.value?.on;

function breadcrumb(items) {
  return h('nav', {class: 'crumbs', 'aria-label': 'Você está em'}, h('ol', {}, items.map(([t, href], i) =>
    h('li', {}, href && i < items.length - 1 ? h('a', {href}, t) : h('span', {'aria-current': i === items.length - 1 ? 'page' : null}, t)))));
}
export {breadcrumb};

function doneToggle(id, label, text = null) {
  const input = h('input', {type: 'checkbox', checked: isDone(id), disabled: !S.repo});
  // ao concluir, a caixa dá um pulinho (só no gesto; caixas já marcadas não animam ao abrir a página)
  input.onchange = async () => { input.parentElement.classList.toggle('just', input.checked); try { await setDone(id, input.checked); toast(input.checked ? 'Módulo concluído' : 'Módulo reaberto'); } catch (e) { input.checked = !input.checked; toast(e.message, 'err'); } };
  return h('label', {class: 'mini-check' + (text ? ' with-text' : ''), title: 'Marcar como concluído'}, input, h('span', {class: 'box'}, icon('check', 12)), h('span', {class: 'sr-only'}, 'Concluído: ' + label), text ? h('span', {class: 'ck-t', 'aria-hidden': 'true'}, text) : null);
}

function moduleRow(id) {
  const t = title(id), lv = levelName(id);
  return h('div', {class: 'mod' + (isDone(id) ? ' done' : '')}, h('span', {class: 'mod-n'}, num(id)),
    h('a', {href: '#guia/' + id}, t), lv ? h('span', {class: 'lvl lvl-' + guideMeta().modules[id].level}, lv) : null, doneToggle(id, t));
}

/** Página inicial do Guia QA: módulos por grupo, trilhas e ferramentas. */
export function viewGuide(tab = 'modulos') {
  const G = guideMeta(), ids = moduleIds();
  const root = h('div', {class: 'page'});
  const n = ids.filter(isDone).length;
  root.append(breadcrumb([['Guia QA', null]]),
    h('header', {class: 'page-head'}, h('h1', {}, 'Guia QA'),
      h('p', {class: 'lede'}, 'Base de conhecimento permanente de QA e Quality Engineering, organizada por tema e nível. É independente das aulas; cada módulo indica o que estudar antes e o que foi visto na Academia.'),
      h('div', {class: 'meter wide'}, h('span', {}, 'Módulos concluídos'), bar(n, ids.length, 'Módulos do Guia'), h('small', {}, `${n}/${ids.length}`))));
  const favs = ids.filter(isFav);
  if (favs.length) root.append(h('section', {class: 'mod-group'}, h('h2', {}, 'Favoritos'), h('div', {class: 'mods'}, favs.map(moduleRow))));
  root.append(h('div', {class: 'tabs-wrap'}, h('nav', {class: 'tabs', 'aria-label': 'Visualização do Guia'},
    [['modulos', 'Por tema'], ['trilhas', 'Trilhas'], ['ferramentas', 'Ferramentas']].map(([id, t]) => h('a', {href: '#guia-' + id, class: tab === id ? 'on' : '', 'aria-current': tab === id ? 'page' : null}, t)))));
  root.dataset.part = {modulos: 'Por tema', trilhas: 'Trilhas', ferramentas: 'Ferramentas'}[tab];
  const panel = h('div', {class: 'tab-panel'}); root.append(panel);
  if (tab === 'trilhas') {
    for (const tr of G.tracks) {
      const done = tr.modules.filter(isDone).length;
      panel.append(h('section', {class: 'mod-group', 'data-reveal': ''}, h('h2', {}, tr.title), h('p', {class: 'muted small'}, `${done}/${tr.modules.length} concluídos.${tr.note ? ' ' + tr.note : ''} A ordem respeita os pré-requisitos; nada fica bloqueado.`),
        h('ol', {class: 'path'}, tr.modules.map((id, i) => h('li', {class: isDone(id) ? 'done' : ''}, h('span', {class: 'path-n'}, isDone(id) ? icon('check', 14) : String(i + 1)), moduleRow(id))))));
    }
  } else if (tab === 'ferramentas') {
    panel.append(h('p', {class: 'muted'}, 'Ferramentas de prática do Guia. As marcadas como "Guia clássico" abrem a versão anterior (v0.5) até serem migradas para o app.'),
      h('div', {class: 'mods'}, G.tools.map(t => h('div', {class: 'mod'}, h('span', {class: 'mod-n'}, t.number), h('a', {href: t.href}, t.title), t.href.startsWith('classico') ? h('span', {class: 'lvl'}, 'Guia clássico') : null))),
      h('p', {}, h('a', {class: 'link', href: '#review'}, 'Revisar: flashcards e quizzes do Guia e da Academia com revisão espaçada')));
  } else {
    const q = h('input', {type: 'search', class: 'field', placeholder: 'Filtrar módulos (ex.: BDD, risco, suíte)', 'aria-label': 'Filtrar módulos'});
    const lv = h('select', {class: 'field', 'aria-label': 'Nível'}, h('option', {value: ''}, 'Todos os níveis'), Object.entries(G.levels).map(([k, v]) => h('option', {value: k}, v)));
    const list = h('div', {});
    panel.append(h('div', {class: 'filters'}, q, lv), list);
    const draw = () => {
      list.replaceChildren();
      for (const g of G.groups) {
        const items = g.modules.filter(id => norm(title(id) + ' ' + (catalogEntry(id)?.text || '')).includes(norm(q.value)) && (!lv.value || G.modules[id]?.level === lv.value));
        if (items.length) list.append(h('section', {class: 'mod-group', 'data-reveal': ''}, h('h2', {}, g.title), h('div', {class: 'mods'}, items.map(moduleRow))));
      }
      if (!list.children.length) list.append(h('div', {class: 'empty'}, h('p', {}, 'Nenhum módulo encontrado com esse filtro.')));
      reveal(list);
    };
    q.oninput = lv.onchange = draw; draw();
  }
  whenMounted(root, () => reveal(root));
  return root;
}

/** Página de um módulo do Guia QA. */
export function viewModule(id) {
  const G = guideMeta(), ids = moduleIds(), i = ids.indexOf(id);
  const root = h('div', {class: 'page reading'});
  if (i < 0) { root.append(h('h1', {}, 'Módulo não encontrado'), h('p', {}, h('a', {class: 'btn primary', href: '#guia'}, 'Voltar ao Guia QA'))); return root; }
  const meta = G.modules[id] || {}, group = G.groups.find(g => g.modules.includes(id));
  const body = h('div', {class: 'prose guide-body', id: 'guide-body'}, h('p', {class: 'muted'}, 'Carregando…'));
  const fav = h('button', {class: 'btn ghost sm', 'aria-pressed': String(isFav(id)), onclick: async () => {
    const on = !isFav(id); try { await save(rec('bookmarks', 'guia:' + id, {on})); fav.setAttribute('aria-pressed', String(on)); fav.lastChild.textContent = on ? 'Favorito' : 'Favoritar'; toast(on ? 'Adicionado aos favoritos' : 'Removido dos favoritos'); } catch (e) { toast(e.message, 'err'); }
  }}, icon('flame', 16), h('span', {}, isFav(id) ? 'Favorito' : 'Favoritar'));
  const toc = h('nav', {class: 'ctx-toc', 'aria-label': 'Nesta página'});
  root.append(breadcrumb([['Guia QA', '#guia'], [group?.title || '', '#guia'], [`${num(id)} · ${title(id)}`, null]]),
    h('header', {class: 'page-head'},
      h('p', {class: 'eyebrow-row'}, h('span', {class: 'chapter-n'}, 'Módulo ' + num(id)), meta.level ? h('span', {class: 'lvl lvl-' + meta.level}, levelName(id)) : null),
      h('h1', {}, title(id)),
      meta.prereq?.length ? h('p', {class: 'prereq'}, 'Antes, estude: ', meta.prereq.flatMap((p, k) => [k ? ', ' : '', h('a', {href: '#guia/' + p}, `${num(p)} · ${title(p)}`)])) : null,
      h('div', {class: 'page-actions'}, exportButton({kind: 'guia', id}), fav, h('span', {class: 'inline-check'}, doneToggle(id, title(id), 'Concluído')))),
    h('details', {class: 'toc-mobile'}, h('summary', {}, 'Nesta página'), h('div', {class: 'toc-slot'})),
    h('div', {class: 'reading-grid'}, body, h('aside', {class: 'toc-col', 'aria-label': 'Índice do módulo'}, toc)));
  const foot = h('div', {class: 'guide-foot'}); root.append(foot);
  loadModule(id).then(doc => {
    if (!doc) { body.replaceChildren(h('p', {}, 'Conteúdo indisponível. Abra o Guia com internet uma vez para guardar os módulos offline.')); return; }
    body.innerHTML = doc.html;
    shiftHeadings(body);
    enhance(body, id, {asides: doc.asides});
    // Índice contextual a partir dos subtítulos do módulo
    const heads = [...body.querySelectorAll('h2')];
    heads.forEach((hd, k) => { if (!hd.id) hd.id = 'h-' + k; });
    const links = heads.map(hd => h('a', {href: '#guia/' + id + '/' + hd.id, onclick: e => { e.preventDefault(); hd.scrollIntoView({behavior: 'smooth'}); history.replaceState(null, '', '#guia/' + id + '/' + hd.id); }}, hd.textContent));
    if (links.length > 2) { toc.replaceChildren(h('p', {class: 'toc-t'}, 'Nesta página'), ...links); root.querySelector('.toc-slot').replaceChildren(...links.map(a => a.cloneNode(true))); root.querySelectorAll('.toc-slot a').forEach((a, k) => a.onclick = e => { e.preventDefault(); heads[k].scrollIntoView(); a.closest('details').open = false; }); }
    else root.querySelector('.toc-mobile').remove();
    const sub = location.hash.split('/')[2]; if (sub) document.getElementById(sub)?.scrollIntoView();
    if (doc.summary?.length) body.append(h('section', {class: 'summary-box'}, h('h2', {id: 'resumo'}, 'Resumo para revisão'), h('ul', {}, doc.summary.map(s => h('li', {html: md(s)})))));
    if (doc.references?.length) body.append(h('section', {}, h('h2', {id: 'referencias'}, 'Referências'), h('ul', {}, doc.references.map(s => h('li', {html: md(s)})))));
    // Relação com a Academia: conceitos das aulas que apontam para este módulo
    const rel = S.lessons.flatMap(l => l.concepts.filter(c => c.guide_section === id).map(c => [l, c]));
    if (rel.length) foot.append(h('section', {class: 'related'}, h('h2', {}, 'Visto na Academia QE'), h('ul', {class: 'rel-list'}, rel.map(([l, c]) => h('li', {}, h('a', {href: `#academy/${l.lesson_id}/${c.id}`}, c.pt), h('small', {}, ` · Aula ${String(l.number).padStart(2, '0')}`))))));
    foot.append(h('nav', {class: 'pager', 'aria-label': 'Módulos vizinhos'},
      i > 0 ? h('a', {class: 'pager-prev', href: '#guia/' + ids[i - 1]}, h('small', {}, 'Anterior'), h('span', {}, `${num(ids[i - 1])} · ${title(ids[i - 1])}`)) : h('span'),
      i < ids.length - 1 ? h('a', {class: 'pager-next', href: '#guia/' + ids[i + 1]}, h('small', {}, 'Próximo'), h('span', {}, `${num(ids[i + 1])} · ${title(ids[i + 1])}`)) : h('span')));
  });
  return root;
}

/** Os módulos chegam com subtítulos h3/h4 logo abaixo do h1 da página: na tela sobem um nível (h3→h2, h4→h3).
    O HTML guardado não muda, então a apostila em PDF continua igual. */
function shiftHeadings(root) {
  const swap = (el, tag) => { const n = document.createElement(tag); for (const a of el.attributes) n.setAttribute(a.name, a.value); n.append(...el.childNodes); el.replaceWith(n); };
  root.querySelectorAll('h3').forEach(el => swap(el, 'h2'));
  root.querySelectorAll('h4').forEach(el => swap(el, 'h3'));
}
/** Texto do título mais próximo antes do elemento, para nomear tabelas e blocos de código. */
function nearHeading(el) {
  let n = el; while (n && n !== el.ownerDocument.body) { let p = n.previousElementSibling; while (p) { if (/^H[1-6]$/.test(p.tagName)) return p.textContent.trim().slice(0, 60); const inner = p.querySelector?.('h1,h2,h3,h4,h5,h6'); if (inner && p.tagName !== 'TABLE') { const all = p.querySelectorAll('h1,h2,h3,h4,h5,h6'); return all[all.length - 1].textContent.trim().slice(0, 60); } p = p.previousElementSibling; } n = n.parentElement; }
  return '';
}
/** Liga o glossário, tabelas roláveis e as ferramentas embutidas de um módulo. Usado também na exportação. */
export function enhance(body, id, {interactive = true, asides = {}} = {}) {
  let nT = 0, nP = 0;
  body.querySelectorAll('table').forEach(t => { if (!t.parentElement.classList.contains('table-scroll')) { const w = h('div', {class: 'table-scroll', tabindex: '0', role: 'region', 'aria-label': `Tabela ${++nT}: ${nearHeading(t) || 'com rolagem'}`}); t.replaceWith(w); w.append(t); } });
  body.querySelectorAll('div.table').forEach(d => d.classList.remove('table'));
  body.querySelectorAll('pre').forEach(p => { p.tabIndex = 0; p.setAttribute('role', 'region'); p.setAttribute('aria-label', `Bloco de código ${++nP}: ${nearHeading(p) || 'exemplo'}`); });
  if (!interactive) {
    // Na impressão, o aparte explicativo entra como um quadro logo após o parágrafo
    body.querySelectorAll('.silos-wrap').forEach(w => { const a = w.querySelector('[data-aside]'); const par = w.closest('p') || w; const box = h('aside', {class: 'pd-aside', html: asides[a?.dataset.aside] || ''}); w.replaceWith(a?.textContent || ''); if (box.innerHTML) par.after(box); });
    return;
  }
  body.querySelectorAll('[data-aside]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); openAside(asides[a.dataset.aside], a); }));
  body.querySelectorAll('a.gloss-term').forEach(a => a.addEventListener('click', e => { e.preventDefault(); openTerm(+a.dataset.term, a); }));
  tools(body);
}

/** Ferramentas didáticas embutidas (portadas do Guia v0.5): valor-limite, risco, API simulada e anotações do case. */
function tools(body) {
  const $ = s => body.querySelector(s);
  const bvaIn = $('#bvaInput'), bvaOut = $('#bvaOutput');
  if (bvaIn) { bvaOut.setAttribute('aria-live', 'polite'); const f = () => { const v = bvaIn.valueAsNumber; bvaOut.textContent = !Number.isInteger(v) ? 'Entrada inválida: idade inteira obrigatória.' : v >= 18 && v <= 65 ? 'Aceitar: partição válida.' : 'Rejeitar: partição inválida.'; }; bvaIn.oninput = f; f(); }
  const p = $('#prob'), im = $('#impact'), rr = $('#riskResult');
  if (p && im && rr) { rr.setAttribute('aria-live', 'polite'); const f = () => { const v = +p.value * +im.value; rr.textContent = `Probabilidade ${p.value} × impacto ${im.value} = ${v}/25 — ${v >= 15 ? 'alto' : v >= 8 ? 'moderado' : 'baixo'} (escala ilustrativa).`; rr.dataset.level = v >= 15 ? 'err' : v >= 8 ? 'warn' : 'ok'; }; p.oninput = im.oninput = f; f(); }
  const run = $('#apiRun');
  if (run) { $('#apiResult').setAttribute('aria-live', 'polite'); run.onclick = () => { const a = $('#apiAmount').valueAsNumber, t = $('#apiToken').value; const [status, b] = t === 'none' ? [401, {erro: 'Token ausente'}] : t === 'deny' ? [403, {erro: 'Sem permissão'}] : !Number.isFinite(a) || a <= 0 || Math.abs(a * 100 - Math.round(a * 100)) > 1e-7 ? [400, {erro: 'Valor inválido'}] : a > 100 ? [422, {erro: 'Saldo insuficiente', saldo: 100}] : [201, {id: 'SIM-001', valor: a, saldo: Number((100 - a).toFixed(2))}]; $('#apiResult').textContent = 'HTTP ' + status + '\n' + JSON.stringify(b, null, 2); }; }
  const notes = $('#caseNotes');
  if (notes) { try { notes.value = JSON.parse(localStorage.getItem('qe-notes') || '""'); } catch {} notes.oninput = () => { try { localStorage.setItem('qe-notes', JSON.stringify(notes.value)); } catch {} }; notes.setAttribute('aria-label', 'Sua proposta para o case'); }
}

function openAside(html, from) {
  if (!html) return;
  const d = h('dialog', {class: 'term-dialog wide'}, h('div', {html}), h('form', {method: 'dialog', class: 'row end'}, h('button', {class: 'btn primary'}, 'Fechar')));
  d.addEventListener('close', () => { d.remove(); from?.focus(); }); d.addEventListener('click', e => { if (e.target === d) d.close(); });
  document.body.append(d); d.showModal();
}

/* ---------- Glossário compartilhado ---------- */
const terms = () => S.glossary?.terms || [];
export function openTerm(idx, from) {
  const t = terms()[idx]; if (!t) return;
  const d = h('dialog', {class: 'term-dialog', 'aria-labelledby': 'term-t'},
    h('h2', {id: 'term-t'}, t.term), h('p', {class: 'muted'}, t.pt), h('p', {}, t.definition), h('p', {}, h('strong', {}, 'Exemplo: '), t.example),
    h('div', {class: 'row'}, h('a', {class: 'link', href: '#glossario/' + idx}, 'Abrir no glossário'), h('button', {class: 'btn ghost sm', onclick: () => d.close()}, 'Fechar')));
  d.addEventListener('close', () => { d.remove(); from?.focus(); });
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
  document.body.append(d); d.showModal();
}
export function viewGlossary(sel) {
  const root = h('div', {class: 'page narrow'});
  root.append(breadcrumb([['Guia QA', '#guia'], ['Glossário', null]]), h('header', {class: 'page-head'}, h('h1', {}, 'Glossário bilíngue'),
    h('p', {class: 'lede'}, 'Termos em inglês, como aparecem no ISTQB e no mercado, com tradução e um exemplo. É o mesmo glossário usado nos módulos do Guia.')));
  const q = h('input', {type: 'search', class: 'field', placeholder: 'Buscar termo em inglês ou português', 'aria-label': 'Buscar no glossário'});
  const letters = h('nav', {class: 'az', 'aria-label': 'Índice alfabético'});
  const list = h('dl', {class: 'gloss-list'});
  root.append(h('div', {class: 'filters'}, q), letters, list);
  const sorted = terms().map(t => t).sort((a, b) => a.term.localeCompare(b.term, 'pt-BR'));
  const draw = () => {
    list.replaceChildren(); const seen = new Set();
    for (const t of sorted.filter(t => norm(t.term + ' ' + t.pt + ' ' + t.definition).includes(norm(q.value)))) {
      const L = norm(t.term[0]).toUpperCase(); const first = !seen.has(L); seen.add(L);
      list.append(h('dt', {id: 'termo-' + t.id, class: String(t.id) === sel ? 'hit' : '', 'data-letter': first ? L : null}, t.term, h('span', {class: 'muted'}, ' · ' + t.pt)), h('dd', {}, t.definition, h('br'), h('small', {}, 'Exemplo: ' + t.example)));
    }
    letters.replaceChildren(...[...seen].map(L => h('a', {href: '#glossario', onclick: e => { e.preventDefault(); list.querySelector(`[data-letter="${L}"]`)?.scrollIntoView({block: 'start'}); }}, L)));
    if (!list.children.length) list.append(h('p', {class: 'muted'}, 'Nenhum termo encontrado.'));
  };
  q.oninput = draw; draw();
  if (sel) whenMounted(root, () => document.getElementById('termo-' + sel)?.scrollIntoView({block: 'center'}));
  return root;
}
