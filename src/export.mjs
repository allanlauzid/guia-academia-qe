// Exportação em PDF por CSS de impressão (window.print): o navegador gera um PDF com texto selecionável e pesquisável,
// offline e sem serviços externos. Uma só fonte de conteúdo: os mesmos JSON que a tela usa.
// Modalidades: completo, resumo (só com resumo editorial) e caderno de estudos. "Minha apostila" reutiliza os mesmos construtores.
import {h, md, icon, toast} from './ui.mjs';
import {S} from './store.mjs';

const AREA = {guia: 'Guia QA', academia: 'Academia QE', alunos: 'Material dos alunos'};
const slug = s => String(s).normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').split('-').slice(0, 5).join('-');
const fmt = iso => new Intl.DateTimeFormat('pt-BR', {dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Recife'}).format(new Date(iso));
const fmtDay = iso => new Intl.DateTimeFormat('pt-BR', {dateStyle: 'long', timeZone: 'UTC'}).format(new Date(iso + 'T12:00:00Z'));
const appVersion = () => S.build?.app_version || S.release?.app_version || '';
const contentVersion = () => S.build?.content_version || '';

/** Resolve o conteúdo exportável: um módulo do Guia ou uma aula. Novos módulos e aulas ficam elegíveis automaticamente. */
export async function resolveItem({kind, id}) {
  if (kind === 'guia') {
    const {loadModule} = await import('./guide.mjs');
    const doc = await loadModule(id); if (!doc) throw Error('Módulo indisponível offline: abra-o uma vez com internet.');
    return {kind, id, area: 'guia', number: doc.number, title: doc.title, doc, updated: doc.updated_at || S.build?.content_updated_at?.slice(0, 10), hasSummary: !!doc.summary?.length, hasExercises: /<details/.test(doc.html), url: `${location.origin}${location.pathname}#guia/${id}`};
  }
  const l = S.lessons.find(x => x.lesson_id === id); if (!l) throw Error('Aula não encontrada.');
  return {kind, id, area: 'academia', number: String(l.number).padStart(2, '0'), title: l.title, lesson: l, updated: l.date, hasSummary: true, hasExercises: !!l.exercises?.length, url: `${location.origin}${location.pathname}#academy/${id}`};
}

export const fileName = (it, mode) => `${it.kind === 'guia' ? 'guia-qa-cap' : 'academia-qe-aula'}${it.number}-${slug(it.title)}${mode === 'resumo' ? '-resumo' : mode === 'caderno' ? '-caderno' : ''}-v${appVersion()}`;

/* ---------- Construção do documento ---------- */
function lines(n) { return h('div', {class: 'pd-lines', style: {'--n': n}, 'aria-hidden': 'true'}); }
function metaLine(it, at) {
  return h('p', {class: 'pd-meta'}, `${AREA[it.area]} · ${it.kind === 'guia' ? 'Módulo' : 'Aula'} ${it.number} · App v${appVersion()} · conteúdo ${contentVersion()} · conteúdo atualizado em ${it.updated ? fmtDay(it.updated) : 'data não registrada'} · gerado em ${fmt(at)} (America/Recife; ${at.replace('.000', '')} UTC) · `, h('a', {href: it.url}, it.url));
}

async function guideBody(it, o) {
  const {enhance} = await import('./guide.mjs');
  const box = h('div', {class: 'prose guide-body'});
  if (o.mode === 'resumo') {
    box.append(h('h2', {}, 'Resumo para revisão'), h('ul', {}, it.doc.summary.map(s => h('li', {html: md(s)}))));
  } else {
    box.innerHTML = it.doc.html;
    enhance(box, it.id, {interactive: false, asides: it.doc.asides || {}});
    // Simuladores e campos interativos viram uma descrição estática
    box.querySelectorAll('label:has(input),label:has(select),button,output,pre#apiResult').forEach(e => e.remove());
    box.querySelectorAll('textarea').forEach(t => t.replaceWith(h('div', {class: 'pd-answer'}, h('small', {}, 'Sua resposta:'), lines(8))));
    box.querySelectorAll('#bvaOutput,#riskResult').forEach(e => e.remove());
    box.querySelectorAll('h3').forEach(hd => { if (/Simulador/.test(hd.textContent)) hd.after(h('p', {class: 'pd-note'}, `Simulador interativo disponível no app: ${it.url}. No papel, use os exemplos de entrada e os resultados descritos no texto.`)); });
    // Exercícios: respostas viram gabarito opcional; no caderno ganham espaço para resposta
    box.querySelectorAll('details').forEach(d => {
      const sum = d.querySelector('summary'), ans = [...d.childNodes].filter(n => n !== sum);
      const isAnswer = /resposta|solução|gabarito/i.test(sum?.textContent || '') || d.classList.contains('practice');
      const wrap = h('div', {class: 'pd-ex'});
      if (!/^ver /i.test(sum?.textContent || '')) wrap.append(h('p', {class: 'pd-ex-q'}, h('strong', {}, sum?.textContent || '')));
      if (o.mode === 'caderno' && isAnswer) wrap.append(lines(5));
      if (!isAnswer || o.answers) wrap.append(h('div', {class: isAnswer ? 'pd-key' : ''}, isAnswer ? h('small', {}, 'Gabarito: ') : null, ...ans));
      d.replaceWith(wrap);
    });
    const ex = box.querySelector('#exercicios');
    if (!o.exercises && ex) { while (ex.nextSibling) ex.nextSibling.remove(); ex.remove(); }
    if (it.doc.summary?.length && o.mode !== 'caderno') box.append(h('section', {class: 'summary-box'}, h('h3', {}, 'Resumo para revisão'), h('ul', {}, it.doc.summary.map(s => h('li', {html: md(s)})))));
  }
  if (o.refs && it.doc.references?.length) box.append(h('h3', {}, 'Referências'), h('ul', {}, it.doc.references.map(s => h('li', {html: md(s)}))));
  return box;
}

async function lessonBody(it, o) {
  const {block} = await import('./lesson.mjs');
  const l = it.lesson, box = h('div', {class: 'prose'});
  box.append(h('p', {class: 'lede'}, l.overview), h('h2', {}, 'Objetivos de aprendizagem'), h('ul', {}, l.objectives.map(x => h('li', {}, x))));
  if (o.mode === 'resumo') {
    box.append(h('h2', {}, 'Mapa da aula'), h('ol', {}, l.sections.map(s => h('li', {}, h('strong', {}, s.title + ': '), s.summary))));
    box.append(h('h2', {}, 'Conceitos essenciais'), h('dl', {class: 'defs'}, l.concepts.flatMap(c => [h('dt', {}, `${c.pt} (${c.en})`), h('dd', {}, c.editorial_explanation, c.pitfall ? h('small', {}, h('br'), 'Atenção: ' + c.pitfall) : null)])));
  } else {
    for (const s of l.sections) {
      const sec = h('section', {class: 'pd-section'}, h('h2', {}, s.title), h('p', {class: 'muted'}, s.summary));
      for (const b of s.blocks) { const el = block(b, l); el.querySelectorAll('button.copy, a.btn').forEach(x => x.remove()); el.removeAttribute('data-reveal'); sec.append(el); }
      if (o.mode === 'caderno' && o.notes) sec.append(h('div', {class: 'pd-notes'}, h('small', {}, 'Anotações'), lines(6)));
      box.append(sec);
    }
    box.append(h('h2', {}, 'Conceitos'), h('dl', {class: 'defs'}, l.concepts.flatMap(c => [h('dt', {}, `${c.pt} (${c.en})`), h('dd', {}, c.editorial_explanation)])));
  }
  if (o.exercises && l.exercises?.length) {
    box.append(h('h2', {}, 'Exercícios'));
    l.exercises.forEach((e, i) => box.append(h('div', {class: 'pd-ex'}, h('p', {class: 'pd-ex-q'}, h('strong', {}, `${i + 1}. ${e.title}`), ' ', h('span', {html: md(e.prompt)})), o.mode === 'caderno' ? lines(7) : null, o.answers ? h('div', {class: 'pd-key'}, h('small', {}, 'Gabarito: '), h('span', {html: md(e.answer)})) : null)));
  }
  if (o.mode !== 'resumo' && l.questions?.length) {
    box.append(h('h2', {}, o.mode === 'caderno' ? 'Questões de revisão' : 'Perguntas da aula'));
    box.append(h('ol', {class: 'pd-qa'}, l.questions.map(q => h('li', {}, h('strong', {}, q.question), o.mode === 'caderno' ? lines(3) : null, o.mode !== 'caderno' || o.answers ? h('p', {class: o.mode === 'caderno' ? 'pd-key' : ''}, q.answer) : null))));
  }
  if (o.refs) box.append(h('p', {class: 'muted small'}, l.provenance_note));
  return box;
}

/** Monta um capítulo (um módulo ou uma aula) para o documento impresso. */
export async function chapter(it, o, at) {
  const sec = h('section', {class: 'pd-chapter', 'data-area': it.area},
    h('header', {class: 'pd-head'}, h('p', {class: 'pd-kicker'}, `Guia Academia QE · ${AREA[it.area]} · ${it.kind === 'guia' ? 'Módulo' : 'Aula'} ${it.number}`), h('h1', {}, it.title),
      o.mode !== 'completo' ? h('p', {class: 'pd-sub'}, o.mode === 'resumo' ? 'Resumo para revisão' : 'Caderno de estudos') : null, metaLine(it, at)));
  sec.append(it.kind === 'guia' ? await guideBody(it, o) : await lessonBody(it, o));
  if (o.mode === 'caderno' && o.notes) sec.append(h('div', {class: 'pd-notes page'}, h('h2', {}, 'Anotações'), lines(26)));
  return sec;
}

/** Abre o diálogo de impressão com o documento montado. */
export async function printDoc({items, o, title, cover = false}) {
  const at = new Date().toISOString().replace(/\.\d+Z$/, '.000Z');
  const root = h('div', {id: 'print-root', class: 'print-doc' + (o.economy ? ' economy' : ''), lang: 'pt-BR'});
  const style = h('style', {}, `@page{size:${o.paper === 'letter' ? 'letter' : 'A4'};margin:18mm 16mm 20mm;@bottom-left{content:"Guia Academia QE · ${title.replace(/"/g, "'")}";font:8pt "Atkinson Hyperlegible Next",sans-serif;color:#555}@bottom-right{content:"Página " counter(page) " de " counter(pages);font:8pt "Atkinson Hyperlegible Next",sans-serif;color:#555}}`);
  if (cover) {
    root.append(h('section', {class: 'pd-cover'}, h('p', {class: 'pd-kicker'}, 'Guia Academia QE · Material independente de estudo'), h('h1', {}, title),
      h('p', {class: 'pd-sub'}, {completo: 'Apostila completa', resumo: 'Resumos para revisão', caderno: 'Caderno de estudos'}[o.mode]),
      h('p', {class: 'pd-meta'}, `App v${appVersion()} · conteúdo ${contentVersion()} · gerada em ${fmt(at)} (America/Recife)`),
      h('h2', {}, 'Sumário'), h('ol', {class: 'pd-toc'}, items.map(it => h('li', {'data-area': it.area}, h('span', {class: 'pd-toc-area'}, AREA[it.area]), ` ${it.kind === 'guia' ? 'Módulo' : 'Aula'} ${it.number} · ${it.title}`)))));
  }
  for (const it of items) root.append(await chapter(it, o, at));
  root.append(h('p', {class: 'pd-legal'}, 'Projeto educacional independente, sem vínculo oficial com a Accenture ou com o ISTQB/BSTQB. Conteúdo das aulas registrado sem nomes ou dados de clientes.'));
  document.getElementById('print-root')?.remove(); document.getElementById('print-style')?.remove();
  style.id = 'print-style';
  document.head.append(style); document.body.append(root); document.body.classList.add('printing');
  const prevTitle = document.title; document.title = items.length === 1 && !cover ? fileName(items[0], o.mode) : `apostila-${slug(title)}-v${appVersion()}`;
  const done = () => { document.body.classList.remove('printing'); root.remove(); style.remove(); document.title = prevTitle; removeEventListener('afterprint', done); };
  addEventListener('afterprint', done);
  await document.fonts?.ready;
  if (window.__noPrint) return root; // usado pelos testes automatizados
  window.print();
  return root;
}

/** Botão "Imprimir / Salvar PDF" com as opções de exportação. */
export function exportButton(ref) {
  return h('button', {class: 'btn ghost sm', type: 'button', 'aria-haspopup': 'dialog', onclick: () => exportDialog(ref)}, icon('print', 16), h('span', {}, 'Imprimir / Salvar PDF'));
}

export async function exportDialog(ref) {
  let it; try { it = await resolveItem(ref); } catch (e) { toast(e.message, 'err'); return; }
  const modes = [['completo', 'Capítulo completo'], ...(it.hasSummary ? [['resumo', 'Resumo para revisão']] : []), ['caderno', 'Caderno de estudos (com espaço para respostas)']];
  const f = h('form', {method: 'dialog', class: 'export-form'});
  const radio = (name, v, label, checked) => h('label', {class: 'ck'}, h('input', {type: 'radio', name, value: v, checked}), label);
  const check = (name, label, checked = true) => h('label', {class: 'ck'}, h('input', {type: 'checkbox', name, checked}), label);
  f.append(h('fieldset', {}, h('legend', {}, 'Modalidade'), modes.map(([v, t], i) => radio('mode', v, t, i === 0))),
    h('fieldset', {}, h('legend', {}, 'Incluir'), it.hasExercises ? check('exercises', 'Exercícios') : null, it.hasExercises ? check('answers', 'Gabarito', false) : null, check('refs', 'Referências'), check('notes', 'Espaços para anotações (caderno)', false)),
    h('fieldset', {}, h('legend', {}, 'Papel'), radio('paper', 'a4', 'A4', true), radio('paper', 'letter', 'Carta (Letter)', false), check('economy', 'Impressão econômica (menos cor e fundos)', false)),
    h('p', {class: 'muted small'}, 'O PDF é gerado pelo seu navegador, sem enviar nada para a internet. Na janela de impressão, escolha "Salvar como PDF". Nome sugerido: ', h('code', {}, fileName(it, 'completo') + '.pdf')),
    h('div', {class: 'row end'}, h('button', {class: 'btn ghost', value: 'cancel', formnovalidate: true}, 'Cancelar'), h('button', {class: 'btn primary', value: 'ok'}, icon('print', 16), 'Imprimir / Salvar PDF')));
  const d = h('dialog', {class: 'dlg', 'aria-labelledby': 'exp-t'}, h('h2', {id: 'exp-t'}, `Exportar: ${it.title}`), f);
  d.addEventListener('close', async () => {
    const ok = d.returnValue === 'ok', fd = new FormData(f); d.remove();
    if (!ok) return;
    const o = {mode: fd.get('mode'), exercises: !it.hasExercises || fd.has('exercises'), answers: fd.has('answers'), refs: fd.has('refs'), notes: fd.has('notes'), paper: fd.get('paper'), economy: fd.has('economy')};
    try { await printDoc({items: [it], o, title: it.title}); } catch (e) { toast(e.message, 'err'); }
  });
  document.body.append(d); d.showModal();
}

/* ---------- Minha apostila ---------- */
const KEY = 'guia-qa-apostila';
const loadSel = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } };
const saveSel = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} };

