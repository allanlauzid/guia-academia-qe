// Academia QE: linha do tempo das aulas e página da aula (visão geral, caderno, conceitos, perguntas, praticar, exemplos).
import {h, md, icon, bar, badge, originBadge, accordion, reveal, norm, toast, fmtDate, reduced, whenMounted} from './ui.mjs';
import {S, K, isDone, setDone, get, save, rec, lessonStats, nextSection, weakConcepts} from './store.mjs';
import {mountPractice} from './practice.mjs';
import {exportButton} from './export.mjs';

const TABS = [['visao', 'Visão geral'], ['caderno', 'Caderno'], ['conceitos', 'Conceitos'], ['perguntas', 'Perguntas'], ['praticar', 'Praticar'], ['exemplos', 'Exemplos']];
const SCHEDULE = () => { const today = new Date().toISOString().slice(0, 10); return (S.acervo?.upcoming || []).filter(u => u.date >= today); };

/** Trilha de seções: um segmento por seção, preenchido quando estudada. É o indicador de progresso da Academia. */
export function sectionTrack(l, {links = true, cls = ''} = {}) {
  const st = lessonStats(l);
  return h('ol', {class: 'track ' + cls, 'data-track': l.lesson_id, 'aria-label': `${st.studied} de ${st.sections} seções estudadas`},
    l.sections.map((s, i) => {
      const done = isDone(K.section(l, s.id)), seen = !!get('history', K.view(l, s.id));
      const label = `Seção ${i + 1}: ${s.title}${done ? ' (estudada)' : seen ? ' (lida)' : ''}`;
      return h('li', {class: done ? 'done' : seen ? 'seen' : '', 'data-sec': s.id, style: {'--i': i}},
        links ? h('a', {href: `#academy/${l.lesson_id}/${s.id}`, title: label, 'aria-label': label}) : h('span', {title: label}));
    }));
}
export function markTrack(l, sid, done) {
  document.querySelectorAll(`[data-track="${l.lesson_id}"] li[data-sec="${sid}"]`).forEach(li => { li.classList.toggle('done', done); if (done) { li.classList.remove('fill'); void li.offsetWidth; li.classList.add('fill'); } });
  document.querySelectorAll(`[data-track="${l.lesson_id}"]`).forEach(t => { const s = lessonStats(l); t.setAttribute('aria-label', `${s.studied} de ${s.sections} seções estudadas`); });
  document.querySelectorAll(`[data-count="${l.lesson_id}"]`).forEach(n => { n.textContent = lessonStats(l).studied; });
}

export function viewAcademy() {
  const root = h('div', {class: 'page'});
  root.append(h('header', {class: 'page-head', 'data-reveal': ''},
    h('h1', {}, 'Academia QE'),
    h('p', {class: 'lede'}, 'Cadernos de estudo das aulas, na ordem em que os temas foram apresentados, com prática para fixar cada conceito.')));
  // Complemento prático da Academia: fica no topo, antes das aulas.
  root.append(h('a', {class: 'card lesson-card tool-card', href: 'tutorial-bruno/index.html', 'data-reveal': ''},
    h('div', {class: 'lesson-card-main'},
      h('h2', {}, 'Tutorial do Bruno: testando APIs'),
      h('p', {class: 'muted'}, 'Guia prático em 15 capítulos, do zero, com a API pública de treino GoRest.'),
      h('div', {class: 'chips'}, badge('15 capítulos'), badge('Bruno 4.4')))));
  const tl = h('ol', {class: 'timeline'});
  for (const l of S.lessons) {
    const st = lessonStats(l), nx = nextSection(l);
    tl.append(h('li', {class: 'tl-item', 'data-reveal': ''},
      h('div', {class: 'tl-dot done'}, h('span', {}, String(l.number || ''))),
      h('a', {class: 'card lesson-card', href: `#academy/${l.lesson_id}`},
        h('div', {class: 'lesson-card-main'},
          h('h2', {}, `Aula ${String(l.number).padStart(2, '0')} · ${l.title}`),
          h('p', {class: 'meta'}, `${fmtDate(l.date)} · ${l.duration_label || ''}`),
          h('p', {class: 'muted'}, l.overview),
          h('div', {class: 'chips'}, badge(`${st.sections} seções`), badge(`${st.conceptTotal} conceitos`), badge(`${st.questionTotal} questões`), badge(`${st.exTotal} exercícios`)),
          h('div', {class: 'lesson-card-progress'}, sectionTrack(l, {links: false}), h('small', {class: 'muted'}, nx ? `${st.studied} de ${st.sections} seções estudadas · próxima: ${nx.title}` : 'Caderno concluído'))))));
  }
  for (const s of SCHEDULE().filter(x => !S.lessons.some(l => l.number === x.n))) {
    tl.append(h('li', {class: 'tl-item upcoming', 'data-reveal': ''}, h('div', {class: 'tl-dot'}, h('span', {}, String(s.n))),
      h('div', {class: 'card ghost-card'}, h('h2', {}, `Aula ${String(s.n).padStart(2, '0')} · ${s.title}`), h('p', {class: 'meta'}, fmtDate(s.date)), h('p', {class: 'muted'}, 'O caderno será publicado depois da aula.'))));
  }
  root.append(tl);
  if (!S.lessons.length) root.append(h('div', {class: 'empty'}, h('h2', {}, 'Nenhuma aula publicada ainda'), h('p', {}, 'Os cadernos aparecem aqui depois de cada aula.')));
  whenMounted(root, () => reveal(root));
  return root;
}

export function viewLesson(l, sub) {
  const sec = (l.sections || []).find(s => s.id === sub);
  const concept = !sec && !TABS.some(t => t[0] === sub) ? l.concepts.find(c => c.id === sub) : null;
  const tab = sec ? 'caderno' : concept ? 'conceitos' : TABS.some(t => t[0] === sub) ? sub : 'visao';
  const st = lessonStats(l);
  const root = h('div', {class: 'page lesson'});
  root.append(h('nav', {class: 'crumbs', 'aria-label': 'Você está em'}, h('ol', {}, h('li', {}, h('a', {href: '#academy'}, 'Academia QE')), h('li', {}, h('span', {'aria-current': 'page'}, `Aula ${String(l.number).padStart(2, '0')} · ${l.title}`)))));
  root.append(h('header', {class: 'lesson-hero'},
    h('h1', {}, l.title),
    h('p', {class: 'meta'}, `Aula ${String(l.number).padStart(2, '0')} · ${fmtDate(l.date)} · ${l.duration_label || ''}`),
    h('p', {class: 'lede'}, l.overview),
    h('div', {class: 'page-actions'}, exportButton({kind: 'aula', id: l.lesson_id})),
    h('div', {class: 'hero-progress'}, sectionTrack(l, {cls: 'lg'}),
      h('p', {class: 'meta'}, h('strong', {'data-count': l.lesson_id}, String(st.studied)), ` de ${st.sections} seções estudadas · ${st.concepts} de ${st.conceptTotal} conceitos dominados · ${st.correct} de ${st.questionTotal} questões certas`))));
  const tabs = h('nav', {class: 'tabs', 'aria-label': 'Partes da aula'});
  for (const [id, label] of TABS) {
    const a = h('a', {href: `#academy/${l.lesson_id}/${id}`, 'aria-current': id === tab ? 'page' : null, class: id === tab ? 'on' : ''}, label);
    tabs.append(a);
  }
  root.append(h('div', {class: 'tabs-wrap'}, tabs));
  const panel = h('section', {class: 'tab-panel', 'aria-label': TABS.find(t => t[0] === tab)[1]});
  root.dataset.part = TABS.find(t => t[0] === tab)[1];
  root.append(panel);
  // "Imprimir / Salvar PDF" também no fim da página; no celular, só lá (no alto ele competia com o começo da aula)
  root.append(h('div', {class: 'page-actions end-print'}, exportButton({kind: 'aula', id: l.lesson_id})));
  ({visao: overview, caderno: notebook, conceitos: conceptsTab, perguntas: questionsTab, praticar: practiceTab, exemplos: examplesTab})[tab](panel, l, sec, concept);
  whenMounted(root, () => {
    reveal(root);
    // aba ativa centralizada só na horizontal (scrollIntoView podia rolar a página) e bordas que indicam mais abas
    const on = tabs.querySelector('.on'); if (on && tabs.scrollWidth > tabs.clientWidth) tabs.scrollLeft = Math.max(0, on.offsetLeft - (tabs.clientWidth - on.offsetWidth) / 2);
    const edges = () => { const m = tabs.scrollWidth - tabs.clientWidth; tabs.classList.toggle('more-l', tabs.scrollLeft > 4); tabs.classList.toggle('more-r', tabs.scrollLeft < m - 4); };
    tabs.addEventListener('scroll', edges, {passive: true}); edges();
    if (sec) document.getElementById('sec-' + sec.id)?.scrollIntoView({behavior: 'auto', block: 'start'});
    if (concept) openConcept(l, concept.id);
  });
  return root;
}