export function viewApostila() {
  const {groups = []} = S.guia || {};
  const all = [...S.lessons.map(l => ({kind: 'academia', id: l.lesson_id, label: `Aula ${String(l.number).padStart(2, '0')} · ${l.title}`, cat: 'Academia QE'})),
    ...groups.flatMap(g => g.modules.map(id => { const c = S.catalog.find(x => x.id === id); return {kind: 'guia', id, label: c?.title || id, cat: 'Guia QA · ' + g.title}; }))];
  const st = loadSel() || {title: 'Minha apostila de QA', items: [], o: {mode: 'completo', exercises: true, answers: false, refs: true, notes: false, paper: 'a4', economy: false}};
  const root = h('div', {class: 'page'});
  root.append(h('nav', {class: 'crumbs', 'aria-label': 'Você está em'}, h('ol', {}, h('li', {}, h('a', {href: '#study'}, 'Meu estudo')), h('li', {}, h('span', {'aria-current': 'page'}, 'Minha apostila')))),
    h('header', {class: 'page-head'}, h('h1', {}, 'Minha apostila'), h('p', {class: 'lede'}, 'Escolha aulas e módulos, ordene e gere um único PDF com capa e sumário. A seleção fica salva neste navegador.')));
  const titleIn = h('input', {class: 'field', value: st.title, 'aria-label': 'Título da apostila'});
  const q = h('input', {type: 'search', class: 'field', placeholder: 'Filtrar conteúdos', 'aria-label': 'Filtrar conteúdos'});
  const pick = h('div', {class: 'apost-pick'}), order = h('ol', {class: 'apost-order', 'aria-label': 'Ordem dos capítulos'});
  const persist = () => { st.title = titleIn.value; saveSel(st); };
  const key = x => x.kind + ':' + x.id;
  const drawPick = () => {
    pick.replaceChildren();
    const cats = [...new Set(all.map(x => x.cat))];
    for (const c of cats) {
      const items = all.filter(x => x.cat === c && x.label.toLowerCase().includes(q.value.toLowerCase())); if (!items.length) continue;
      const allOn = items.every(x => st.items.includes(key(x)));
      pick.append(h('fieldset', {class: 'apost-cat'}, h('legend', {}, c),
        h('button', {type: 'button', class: 'btn ghost sm', onclick: () => { items.forEach(x => { const k = key(x); if (allOn) st.items = st.items.filter(i => i !== k); else if (!st.items.includes(k)) st.items.push(k); }); persist(); draw(); }}, allOn ? 'Desmarcar categoria' : 'Selecionar categoria'),
        items.map(x => h('label', {class: 'ck'}, h('input', {type: 'checkbox', checked: st.items.includes(key(x)), onchange: e => { const k = key(x); st.items = e.target.checked ? [...st.items, k] : st.items.filter(i => i !== k); persist(); drawOrder(); }}), x.label))));
    }
  };
  const drawOrder = () => {
    order.replaceChildren(...st.items.map((k, i) => { const x = all.find(a => key(a) === k); if (!x) return null;
      const mv = d => { const j = i + d; if (j < 0 || j >= st.items.length) return; [st.items[i], st.items[j]] = [st.items[j], st.items[i]]; persist(); drawOrder(); order.children[j]?.querySelector(d < 0 ? '.up' : '.down')?.focus(); };
      return h('li', {}, h('span', {}, x.label), h('span', {class: 'row'}, h('button', {class: 'icon-btn sm up', 'aria-label': 'Subir ' + x.label, disabled: i === 0, onclick: () => mv(-1)}, icon('up', 16)), h('button', {class: 'icon-btn sm down', 'aria-label': 'Descer ' + x.label, disabled: i === st.items.length - 1, onclick: () => mv(1)}, icon('down', 16)))); }));
    if (!st.items.length) order.append(h('li', {class: 'muted'}, 'Nenhum conteúdo selecionado.'));
  };
  const draw = () => { drawPick(); drawOrder(); };
  const f = h('form', {class: 'export-form', onsubmit: async e => {
    e.preventDefault(); const fd = new FormData(f);
    st.o = {mode: fd.get('mode'), exercises: fd.has('exercises'), answers: fd.has('answers'), refs: fd.has('refs'), notes: fd.has('notes'), paper: fd.get('paper'), economy: fd.has('economy')}; persist();
    if (!st.items.length) { toast('Selecione pelo menos um conteúdo', 'err'); return; }
    try { const items = []; for (const k of st.items) { const [kind, id] = k.split(':'); const it = await resolveItem({kind: kind === 'academia' ? 'aula' : kind, id}); if (st.o.mode === 'resumo' && !it.hasSummary) continue; items.push(it); }
      await printDoc({items, o: st.o, title: titleIn.value || 'Minha apostila', cover: true}); } catch (err) { toast(err.message, 'err'); }
  }});
  const r = (n, v, t) => h('label', {class: 'ck'}, h('input', {type: 'radio', name: n, value: v, checked: st.o[n] === v}), t);
  const c = (n, t) => h('label', {class: 'ck'}, h('input', {type: 'checkbox', name: n, checked: !!st.o[n]}), t);
  f.append(h('fieldset', {}, h('legend', {}, 'Modalidade'), r('mode', 'completo', 'Completa'), r('mode', 'resumo', 'Resumos (inclui só conteúdos com resumo editorial)'), r('mode', 'caderno', 'Caderno de estudos')),
    h('fieldset', {}, h('legend', {}, 'Incluir'), c('exercises', 'Exercícios'), c('answers', 'Gabaritos'), c('refs', 'Referências'), c('notes', 'Espaços para anotações')),
    h('fieldset', {}, h('legend', {}, 'Papel'), r('paper', 'a4', 'A4'), r('paper', 'letter', 'Carta'), c('economy', 'Impressão econômica')),
    h('button', {class: 'btn primary'}, icon('print', 16), 'Gerar apostila (Imprimir / Salvar PDF)'));
  titleIn.oninput = persist; q.oninput = drawPick;
  root.append(h('div', {class: 'apost-grid'}, h('section', {}, h('h2', {}, '1. Escolha os conteúdos'), q, pick), h('section', {}, h('h2', {}, '2. Ordene e configure'), h('label', {class: 'field-label'}, 'Título', titleIn), order, f)));
  draw();
  return root;
}