/* ---------- Visão geral ---------- */
function overview(p, l) {
  const st = lessonStats(l), nx = nextSection(l), weak = weakConcepts(l);
  p.append(h('div', {class: 'grid-2'},
    h('div', {class: 'card accent'},
      h('h2', {}, nx ? nx.title : 'Hora de praticar'),
      h('p', {class: 'meta'}, nx ? `Próxima seção do caderno · ≈ ${nx.minutes} min de aula` : 'Caderno concluído'),
      h('p', {}, nx ? nx.summary : 'Você marcou todas as seções. Fixe com flashcards e exercícios.'),
      h('a', {class: 'btn primary', href: nx ? `#academy/${l.lesson_id}/${nx.id}` : `#academy/${l.lesson_id}/praticar`}, nx ? 'Abrir seção' : 'Praticar', icon('chevron', 16))),
    h('div', {class: 'card'},
      h('h2', {class: 'h3'}, 'Seu domínio desta aula'),
      meter('Lido', st.viewed, st.sections), meter('Estudado', st.studied, st.sections), meter('Praticado', st.answered + st.exDone, st.questionTotal + st.exTotal), meter('Competências', st.comps, st.compTotal),
      h('p', {class: 'muted small'}, 'Ler não é o mesmo que dominar: as competências você mesmo confirma depois de praticar.'))));
  if (weak.length) p.append(h('div', {class: 'card warn-card', 'data-reveal': ''}, h('h3', {}, 'Revise antes de seguir'),
    h('div', {class: 'chips'}, weak.map(c => h('a', {class: 'chip', href: `#academy/${l.lesson_id}/${c.id}`}, c.pt)))));
  p.append(h('h2', {'data-reveal': ''}, 'Objetivos de aprendizagem'),
    h('ul', {class: 'checklist plain', 'data-reveal': ''}, l.objectives.map(o => h('li', {}, icon('check', 16), o))));
  p.append(h('h2', {'data-reveal': ''}, 'Mapa da aula'), h('p', {class: 'muted', 'data-reveal': ''}, 'Na ordem em que os temas foram apresentados. O tempo indica quanto da aula cada tema ocupou, aproximadamente.'));
  const map = h('ol', {class: 'map'});
  for (const [i, s] of l.sections.entries()) {
    const done = isDone(K.section(l, s.id)), seen = !!get('history', K.view(l, s.id));
    map.append(h('li', {'data-reveal': ''}, h('a', {href: `#academy/${l.lesson_id}/${s.id}`, class: 'map-item' + (done ? ' done' : '')},
      h('span', {class: 'map-n'}, done ? icon('check', 16) : String(i + 1)),
      h('span', {class: 'map-t'}, h('strong', {}, s.title), h('small', {}, s.summary)),
      h('span', {class: 'map-m'}, done ? 'estudada' : seen ? 'lida' : `≈ ${s.minutes} min`))));
  }
  p.append(map);
  p.append(h('h2', {'data-reveal': ''}, 'Checklist de competências'), h('p', {class: 'muted', 'data-reveal': ''}, 'Marque só quando conseguir fazer sem consultar o caderno.'));
  const cl = h('div', {class: 'comp-list'});
  for (const c of l.competencies || []) cl.append(toggleRow(K.comp(l, c.id), c.text, 'Competência'));
  p.append(cl);
  if (l.next_topics?.length) p.append(h('div', {class: 'card subtle', 'data-reveal': ''}, h('h3', {}, 'Temas que ficaram para as próximas aulas'), h('ul', {}, l.next_topics.map(t => h('li', {}, t)))));
  p.append(h('p', {class: 'muted small provenance', 'data-reveal': ''}, l.provenance_note));
}
function meter(label, v, t) { return h('div', {class: 'meter'}, h('span', {}, label), bar(v, t, label), h('small', {}, `${v}/${t}`)); }

export function toggleRow(key, text, kind) {
  const id = 'chk-' + key.replace(/[^a-z0-9]/gi, '-');
  const input = h('input', {type: 'checkbox', id, checked: isDone(key), disabled: !S.repo});
  input.onchange = async () => {
    input.disabled = true;
    try { await setDone(key, input.checked); row.classList.toggle('done', input.checked); if (input.checked) row.classList.add('pop'); toast(input.checked ? `${kind} marcada` : `${kind} desmarcada`); }
    catch (e) { input.checked = !input.checked; toast('Não foi possível salvar: ' + e.message, 'err'); }
    finally { input.disabled = !S.repo; }
  };
  const row = h('label', {class: 'toggle-row' + (isDone(key) ? ' done' : ''), for: id, 'data-reveal': ''}, input, h('span', {class: 'box'}, icon('check', 14)), h('span', {}, text));
  row.addEventListener('animationend', () => row.classList.remove('pop'));
  return row;
}

/* ---------- Caderno ---------- */
function notebook(p, l) {
  const toc = h('nav', {class: 'toc', 'aria-label': 'Seções do caderno'}, h('p', {class: 'toc-label'}, 'Seções do caderno'));
  const list = h('ol', {});
  const body = h('div', {class: 'reader'});
  l.sections.forEach((s, i) => {
    const done = isDone(K.section(l, s.id));
    list.append(h('li', {}, h('a', {href: `#academy/${l.lesson_id}/${s.id}`, 'data-sec': s.id, class: done ? 'done' : ''}, h('span', {class: 'toc-n'}, done ? icon('check', 12) : String(i + 1)), s.title)));
    body.append(renderSection(l, s, i));
  });
  toc.append(list);
  const mobileToc = h('details', {class: 'mtoc'}, h('summary', {}, icon('note', 16), h('span', {}, 'Seções do caderno')), list.cloneNode(true));
  p.append(h('div', {class: 'notebook'}, toc, h('div', {}, mobileToc, body)));
  // scrollspy + marcação de leitura
  whenMounted(p, () => spy(p, l));
}

function spy(p, l) {
  if (!('IntersectionObserver' in window)) return;
  const links = [...p.querySelectorAll('.toc a, .mtoc a')];
  const timers = new Map();
  const o = new IntersectionObserver(entries => {
    for (const e of entries) {
      const id = e.target.dataset.sec;
      if (e.isIntersecting) {
        links.forEach(a => a.classList.toggle('active', a.dataset.sec === id));
        if (!get('history', K.view(l, id)) && S.repo && !timers.has(id)) timers.set(id, setTimeout(() => save(rec('history', K.view(l, id), {at: Date.now()})).catch(() => {}), 4000));
      } else if (timers.has(id)) { clearTimeout(timers.get(id)); timers.delete(id); }
    }
  }, {rootMargin: '-20% 0px -55% 0px'});
  p.querySelectorAll('.nb-sec').forEach(s => o.observe(s));
  addEventListener('hashchange', () => { o.disconnect(); timers.forEach(clearTimeout); }, {once: true});
}

function renderSection(l, s, i) {
  const key = K.section(l, s.id);
  const sec = h('article', {class: 'nb-sec', id: 'sec-' + s.id, 'data-sec': s.id, 'aria-labelledby': 'h-' + s.id});
  sec.append(h('header', {class: 'nb-head'},
    h('h2', {id: 'h-' + s.id}, h('span', {class: 'nb-n', 'aria-hidden': 'true'}, String(i + 1)), s.title),
    h('p', {class: 'meta'}, `Seção ${i + 1} de ${l.sections.length} · ≈ ${s.minutes} min de aula`),
    h('p', {class: 'nb-summary'}, s.summary)));
  for (const b of s.blocks) sec.append(block(b, l));
  if (s.concepts.length) sec.append(h('div', {class: 'nb-concepts'}, h('span', {class: 'muted small'}, 'Conceitos desta seção'),
    h('div', {class: 'chips'}, s.concepts.map(cid => { const c = l.concepts.find(x => x.id === cid); return c && h('button', {class: 'chip' + (isDone(K.concept(l, cid)) ? ' done' : ''), onclick: () => openConcept(l, cid)}, c.pt); }))));
  const btn = h('button', {class: 'btn ' + (isDone(key) ? 'done' : 'primary'), disabled: !S.repo}, isDone(key) ? [icon('check', 16), 'Seção estudada'] : 'Marcar seção como estudada');
  btn.onclick = async () => {
    const v = !isDone(key);
    try {
      await setDone(key, v);
      btn.className = 'btn ' + (v ? 'done pop' : 'primary'); btn.replaceChildren(...(v ? [icon('check', 16), 'Seção estudada'] : ['Marcar seção como estudada']));
      document.querySelectorAll(`a[data-sec="${s.id}"]`).forEach(a => { a.classList.toggle('done', v); a.querySelector('.toc-n')?.replaceChildren(v ? icon('check', 12) : String(i + 1)); });
      markTrack(l, s.id, v);
      if (v) toast('Seção marcada como estudada');
    } catch (e) { toast(e.message, 'err'); }
  };
  const nav = h('footer', {class: 'nb-foot'}, btn,
    h('span', {class: 'spacer'}),
    i > 0 ? h('a', {class: 'btn ghost', href: `#academy/${l.lesson_id}/${l.sections[i - 1].id}`}, icon('back', 16), 'Anterior') : null,
    i < l.sections.length - 1 ? h('a', {class: 'btn ghost', href: `#academy/${l.lesson_id}/${l.sections[i + 1].id}`}, 'Próxima', icon('chevron', 16)) : h('a', {class: 'btn ghost', href: `#academy/${l.lesson_id}/praticar`}, 'Praticar', icon('chevron', 16)));
  sec.append(nav);
  return sec;
}

export function block(b, l) {
  const wrap = h('div', {class: `blk blk-${b.type}` + (b.tone ? ' tone-' + b.tone : ''), 'data-reveal': ''});
  const head = (b.title || b.origin) ? h('div', {class: 'blk-head'}, b.title ? h('h3', {}, b.title) : null, b.origin ? originBadge(b.origin) : null) : null;
  switch (b.type) {
    case 'text': wrap.append(h('p', {html: md(b.text)}), b.origin && b.origin !== 'aula' ? originBadge(b.origin) : null); return wrap;
    case 'callout': wrap.append(head, h('p', {html: md(b.text)})); return wrap;
    case 'list': wrap.append(head, h('ul', {}, b.items.map(t => h('li', {html: md(t)})))); return wrap;
    case 'steps': wrap.append(head, h('ol', {class: 'steps'}, b.items.map((s, i) => h('li', {}, h('span', {class: 'step-n'}, String(i + 1)), h('div', {}, h('strong', {}, s.t), h('p', {}, s.d)))))); return wrap;
    case 'defs': wrap.append(head, h('dl', {class: 'defs'}, b.items.flatMap(d => [h('dt', {}, d.t), h('dd', {html: md(d.d)})]))); return wrap;
    case 'compare': wrap.append(head, h('div', {class: 'compare'}, [b.left, b.right].map((side, i) => h('div', {class: 'cmp ' + (i ? 'yes' : 'no')}, h('strong', {}, side.label), h('ul', {}, side.items.map(t => h('li', {}, t))))))); return wrap;
    case 'code': {
      const pre = h('pre', {class: 'code', tabindex: '0'}, h('code', {}, b.code));
      const copy = h('button', {class: 'btn ghost sm copy'}, 'Copiar');
      copy.onclick = async () => { try { await navigator.clipboard.writeText(b.code); copy.textContent = 'Copiado'; setTimeout(() => copy.textContent = 'Copiar', 1500); } catch { toast('Cópia indisponível', 'err'); } };
      wrap.append(h('div', {class: 'blk-head'}, b.title ? h('h3', {}, b.title) : null, badge(b.lang), b.origin ? originBadge(b.origin) : null, h('span', {class: 'spacer'}), copy), pre); return wrap;
    }
    case 'ide': return ideBlock(wrap, b);
    case 'table': {
      const max = b.bar ? Math.max(...b.bar) : 0;
      const t = h('table', {}, h('thead', {}, h('tr', {}, b.head.map(x => h('th', {scope: 'col'}, x)))),
        h('tbody', {}, b.rows.map((r, i) => h('tr', {}, r.map((cell, j) => j === 0 ? h('th', {scope: 'row'}, cell) : h('td', {}, b.bar && j === r.length - 1 ? h('span', {class: 'cell-bar'}, h('i', {style: {'--w': (b.bar[i] / max)}}), cell) : cell))))));
      wrap.append(head, h('div', {class: 'table-wrap', tabindex: '0', role: 'region', 'aria-label': b.title || 'Tabela'}, t)); return wrap;
    }
    case 'principles': wrap.append(head, h('div', {class: 'principles'}, b.items.map(x => h('button', {class: 'principle', onclick: () => openConcept(l, x.c)},
      h('span', {class: 'pn'}, String(x.n)), h('span', {class: 'pt'}, h('strong', {}, x.aula), h('em', {}, x.istqb), h('small', {}, x.d)))))); return wrap;
    case 'pyramid': wrap.append(head, h('div', {class: 'pyr-wrap'}, h('div', {class: 'pyramid', role: 'list'}, b.layers.map((x, i) => h('button', {role: 'listitem', class: 'pyr-layer' + (i === 0 ? ' cloud' : ''), style: {'--i': i, '--n': b.layers.length}, onclick: () => openConcept(l, x.c)}, h('strong', {}, x.k), h('small', {}, x.d)))),
      h('div', {class: 'pyr-axis', 'aria-hidden': 'true'}, h('span', {}, b.axis[1]), h('i'), h('span', {}, b.axis[0])))); return wrap;
    case 'practice-link': wrap.append(h('p', {html: md(b.text)}), h('a', {class: 'btn primary', href: `#academy/${l.lesson_id}/praticar`}, 'Ir para Praticar', icon('chevron', 16))); return wrap;
    default: wrap.append(h('p', {}, b.text || '')); return wrap;
  }
}

/* ---------- Conceitos ---------- */
function conceptsTab(p, l) {
  const q = h('input', {type: 'search', class: 'field', placeholder: 'Buscar conceito em português ou inglês', 'aria-label': 'Buscar conceitos'});
  const secSel = h('select', {class: 'field', 'aria-label': 'Filtrar por seção'}, h('option', {value: ''}, 'Todas as seções'), l.sections.filter(s => s.concepts.length).map(s => h('option', {value: s.id}, s.title)));
  const stSel = h('select', {class: 'field', 'aria-label': 'Filtrar por situação'}, h('option', {value: ''}, 'Todos'), h('option', {value: 'todo'}, 'A dominar'), h('option', {value: 'done'}, 'Dominados'));
  const count = h('p', {class: 'muted small', role: 'status'});
  const grid = h('div', {class: 'concept-grid'});
  p.append(h('div', {class: 'filters'}, q, secSel, stSel), count, grid);
  const draw = () => {
    grid.replaceChildren();
    const items = l.concepts.filter(c => norm(`${c.pt} ${c.en} ${c.editorial_explanation} ${c.taught || ''}`).includes(norm(q.value)) && (!secSel.value || c.section === secSel.value || (l.sections.find(s => s.id === secSel.value)?.concepts || []).includes(c.id)) && (!stSel.value || (stSel.value === 'done') === isDone(K.concept(l, c.id))));
    count.textContent = `${items.length} de ${l.concepts.length} conceitos`;
    for (const c of items) grid.append(h('button', {class: 'concept-card' + (isDone(K.concept(l, c.id)) ? ' done' : ''), 'data-reveal': '', onclick: () => openConcept(l, c.id)},
      h('span', {class: 'cc-top'}, h('span', {class: 'dots', 'aria-label': `Dificuldade ${c.difficulty} de 3`}, [1, 2, 3].map(n => h('i', {class: n <= c.difficulty ? 'on' : ''}))), isDone(K.concept(l, c.id)) ? h('span', {class: 'tick'}, icon('check', 14)) : null),
      h('strong', {}, c.pt), h('em', {}, c.en), h('span', {class: 'cc-text'}, c.taught || c.editorial_explanation)));
    if (!items.length) grid.append(h('div', {class: 'empty'}, h('p', {}, 'Nenhum conceito encontrado com esses filtros.')));
    reveal(grid);
  };
  q.oninput = secSel.onchange = stSel.onchange = draw; draw();
}

export function openConcept(l, id) {
  const c = l.concepts.find(x => x.id === id); if (!c) return;
  document.querySelector('dialog.sheet')?.remove();
  const key = K.concept(l, c.id);
  const guide = S.catalog.find(x => x.id === c.guide_section);
  const sec = l.sections.find(s => s.id === c.section);
  const qs = l.questions.filter(q => q.concept_id === c.id);
  const ex = l.examples.filter(e => e.concept_id === c.id);
  const done = h('button', {class: 'btn ' + (isDone(key) ? 'done' : 'primary'), disabled: !S.repo}, isDone(key) ? [icon('check', 16), 'Dominado'] : 'Marcar como dominado');
  done.onclick = async () => { const v = !isDone(key); try { await setDone(key, v); done.className = 'btn ' + (v ? 'done pop' : 'primary'); done.replaceChildren(...(v ? [icon('check', 16), 'Dominado'] : ['Marcar como dominado'])); document.querySelectorAll('.concept-card, .chip').forEach(() => {}); } catch (e) { toast(e.message, 'err'); } };
  const copy = h('button', {class: 'btn ghost sm'}, 'Copiar link');
  copy.onclick = async () => { try { await navigator.clipboard.writeText(location.href.split('#')[0] + `#academy/${l.lesson_id}/${c.id}`); toast('Link copiado'); } catch { toast('Cópia indisponível', 'err'); } };
  const close = h('button', {class: 'icon-btn', 'aria-label': 'Fechar'}, icon('x'));
  const d = h('dialog', {class: 'sheet', 'aria-labelledby': 'sheet-t'},
    h('header', {class: 'sheet-head'}, h('div', {}, h('h2', {id: 'sheet-t'}, c.pt), h('p', {class: 'en'}, c.en + (sec ? ` · ${sec.title}` : ''))), close),
    h('div', {class: 'sheet-body', tabindex: '-1', autofocus: true},
      c.taught ? h('section', {class: 'blk tone-key'}, h('div', {class: 'blk-head'}, h('h3', {}, 'Como foi apresentado'), originBadge('aula')), h('p', {}, c.taught)) : null,
      h('section', {}, h('h3', {}, 'Definição de estudo'), h('p', {}, c.editorial_explanation)),
      c.istqb?.practice ? h('section', {}, h('h3', {}, 'Na prática'), h('p', {}, c.istqb.practice)) : null,
      c.pitfall ? h('section', {class: 'blk tone-warn'}, h('h3', {}, 'Erro comum'), h('p', {}, c.pitfall)) : null,
      ex.length ? h('section', {}, h('h3', {}, 'Exemplos'), h('ul', {}, ex.map(e => h('li', {}, h('strong', {}, e.title + ': '), e.summary)))) : null,
      qs.length ? h('section', {}, h('h3', {}, 'Perguntas relacionadas'), qs.map(q => accordion(q.question, h('p', {}, q.answer)))) : null,
      h('section', {class: 'ref'}, h('h3', {}, 'Referência ISTQB CTFL 4.0'),
        h('p', {}, `Seções ${c.istqb?.ctfl_sections?.join(', ') || '—'} · ${c.istqb?.learning_objectives?.join(', ') || ''} · ${c.istqb?.k_levels?.join(', ') || ''}`),
        h('p', {class: 'muted small'}, 'Mapeamento editorial: confira no syllabus oficial.'))),
    h('footer', {class: 'sheet-foot'}, done, copy, sec ? h('a', {class: 'btn ghost sm', href: `#academy/${l.lesson_id}/${sec.id}`}, 'Ver no caderno') : null, guide ? h('a', {class: 'btn ghost sm', href: 'legacy.html#' + guide.id}, 'Guia QA') : null));
  const shut = () => { d.classList.add('closing'); setTimeout(() => { d.close(); d.remove(); }, reduced() ? 0 : 220); };
  close.onclick = shut;
  d.addEventListener('cancel', e => { e.preventDefault(); shut(); });
  d.addEventListener('click', e => { if (e.target === d) shut(); });
  d.addEventListener('close', () => { if (document.activeElement === document.body) document.getElementById('main')?.focus({preventScroll: true}); });
  document.body.append(d); d.showModal();
}

/* ---------- Perguntas ---------- */
function questionsTab(p, l) {
  p.append(h('p', {class: 'muted', 'data-reveal': ''}, 'Perguntas feitas durante a aula, agrupadas por conceito. As respostas são resumos de estudo; quando a resposta depende do projeto, o texto indica isso.'));
  const q = h('input', {type: 'search', class: 'field', placeholder: 'Buscar nas perguntas', 'aria-label': 'Buscar perguntas'});
  const list = h('div', {class: 'qa-list'});
  const count = h('p', {class: 'muted small', role: 'status'});
  p.append(h('div', {class: 'filters'}, q), count, list);
  const draw = () => {
    list.replaceChildren();
    const items = l.questions.filter(x => norm(x.question + ' ' + x.answer).includes(norm(q.value)));
    count.textContent = `${items.length} perguntas`;
    const groups = new Map();
    for (const x of items) { const c = l.concepts.find(c => c.id === x.concept_id); const k = c?.pt || 'Outros'; groups.set(k, [...(groups.get(k) || []), x]); }
    const order = l.concepts.map(c => c.pt);
    for (const [k, qs] of [...groups.entries()].sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]))) {
      const cid = qs[0].concept_id;
      list.append(h('div', {class: 'qa-group', 'data-reveal': ''}, h('div', {class: 'qa-group-head'}, h('h2', {}, k), h('button', {class: 'btn ghost sm', onclick: () => openConcept(l, cid)}, 'Ver conceito')),
        qs.map(x => accordion(x.question, h('div', {}, h('p', {}, x.answer), h('p', {class: 'muted small'}, 'Resposta resumida do registro do caderno.'))))));
    }
    reveal(list);
  };
  q.oninput = draw; draw();
}

/* ---------- Praticar ---------- */
function practiceTab(p, l) { mountPractice(p, {lesson: l}); }

/* ---------- Exemplos e ferramentas ---------- */
function examplesTab(p, l) {
  p.append(h('h2', {'data-reveal': ''}, 'Exemplos'));
  const g = h('div', {class: 'example-grid'});
  for (const e of [...l.examples].sort((a, b) => (a.origin === 'aula' ? 0 : 1) - (b.origin === 'aula' ? 0 : 1))) {
    const c = l.concepts.find(x => x.id === e.concept_id);
    g.append(h('article', {class: 'card example', 'data-reveal': ''}, h('div', {class: 'blk-head'}, h('h3', {}, e.title), originBadge(e.origin)), h('p', {}, e.summary),
      h('div', {class: 'row'}, c ? h('button', {class: 'chip', onclick: () => openConcept(l, c.id)}, c.pt) : null, e.section ? h('a', {class: 'link sm', href: `#academy/${l.lesson_id}/${e.section}`}, 'Ver no caderno') : null)));
  }
  p.append(g, h('h2', {'data-reveal': ''}, 'Ferramentas e tecnologias citadas'), h('p', {class: 'muted', 'data-reveal': ''}, 'Citadas como contexto. A escolha de ferramenta depende do projeto.'));
  p.append(h('div', {class: 'tools'}, l.tools.map(t => h('div', {class: 'tool', 'data-reveal': ''}, h('strong', {}, t.name), h('small', {}, t.context)))));
}

/* ---------- Mock de IDE (VS Code: explorador + visualizador + copiar + baixar .zip) ---------- */
function ideBadge(path) {
  if (path.endsWith('.json')) return '{}';
  if (path.endsWith('.js') || path.endsWith('.mjs')) return 'JS';
  if (path.endsWith('.ts')) return 'TS';
  if (path.endsWith('.feature')) return 'BD';
  if (path.endsWith('.gitignore')) return 'GI';
  return 'TX';
}

function buildTree(files) {
  const root = {folders: new Map(), files: []};
  for (const f of files) {
    const parts = f.path.split('/');
    let cur = root;
    for (let i = 0; i < parts.length - 1; i++) {
      if (!cur.folders.has(parts[i])) cur.folders.set(parts[i], {folders: new Map(), files: []});
      cur = cur.folders.get(parts[i]);
    }
    cur.files.push({name: parts[parts.length - 1], file: f});
  }
  return root;
}

const CRC_TBL = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[i] = c >>> 0;
  }
  return t;
})();

function crc32(bytes) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) c = CRC_TBL[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function makeZip(rootName, files) {
  const enc = new TextEncoder();
  const locals = [], centrals = [];
  let offset = 0;
  for (const f of files) {
    const name = enc.encode(`${rootName}/${f.path}`);
    const data = enc.encode(f.code);
    const crc = crc32(data);
    const lh = new Uint8Array(30 + name.length);
    const lv = new DataView(lh.buffer);
    lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(6, 0x0800, true);
    lv.setUint32(14, crc, true); lv.setUint32(18, data.length, true); lv.setUint32(22, data.length, true);
    lv.setUint16(26, name.length, true); lh.set(name, 30);
    locals.push(lh, data);

    const ch = new Uint8Array(46 + name.length);
    const cv = new DataView(ch.buffer);
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true);
    cv.setUint32(16, crc, true); cv.setUint32(20, data.length, true); cv.setUint32(24, data.length, true);
    cv.setUint16(28, name.length, true); cv.setUint32(42, offset, true); ch.set(name, 46);
    centrals.push(ch);
    offset += lh.length + data.length;
  }
  const cdSize = centrals.reduce((a, x) => a + x.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true);
  ev.setUint32(12, cdSize, true); ev.setUint32(16, offset, true);
  return new Blob([...locals, ...centrals, eocd], {type: 'application/zip'});
}

function ideBlock(wrap, b) {
  if (b.title || b.origin) wrap.append(h('div', {class: 'blk-head'}, b.title ? h('h3', {}, b.title) : null, b.origin ? originBadge(b.origin) : null));
  const shell = h('div', {class: 'ide-shell', role: 'region', 'aria-label': b.title || 'Explorador de código'});
  const treeEl = h('aside', {class: 'ide-tree', 'aria-label': 'Pastas e arquivos do projeto'});
  const pathEl = h('span', {class: 'ide-path'}, 'Carregando...');
  const copyBtn = h('button', {class: 'ide-btn copy', type: 'button'}, 'Copiar arquivo');
  const dlBtn = h('button', {class: 'ide-btn primary ide-dl', type: 'button'}, 'Baixar projeto (.zip)');
  const codeEl = h('pre', {class: 'ide-code', tabindex: '0'});
  const viewEl = h('div', {class: 'ide-view'},
    h('div', {class: 'ide-bar'}, pathEl, h('div', {class: 'ide-actions'}, copyBtn, dlBtn)),
    codeEl);
  shell.append(treeEl, viewEl);
  wrap.append(shell);

  const mount = (projName, files, defaultPath) => {
    if (!files?.length) { pathEl.textContent = 'Nenhum arquivo disponível'; return; }
    let active = files.find(f => f.path === defaultPath) || files[0];
    const btns = new Map();

    const show = f => {
      active = f;
      pathEl.textContent = f.path;
      btns.forEach((el, p) => { el.classList.toggle('on', p === f.path); el.setAttribute('aria-current', p === f.path ? 'true' : 'false'); });
      const lines = f.code.replace(/\n$/, '').split('\n');
      codeEl.replaceChildren(...lines.map((ln, i) =>
        h('div', {class: 'ide-line'}, h('span', {class: 'ide-ln', 'aria-hidden': 'true'}, String(i + 1)), h('span', {class: 'ide-lt'}, ln || ' '))));
    };

    const renderNode = (node, container) => {
      for (const [name, sub] of [...node.folders.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
        const box = h('div', {class: 'ide-folder-items'});
        renderNode(sub, box);
        container.append(h('details', {class: 'ide-folder', open: true}, h('summary', {}, name), box));
      }
      for (const item of [...node.files].sort((a, b) => a.name.localeCompare(b.name))) {
        const btn = h('button', {class: 'ide-file', type: 'button', onclick: () => show(item.file)},
          h('span', {class: 'ide-ext', 'aria-hidden': 'true'}, ideBadge(item.file.path)),
          h('span', {}, item.name));
        btns.set(item.file.path, btn);
        container.append(btn);
      }
    };

    treeEl.replaceChildren(h('div', {class: 'ide-root'}, projName));
    renderNode(buildTree(files), treeEl);
    show(active);

    copyBtn.onclick = async () => {
      try {
        await navigator.clipboard.writeText(active.code);
        copyBtn.textContent = 'Copiado!';
        setTimeout(() => { copyBtn.textContent = 'Copiar arquivo'; }, 1500);
      } catch { toast('Cópia indisponível', 'err'); }
    };
    dlBtn.onclick = () => {
      const blob = makeZip(projName, files);
      const url = URL.createObjectURL(blob);
      const a = h('a', {href: url, download: `${projName}.zip`});
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast(`Download iniciado: ${projName}.zip`);
    };
  };

  if (b.files?.length) {
    mount(b.project_name || 'projeto', b.files, b.default_file);
  } else if (b.files_src) {
    fetch(b.files_src).then(r => r.json()).then(d => mount(b.project_name || d.project_name || 'projeto', d.files || [], b.default_file || d.default_file))
      .catch(() => { pathEl.textContent = 'Não foi possível carregar os arquivos do projeto.'; });
  }
  return wrap;
}
