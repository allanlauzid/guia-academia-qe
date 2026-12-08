// Guia Academia QE — shell, roteamento e telas gerais. Local First: todo progresso fica neste navegador.
import {h, md, icon, bar, badge, toast, confirmDialog, reveal, norm, download, fmtDate, reduced, whenMounted} from './ui.mjs';
import {S, bus, init, change, save, rec, isDone, setDone, get, K, lessonStats, nextSection, weakConcepts, syncFromLegacy, legacyDone, reconcile} from './store.mjs';
import {viewAcademy, viewLesson, sectionTrack} from './lesson.mjs';
import {mountPractice} from './practice.mjs';
import {reset, merge} from './study.mjs';
import {snapshot, bundle, decode, restoreLegacy, replacement, factory} from './compat.mjs';
import {legacyMetrics, clearLegacyMetrics} from './legacy-metrics.mjs';
import {clearLearningLegacy, clearOffline, rememberReading, restoreReading} from './release-fixes.mjs';
import {rememberRoute, migrateCompletions} from './finalize.mjs';
import {dueCards, competence} from './adaptive.mjs';
import {mountOffline} from './pwa.mjs';

const $ = id => document.getElementById(id);
const main = $('main');
const NAV = [
  ['home', 'Início', 'home'], ['academy', 'Academia QE', 'academy'], ['acervo', 'Acervo', 'library'], ['learn', 'Guia QA', 'guide'],
  ['review', 'Revisar', 'review'], ['study', 'Meu estudo', 'user'], ['help', 'Ajuda', 'help']];
const MOBILE = {home: 'Início', academy: 'Academia', review: 'Revisar', learn: 'Guia QA', study: 'Meu estudo'};
const GROUPS = {fund: ['fund', 'lifecycle', 'static'], tech: ['techniques', 'artifacts', 'bugs'], management: ['management', 'agile'], automation: ['api', 'automation', 'nonfunctional'], practice: ['case', 'quiz', 'quick', 'lab', 'cards', 'glossary', 'extraquiz', 'study', 'sources', 'start']};
const GNAME = {fund: 'Fundamentos', tech: 'Técnicas e artefatos', management: 'Gestão e ágil', automation: 'API, automação e não funcionais', practice: 'Prática e revisão'};
const TRACKS = {qe: ['Quality Engineering', Object.values(GROUPS).flat()], ctfl: ['ISTQB CTFL (apoio)', ['fund', 'lifecycle', 'static', 'techniques', 'management', 'automation']], tm: ['ISTQB CTAL-TM (apoio)', ['management', 'bugs', 'artifacts', 'case']], practice: ['Prática profissional', ['techniques', 'lab', 'api', 'automation', 'case', 'quiz', 'cards', 'extraquiz']]};

/* ---------- Shell ---------- */
function buildNav() {
  const side = $('nav'), mob = $('mobile');
  side.replaceChildren(); mob.replaceChildren();
  NAV.forEach(([id, label, ic], i) => {
    if (i === 4) side.append(h('hr', {class: 'nav-sep'}));
    side.append(h('a', {href: '#' + id, 'data-route': id, class: 'nav-item'}, icon(ic), h('span', {}, label), id === 'review' ? h('span', {class: 'nav-count', 'data-due': '', hidden: true}) : null));
    if (MOBILE[id]) mob.append(h('a', {href: '#' + id, 'data-route': id}, h('span', {class: 'mob-ic'}, icon(ic, 22), id === 'review' ? h('span', {class: 'mob-dot', 'data-due': '', hidden: true}) : null), h('span', {}, MOBILE[id])));
  });
}
function updateDue() {
  if (!S.state) return;
  const n = dueCards(S.bank.cards, S.state).length;
  document.querySelectorAll('[data-due]').forEach(el => { el.textContent = el.classList.contains('mob-dot') ? '' : n; el.hidden = !n; });
}

/* Tema: claro, escuro ou do sistema */
function applyTheme(v) {
  const sys = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  const t = v === 'dark' || v === 'light' ? v : sys;
  document.documentElement.dataset.theme = t;
  $('theme').replaceChildren(icon(t === 'dark' ? 'sun' : 'moon'));
  $('theme').setAttribute('aria-label', t === 'dark' ? 'Usar tema claro' : 'Usar tema escuro');
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', t === 'dark' ? '#14141C' : '#F7F7FA');
}
function themePref() { try { return localStorage.getItem('guia-qa-theme') || 'auto'; } catch { return 'auto'; } }

/* ---------- Roteamento com transição ---------- */
let current = '';
const route = () => decodeURIComponent(location.hash.slice(1)) || 'home';
function render() {
  const r = route(); const [base, a, b] = r.split('/');
  try { rememberRoute(localStorage, r); if (base === 'academy' && a) localStorage.setItem('guia-qa-resume-academy', r); } catch {}
  const navKey = base === 'road' ? 'learn' : ['adaptive', 'practice'].includes(base) ? 'review' : base;
  document.querySelectorAll('[data-route]').forEach(n => n.dataset.route === navKey ? n.setAttribute('aria-current', 'page') : n.removeAttribute('aria-current'));
  let view;
  try {
    if (base === 'academy' && a) { const l = S.lessons.find(x => x.lesson_id === a); view = l ? viewLesson(l, b) : notFound(); }
    else view = ({home, academy: viewAcademy, acervo, learn: () => guide(a || 'modulos'), road: () => guide('trilhas'), review, adaptive: review, practice: review, study, help})[base]?.() || notFound();
  } catch (e) { console.error(e); view = h('div', {class: 'page'}, h('h1', {}, 'Algo deu errado'), h('p', {}, e.message)); }
  const sameLesson = base === 'academy' && a && current.split('/')[1] === a;
  const swap = () => { main.replaceChildren(view); document.title = (view.querySelector('h1')?.textContent || 'Início') + ' · Guia Academia QE'; };
  if (document.startViewTransition && !reduced() && current) {
    document.documentElement.dataset.vt = sameLesson ? 'tab' : 'page';
    document.startViewTransition(swap);
  } else swap();
  current = r;
  updateDue();
}
const notFound = () => h('div', {class: 'page'}, h('h1', {}, 'Página não encontrada'), h('p', {}, 'O endereço pode ter mudado.'), h('a', {class: 'btn primary', href: '#home'}, 'Ir para o início'));

/* ---------- Início ---------- */
function greet() { const hr = new Date().getHours(); return hr < 12 ? 'Bom dia' : hr < 18 ? 'Boa tarde' : 'Boa noite'; }
function home() {
  const root = h('div', {class: 'page home'});
  const l = S.lessons.at(-1);
  const isNew = !(S.state?.records || []).some(r => ['progress', 'attempts', 'reviews', 'history'].includes(r.kind));
  root.append(h('header', {class: 'page-head'},
    h('h1', {}, isNew ? 'Seu caderno de estudos de QA' : `${greet()}. Vamos continuar?`),
    h('p', {class: 'lede'}, isNew ? 'As aulas da Academia em cadernos, prática ativa e um guia de referência. Sem cadastro: tudo fica salvo neste navegador.' : 'Seu progresso está salvo neste dispositivo.')));
  if (isNew) root.append(h('ol', {class: 'onboard', 'data-reveal': ''},
    h('li', {}, h('span', {}, '1'), h('div', {}, h('strong', {}, 'Leia o caderno da aula'), h('small', {}, 'Na ordem em que os temas foram apresentados.'))),
    h('li', {}, h('span', {}, '2'), h('div', {}, h('strong', {}, 'Pratique'), h('small', {}, 'Flashcards, quiz e exercícios com resposta-modelo.'))),
    h('li', {}, h('span', {}, '3'), h('div', {}, h('strong', {}, 'Revise em dias diferentes'), h('small', {}, 'O app avisa quando um cartão volta para revisão.')))));
  if (l) {
    const st = lessonStats(l), nx = nextSection(l);
    let resume = null; try { resume = localStorage.getItem('guia-qa-resume-academy'); } catch {}
    const target = nx ? `#academy/${l.lesson_id}/${nx.id}` : `#academy/${l.lesson_id}/praticar`;
    root.append(h('section', {class: 'hero-card', 'data-reveal': ''},
      h('div', {class: 'hero-copy'},
        h('h2', {}, l.title),
        h('p', {class: 'hero-meta'}, `Aula ${String(l.number).padStart(2, '0')} · ${fmtDate(l.date)}`),
        h('p', {}, nx ? `Próxima seção: ${nx.title}` : 'Caderno concluído. Hora de praticar.'),
        h('div', {class: 'row'}, h('a', {class: 'btn light', href: target}, nx && st.studied ? 'Continuar estudando' : nx ? 'Começar o caderno' : 'Praticar agora', icon('chevron', 16)),
          resume && '#' + resume !== target && /^academy\/[^/]+\/./.test(resume) ? h('a', {class: 'btn on-dark', href: '#' + resume}, 'Voltar ao último ponto') : null)),
      h('div', {class: 'hero-progress'}, sectionTrack(l, {cls: 'on-dark lg'}),
        h('p', {}, h('strong', {}, `${st.studied} de ${st.sections}`), ' seções estudadas · ', h('strong', {}, String(st.concepts)), ` de ${st.conceptTotal} conceitos dominados`))));
  }
  const due = S.state ? dueCards(S.bank.cards, S.state).length : 0;
  const weak = l ? weakConcepts(l, 3) : [];
  root.append(h('h2', {class: 'section-title'}, 'Para hoje'), h('ul', {class: 'today'},
    h('li', {}, h('span', {class: 'today-ic'}, icon('review', 18)), h('div', {}, h('strong', {}, due ? `${due} ${due === 1 ? 'cartão' : 'cartões'} para revisar` : 'Revisão em dia'), h('small', {}, due ? 'Poucos minutos de flashcards. Lembrar sem consultar fixa mais do que reler.' : 'Faça um quiz misturado para manter a memória ativa.')),
      h('a', {class: 'btn ' + (due ? 'primary' : 'ghost') + ' sm', href: '#review'}, due ? 'Revisar agora' : 'Abrir quiz')),
    h('li', {}, h('span', {class: 'today-ic'}, icon('flame', 18)), h('div', {}, h('strong', {}, weak.length ? 'Pontos para reforçar' : 'Nenhuma dificuldade registrada'),
      weak.length ? h('div', {class: 'chips'}, weak.map(c => h('a', {class: 'chip', href: `#academy/${l.lesson_id}/${c.id}`}, c.pt))) : h('small', {}, 'Erros em quizzes e cartões marcados como difíceis aparecem aqui.'))),
    h('li', {}, h('span', {class: 'today-ic'}, icon('academy', 18)), h('div', {}, h('strong', {}, 'Próxima aula prevista: 09 dez 2026'), h('small', {}, 'O caderno da Aula 02 é publicado depois do encontro.')))));
  const n = S.catalog.filter(c => isDone(c.id)).length;
  root.append(h('h2', {class: 'section-title'}, 'Ambientes'));
  root.append(h('div', {class: 'envs'},
    env('#academy', 'academy', 'Academia QE', 'Cadernos das aulas, com prática.', l ? `${S.lessons.length} aula${S.lessons.length > 1 ? 's' : ''} · ${lessonStats(l).studied}/${lessonStats(l).sections} seções` : 'Em breve', 'primary'),
    env('#acervo', 'library', 'Acervo Colaborativo', 'Materiais compartilhados pela turma.', `${S.acervo?.contributions?.length || 0} materiais`),
    env('#learn', 'guide', 'Guia QA', 'Referência completa de QA e QE.', `${n}/${S.catalog.length} módulos`)));
  if (!isNew && S.state) {
    let last = 0; try { last = Number(localStorage.getItem('guia-qa-last-backup') || 0); } catch {}
    if (Date.now() - last > 7 * 864e5) root.append(h('div', {class: 'notice soft'}, icon('download', 18), h('span', {}, last ? 'Seu último backup tem mais de uma semana.' : 'Você ainda não exportou um backup do seu progresso.'), h('a', {class: 'link', href: '#study'}, 'Fazer backup')));
  }
  whenMounted(root, () => reveal(root));
  return root;
}
const env = (href, ic, t, d, meta, tone = '') => h('a', {class: 'env ' + tone, href}, h('span', {class: 'env-ic'}, icon(ic, 20)), h('span', {class: 'env-t'}, h('strong', {}, t), h('span', {}, d)), h('small', {}, meta), h('span', {class: 'env-go'}, icon('chevron', 18)));

/* ---------- Revisar ---------- */
function review() {
  const root = h('div', {class: 'page'});
  root.append(h('header', {class: 'page-head'}, h('h1', {}, 'Revisar'),
    h('p', {class: 'lede'}, 'Lembrar sem consultar fixa mais do que reler. Use os cartões em dias diferentes e o quiz misturado para alternar temas.')));
  mountPractice(root, {});
  if (S.state) {
    const mods = S.catalog.filter(c => S.bank.questions.some(q => q.module === c.id));
    const data = competence(S.state, mods).filter(x => x.total);
    if (data.length) root.append(h('section', {class: 'card perf-card'}, h('h2', {}, 'Desempenho por assunto'),
      h('div', {class: 'perf'}, data.sort((a, b) => a.score - b.score).map(x => h('div', {class: 'meter'}, h('span', {}, x.title.replace(/^\d+ · /, '')), bar(x.correct, x.total, x.title), h('small', {}, `${x.score}%`))))));
  }
  whenMounted(root, () => reveal(root));
  return root;
}

/* ---------- Acervo ---------- */
function acervo() {
  const idx = S.acervo;
  const root = h('div', {class: 'page'});
  root.append(h('header', {class: 'page-head'}, h('h1', {}, 'Acervo Colaborativo'),
    h('p', {class: 'lede'}, 'Resumos, mapas mentais, PDFs e links compartilhados pela turma, organizados por aula. O crédito indica quem compartilhou, não necessariamente quem é o autor.')));
  const items = [...(idx?.contributions || []), ...(idx?.links || [])];
  if (!items.length) {
    root.append(h('div', {class: 'empty big', 'data-reveal': ''}, h('span', {class: 'empty-ic'}, icon('library', 28)), h('h2', {}, 'O acervo ainda está vazio'),
      h('p', {}, 'Os materiais entram aqui depois de revisados e autorizados por quem os compartilhou. Nada é publicado sem essa autorização.'),
      h('div', {class: 'row center'}, S.lessons[0] ? h('a', {class: 'btn primary', href: `#academy/${S.lessons[0].lesson_id}`}, 'Estudar a Aula 01') : null, h('a', {class: 'btn ghost', href: '#learn'}, 'Abrir o Guia QA'))));
    whenMounted(root, () => reveal(root)); return root;
  }
  const q = h('input', {type: 'search', class: 'field', placeholder: 'Buscar material, assunto ou colaborador', 'aria-label': 'Buscar no acervo'});
  const cat = h('select', {class: 'field', 'aria-label': 'Categoria'}, h('option', {value: ''}, 'Todas as categorias'), [...new Set(items.map(x => x.category).filter(Boolean))].map(c => h('option', {}, c)));
  const list = h('div', {class: 'example-grid'});
  root.append(h('div', {class: 'filters'}, q, cat), list);
  const draw = () => {
    list.replaceChildren();
    for (const x of items.filter(x => norm([x.title, x.shared_by, x.category, x.description, ...(x.tags || [])].join(' ')).includes(norm(q.value)) && (!cat.value || x.category === cat.value)))
      list.append(h('article', {class: 'card', 'data-reveal': ''}, h('h3', {}, x.title), h('p', {class: 'meta'}, [x.category, S.lessons.find(l => l.lesson_id === x.lesson_id)?.title].filter(Boolean).join(' · ')), x.description ? h('p', {}, x.description) : null,
        x.shared_by ? h('small', {class: 'muted'}, 'Compartilhado por ' + x.shared_by) : null, h('div', {class: 'chips'}, (x.tags || []).map(t => badge(t))),
        h('a', {class: 'btn ghost sm', href: x.url || x.path, target: '_blank', rel: 'noopener noreferrer'}, 'Abrir material')));
    reveal(list);
  };
  q.oninput = cat.onchange = draw; draw();
  whenMounted(root, () => reveal(root));
  return root;
}

/* ---------- Guia QA (módulos e trilhas) ---------- */
let track = 'qe';
function guide(tab) {
  const root = h('div', {class: 'page'});
  const n = S.catalog.filter(c => isDone(c.id)).length;
  root.append(h('header', {class: 'page-head'}, h('h1', {}, 'Guia QA'),
    h('p', {class: 'lede'}, 'Base de consulta de QA e Quality Engineering, independente das aulas. O progresso daqui é separado do da Academia.'),
    h('div', {class: 'meter wide'}, h('span', {}, 'Módulos concluídos'), bar(n, S.catalog.length, 'Módulos do Guia'), h('small', {}, `${n}/${S.catalog.length}`))));
  root.append(h('div', {class: 'tabs-wrap'}, h('div', {class: 'tabs', role: 'tablist', 'aria-label': 'Visualização do Guia'}, [['modulos', 'Módulos'], ['trilhas', 'Trilhas']].map(([id, t]) => h('a', {role: 'tab', href: '#learn/' + id, class: tab === id ? 'on' : '', 'aria-selected': String(tab === id)}, t)))));
  const panel = h('div', {class: 'tab-panel'}); root.append(panel);
  if (tab === 'trilhas') {
    const sel = h('div', {class: 'segmented wrap', role: 'group', 'aria-label': 'Trilha'}, Object.entries(TRACKS).map(([k, [t]]) => h('button', {class: k === track ? 'on' : '', 'aria-pressed': String(k === track), onclick: () => { track = k; render(); }}, t)));
    const ids = TRACKS[track][1];
    const done = ids.filter(isDone).length;
    panel.append(sel, h('p', {class: 'muted small'}, `${done}/${ids.length} concluídos. Trilhas sugeridas, sem bloqueio: abra qualquer módulo. CTFL e CTAL-TM aqui são apoio, não cobertura completa do syllabus.`),
      h('ol', {class: 'path'}, ids.map((id, i) => { const c = S.catalog.find(x => x.id === id); return c && h('li', {class: isDone(id) ? 'done' : '', 'data-reveal': ''}, h('span', {class: 'path-n'}, isDone(id) ? icon('check', 14) : String(i + 1)), moduleRow(c)); })));
  } else {
    const q = h('input', {type: 'search', class: 'field', placeholder: 'Buscar módulo (ex.: BDD, risco, API)', 'aria-label': 'Buscar módulos'});
    const list = h('div', {});
    panel.append(h('div', {class: 'filters'}, q), list);
    const draw = () => {
      list.replaceChildren();
      for (const [g, ids] of Object.entries(GROUPS)) {
        const items = ids.map(id => S.catalog.find(c => c.id === id)).filter(c => c && norm(c.title + ' ' + c.text).includes(norm(q.value)));
        if (items.length) list.append(h('section', {class: 'mod-group', 'data-reveal': ''}, h('h2', {}, GNAME[g]), h('div', {class: 'mods'}, items.map(moduleRow))));
      }
      if (!list.children.length) list.append(h('div', {class: 'empty'}, h('p', {}, 'Nenhum módulo encontrado.')));
      reveal(list);
    };
    q.oninput = draw; draw();
  }
  whenMounted(root, () => reveal(root));
  return root;
}
function moduleRow(c) {
  const input = h('input', {type: 'checkbox', checked: isDone(c.id), disabled: !S.repo});
  input.onchange = async () => { try { await setDone(c.id, input.checked); row.classList.toggle('done', input.checked); row.closest('li')?.classList.toggle('done', input.checked); toast(input.checked ? 'Módulo concluído' : 'Módulo reaberto'); } catch (e) { input.checked = !input.checked; toast(e.message, 'err'); } };
  const [num, ...rest] = c.title.split(' · ');
  const title = rest.join(' · ') || c.title;
  const row = h('div', {class: 'mod' + (isDone(c.id) ? ' done' : '')}, h('span', {class: 'mod-n'}, num), h('a', {href: 'legacy.html#' + c.id}, title),
    h('label', {class: 'mini-check', title: 'Marcar como concluído'}, input, h('span', {class: 'box'}, icon('check', 12)), h('span', {class: 'sr-only'}, 'Concluído: ' + title)));
  return row;
}

/* ---------- Meu estudo ---------- */
function study() {
  const root = h('div', {class: 'page'});
  root.append(h('header', {class: 'page-head'}, h('h1', {}, 'Meu estudo'),
    h('p', {class: 'lede'}, 'Tudo aqui fica só neste navegador. Exporte um backup para trocar de dispositivo ou antes de limpar os dados do navegador.')));
  if (S.error) root.append(h('p', {class: 'notice'}, S.error));
  const meter = (label, v, t) => h('div', {class: 'meter'}, h('span', {}, label), bar(v, t, label), h('small', {}, `${v}/${t}`));
  for (const l of S.lessons) {
    const st = lessonStats(l);
    root.append(h('section', {class: 'card'}, h('div', {class: 'blk-head'}, h('h2', {}, `Academia · Aula ${String(l.number).padStart(2, '0')}`), h('span', {class: 'spacer'}), h('a', {class: 'link sm', href: `#academy/${l.lesson_id}`}, 'Abrir aula')),
      h('div', {class: 'study-grid'}, meter('Seções lidas', st.viewed, st.sections), meter('Seções estudadas', st.studied, st.sections), meter('Conceitos dominados', st.concepts, st.conceptTotal),
        meter('Questões certas', st.correct, st.questionTotal), meter('Exercícios resolvidos', st.exDone, st.exTotal), meter('Competências confirmadas', st.comps, st.compTotal))));
  }
  const n = S.catalog.filter(c => isDone(c.id)).length;
  const lm = S.legacyBank ? legacyMetrics(localStorage, S.legacyBank) : null;
  root.append(h('section', {class: 'card'}, h('h2', {}, 'Guia QA'), meter('Módulos concluídos', n, S.catalog.length),
    lm ? h('p', {class: 'muted small'}, `Ferramentas originais do Guia: ${lm.answers.filter(x => x.correct).length}/${lm.answers.length} acertos · ${lm.cards.length} flashcards classificados · ${lm.errors.length} erros para revisar. Esses registros não têm data.`) : null));
  const note = h('textarea', {class: 'field', rows: 6, 'aria-label': 'Notas pessoais', placeholder: 'Dúvidas para levar à próxima aula, links, lembretes…', disabled: !S.repo}, get('notes', 'general')?.value || '');
  const st = h('small', {class: 'muted', role: 'status'});
  let t; note.oninput = () => { st.textContent = 'Salvando…'; clearTimeout(t); t = setTimeout(async () => { try { await save(rec('notes', 'general', note.value)); st.textContent = 'Salvo neste dispositivo'; } catch (e) { st.textContent = 'Falha ao salvar: ' + e.message; } }, 600); };
  root.append(h('section', {class: 'card'}, h('h2', {}, 'Notas pessoais'), note, st));
  root.append(h('section', {class: 'card'}, h('h2', {}, 'Backup e dados'),
    h('p', {class: 'muted'}, 'O backup inclui progresso, notas, revisões e os registros das ferramentas originais do Guia QA.'),
    h('div', {class: 'row wrap'},
      h('button', {class: 'btn primary', onclick: exportBackup, disabled: !S.state}, icon('download', 16), 'Exportar backup'),
      h('label', {class: 'btn ghost file' + (S.repo ? '' : ' disabled')}, 'Importar backup', h('input', {type: 'file', class: 'sr-only', accept: '.json,application/json', onchange: e => importBackup(e.target), disabled: !S.repo}))),
    h('h3', {}, 'Redefinir'),
    h('p', {class: 'muted small'}, 'Notas e preferências são preservadas, exceto em “Apagar todos os dados locais”. Exporte um backup antes.'),
    h('div', {class: 'row wrap'},
      h('button', {class: 'btn ghost', disabled: !S.repo, onclick: resetAcademy}, 'Redefinir Academia'),
      h('button', {class: 'btn ghost', disabled: !S.repo, onclick: resetGuide}, 'Redefinir Guia QA'),
      h('button', {class: 'btn ghost', disabled: !S.repo, onclick: resetAll}, 'Redefinir todo o progresso'),
      S.undo ? h('button', {class: 'btn ghost', onclick: undoReset}, 'Desfazer última redefinição') : null),
    h('details', {class: 'danger-zone'}, h('summary', {}, 'Mais opções'),
      h('div', {class: 'row wrap'}, h('button', {class: 'btn danger', disabled: !S.repo, onclick: factoryReset}, 'Apagar todos os dados locais'),
        h('button', {class: 'btn ghost', disabled: !S.repo, onclick: migrate}, 'Importar conclusões da v5')))));
  const off = h('section', {class: 'card'}, h('h2', {}, 'Aplicativo e uso offline'));
  mountOffline(off);
  root.append(off);
  whenMounted(root, () => reveal(root));
  return root;
}

function exportBackup() {
  if (!S.state) return;
  download(`guia-academia-qe-backup-${new Date().toISOString().slice(0, 10)}.json`, bundle(S.state, snapshot(localStorage)));
  try { localStorage.setItem('guia-qa-last-backup', String(Date.now())); } catch {}
  toast('Backup exportado');
}
async function importBackup(input) {
  const f = input.files?.[0]; input.value = '';
  if (!f) return;
  try {
    if (f.size > 20_000_000) throw Error('arquivo muito grande');
    const b = decode(await f.text());
    const choice = h('fieldset', {class: 'choices'}, h('legend', {class: 'sr-only'}, 'Modo de importação'),
      h('label', {}, h('input', {type: 'radio', name: 'mode', value: 'merge', checked: true}), h('span', {}, h('strong', {}, 'Mesclar'), h('small', {}, 'Junta com o que já existe; o registro mais recente vence.'))),
      h('label', {}, h('input', {type: 'radio', name: 'mode', value: 'replace'}), h('span', {}, h('strong', {}, 'Substituir'), h('small', {}, 'Troca o progresso atual pelo do arquivo.'))));
    if (!await confirmDialog({title: 'Importar backup', body: `Arquivo: **${f.name}**`, extra: choice, confirm: 'Importar'})) return;
    const replace = choice.querySelector('input:checked').value === 'replace';
    if (replace && !await confirmDialog({title: 'Substituir o progresso atual?', body: 'O progresso deste navegador será trocado pelo do arquivo. Exporte um backup antes se tiver dúvida.', confirm: 'Substituir', danger: true})) return;
    const before = snapshot(localStorage);
    try {
      if (b.legacy !== null) restoreLegacy(localStorage, b.legacy, replace);
      await change(s => reconcile(replace ? replacement(s, b.state, true) : merge(s, b.state)));
      S.undo = null; toast('Backup restaurado'); render();
    } catch (e) { restoreLegacy(localStorage, before, true); throw e; }
  } catch (e) { toast('Não foi possível importar: ' + e.message, 'err'); }
}
async function doReset(ids, label) {
  const before = S.state, legacy = snapshot(localStorage);
  await change(s => { const n = reset(s, {ids, confirmed: true, reinforced: ids === null}); return ids === null ? clearLegacyMetrics(n) : n; });
  if (ids === null) clearLearningLegacy(localStorage, null);
  S.undo = {before, after: S.state.revision, legacy};
  toast(label + ' redefinido'); render();
}
async function resetAcademy() {
  const ids = new Set((S.state?.records || []).map(r => r.entityId).filter(id => S.lessons.some(l => id.startsWith(l.lesson_id + ':'))));
  for (const l of S.lessons) for (const c of l.concepts) ids.add(K.concept(l, c.id));
  for (const c of S.bank.cards) ids.add(c.module);
  for (const q of S.bank.questions) ids.add(q.module);
  if (await confirmDialog({title: 'Redefinir a Academia?', body: 'Seções, conceitos, competências, exercícios, questões e flashcards da Academia voltam ao início. Notas são preservadas.', confirm: 'Redefinir', danger: true}))
    doReset([...ids].filter(Boolean), 'Progresso da Academia').catch(e => toast(e.message, 'err'));
}
async function resetGuide() {
  if (await confirmDialog({title: 'Redefinir o Guia QA?', body: 'Os módulos do Guia voltam a “não concluído”. A Academia não é afetada.', confirm: 'Redefinir', danger: true}))
    doReset(S.catalog.map(c => c.id), 'Progresso do Guia').catch(e => toast(e.message, 'err'));
}
async function resetAll() {
  if (await confirmDialog({title: 'Redefinir todo o progresso?', body: 'Academia, Guia QA, questões, flashcards e registros legados voltam ao início. Notas e preferências são preservadas.', confirm: 'Redefinir tudo', danger: true, require: 'REDEFINIR'}))
    doReset(null, 'Todo o progresso').catch(e => toast(e.message, 'err'));
}
async function undoReset() {
  const u = S.undo; if (!u) return;
  try {
    await change(s => { if (s.revision !== u.after) throw Error('Os dados mudaram desde a redefinição.'); return {...u.before, revision: s.revision + 1}; });
    restoreLegacy(localStorage, u.legacy, true); S.undo = null; toast('Redefinição desfeita'); render();
  } catch (e) { toast(e.message, 'err'); }
}
async function factoryReset() {
  if (!await confirmDialog({title: 'Apagar todos os dados locais?', body: 'Progresso, notas, preferências, registros legados e conteúdo offline serão apagados deste navegador. **Não há como desfazer.**', confirm: 'Apagar tudo', danger: true, require: 'APAGAR'})) return;
  const before = snapshot(localStorage);
  try {
    restoreLegacy(localStorage, {}, true); localStorage.removeItem('guia-qa-legacy-edited');
    await change(s => factory(s, true)); S.undo = null;
    try { await clearOffline(new URL('./', location.href).href); } catch {}
    toast('Dados locais apagados'); render();
  } catch (e) { restoreLegacy(localStorage, before, true); toast(e.message, 'err'); }
}
async function migrate() {
  if (await confirmDialog({title: 'Importar conclusões da v5?', body: 'Módulos marcados como concluídos na versão antiga do Guia e ainda não registrados aqui serão importados.', confirm: 'Importar'}))
    change(s => migrateCompletions(s, legacyDone(), S.catalog)).then(() => { toast('Conclusões importadas'); render(); }).catch(e => toast(e.message, 'err'));
}

/* ---------- Ajuda ---------- */
function help() {
  const root = h('div', {class: 'page narrow'});
  root.append(h('header', {class: 'page-head'}, h('h1', {}, 'Como o Guia funciona')));
  const items = [
    ['Onde ficam meus dados?', 'Só neste navegador, no IndexedDB e no localStorage. Não há contas, servidor de dados nem rastreamento.'],
    ['Posso perder meu progresso?', 'Sim, se você limpar os dados do navegador ou trocar de dispositivo. Exporte um backup em **Meu estudo** de vez em quando e importe no outro aparelho.'],
    ['Preciso instalar?', 'Não. A instalação como aplicativo é opcional e deixa o acesso mais rápido. Depois da primeira visita, o conteúdo das aulas fica disponível offline.'],
    ['O que significam os selos “Aula”, “Complemento” e “ISTQB”?', '**Aula** marca o que foi apresentado no encontro. **Complemento** é uma explicação adicional do caderno. **ISTQB** aponta a referência no syllabus; confira sempre no documento oficial.'],
    ['Lido, estudado, praticado, dominado: qual a diferença?', '**Lido** é marcado sozinho quando você passa um tempo na seção. **Estudado** você marca ao terminar a seção. **Praticado** vem dos quizzes e exercícios. **Dominado** e as competências você confirma quando consegue explicar ou fazer sem consultar.'],
    ['Atalhos de teclado', '**Ctrl + K** ou **/** abre a busca. Nos flashcards, **Espaço** vira o cartão e **1 a 4** avaliam.'],
    ['Isto é oficial?', 'Não. É um caderno de estudos independente, feito por um participante da Academia. Não substitui materiais oficiais nem o syllabus ISTQB.']];
  for (const [q, a] of items) root.append(h('div', {class: 'faq', 'data-reveal': ''}, h('h3', {}, q), h('p', {html: md(a)})));
  root.append(h('p', {class: 'muted small'}, `Versão ${S.release?.app_version || ''} · conteúdo ${S.release?.content_revision || ''}`), h('p', {}, h('a', {class: 'link', href: 'legacy.html'}, 'Abrir o Guia QA original (v5), com laboratórios e gerador de artefatos')));
  whenMounted(root, () => reveal(root));
  return root;
}

/* ---------- Busca global (Ctrl+K) ---------- */
function searchIndex() {
  const rows = [];
  const flat = b => [b.title, b.text, ...(b.items || []).map(i => typeof i === 'string' ? i : Object.values(i).join(' ')), ...(b.rows || []).flat(), b.code].filter(Boolean).join(' ');
  for (const l of S.lessons) {
    for (const s of l.sections) rows.push({o: 'Academia', k: 'Seção', t: s.title, d: s.summary, x: s.blocks.map(flat).join(' '), href: `#academy/${l.lesson_id}/${s.id}`});
    for (const c of l.concepts) rows.push({o: 'Academia', k: 'Conceito', t: c.pt, d: c.en, x: c.editorial_explanation + ' ' + (c.taught || ''), href: `#academy/${l.lesson_id}/${c.id}`});
    for (const q of l.questions) rows.push({o: 'Academia', k: 'Pergunta', t: q.question, d: q.answer, x: '', href: `#academy/${l.lesson_id}/perguntas`});
  }
  for (const c of S.acervo?.contributions || []) rows.push({o: 'Acervo', k: c.category || 'Material', t: c.title, d: c.description || '', x: (c.tags || []).join(' '), href: '#acervo'});
  for (const c of S.catalog) rows.push({o: 'Guia QA', k: 'Módulo', t: c.title.replace(/^\d+ · /, ''), d: '', x: c.text, href: 'legacy.html#' + c.id});
  return rows;
}
let idx;
function openSearch() {
  if (document.querySelector('dialog.palette') || !S.catalog.length) return;
  idx ||= searchIndex();
  const input = h('input', {type: 'search', class: 'pal-input', placeholder: 'Buscar em Academia, Acervo e Guia QA', 'aria-label': 'Buscar', autocomplete: 'off', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'pal-list', 'aria-autocomplete': 'list'});
  const list = h('ul', {class: 'pal-list', id: 'pal-list', role: 'listbox', 'aria-label': 'Resultados'});
  const d = h('dialog', {class: 'palette', 'aria-label': 'Busca global'}, h('div', {class: 'pal-top'}, icon('search'), input, h('kbd', {}, 'Esc')), list, h('p', {class: 'pal-foot'}, '↑ ↓ navegar · Enter abrir · resultados indicam a origem'));
  let sel = 0, res = [];
  const draw = () => {
    const q = norm(input.value.trim());
    const terms = q.split(/\s+/).filter(Boolean);
    res = !terms.length ? idx.filter(r => r.k === 'Seção').slice(0, 11) : idx.map(r => { const t = norm(r.t), all = norm(r.t + ' ' + r.d + ' ' + r.x); if (!terms.every(w => all.includes(w))) return null; return [r, (t.includes(q) ? 10 : 0) + (r.o === 'Academia' ? 3 : r.o === 'Acervo' ? 2 : 0) + terms.filter(w => t.includes(w)).length]; }).filter(Boolean).sort((a, b) => b[1] - a[1]).slice(0, 30).map(x => x[0]);
    sel = Math.min(sel, Math.max(0, res.length - 1));
    list.replaceChildren(...(res.length ? res.map((r, i) => h('li', {role: 'option', id: 'pal-' + i, 'aria-selected': String(i === sel), class: i === sel ? 'sel' : '', onclick: () => go(r), onmousemove: () => { if (sel !== i) { sel = i; mark(); } }},
      h('span', {class: 'pal-o o-' + norm(r.o.split(' ')[0])}, r.o), h('span', {class: 'pal-t'}, h('strong', {}, r.t), r.d ? h('small', {}, r.d) : null), h('small', {class: 'pal-k'}, r.k))) : [h('li', {class: 'pal-empty'}, 'Nada encontrado. Tente um termo em inglês ou uma sigla.')]));
    input.setAttribute('aria-activedescendant', res.length ? 'pal-' + sel : '');
  };
  const mark = () => { [...list.children].forEach((li, i) => { li.classList.toggle('sel', i === sel); li.setAttribute('aria-selected', String(i === sel)); if (i === sel) li.scrollIntoView({block: 'nearest'}); }); input.setAttribute('aria-activedescendant', 'pal-' + sel); };
  const shut = () => { d.classList.add('closing'); setTimeout(() => { d.close(); d.remove(); }, reduced() ? 0 : 150); };
  const go = r => { shut(); if (r.href.startsWith('#')) location.hash = r.href.slice(1); else location.href = r.href; };
  input.oninput = () => { sel = 0; draw(); };
  input.onkeydown = e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(sel + 1, res.length - 1); mark(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(sel - 1, 0); mark(); }
    else if (e.key === 'Enter' && res[sel]) { e.preventDefault(); go(res[sel]); }
  };
  d.addEventListener('cancel', e => { e.preventDefault(); shut(); });
  d.addEventListener('click', e => { if (e.target === d) shut(); });
  document.body.append(d); d.showModal(); draw(); input.focus();
}

/* ---------- Inicialização ---------- */
buildNav();
applyTheme(themePref());
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => themePref() === 'auto' && applyTheme('auto'));
$('theme').onclick = () => { const v = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('guia-qa-theme', v); } catch {} applyTheme(v); };
$('search-btn').onclick = openSearch;
addEventListener('keydown', e => {
  if ((e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName))) { e.preventDefault(); openSearch(); }
});
$('skip-content').addEventListener('click', e => { e.preventDefault(); main.focus(); });
let prev = route();
addEventListener('hashchange', () => {
  rememberReading(localStorage, prev, scrollY);
  const r = route(), [base, a, sub] = r.split('/');
  const sameLesson = base === 'academy' && a && prev.split('/')[1] === a;
  const inPage = sameLesson && /^s\d+$/.test(sub || '') && document.getElementById('sec-' + sub);
  prev = r;
  document.querySelectorAll('dialog[open]').forEach(d => { d.close(); d.remove(); });
  if (inPage) { inPage.scrollIntoView({behavior: reduced() ? 'auto' : 'smooth', block: 'start'}); return; }
  render();
  if (base === 'academy' && /^s\d+$/.test(sub || '')) {/* a própria aula rola até a seção */}
  else if (sameLesson) scrollTo({top: Math.min(scrollY, document.querySelector('.tabs-wrap')?.offsetTop - 80 || 0)});
  else if (base === 'academy' && a) scrollTo({top: 0});
  else restoreReading(localStorage, r);
  main.focus({preventScroll: true});
});
addEventListener('pagehide', () => rememberReading(localStorage, prev, scrollY));
addEventListener('pageshow', async e => { if (e.persisted && S.repo) { await change(s => syncFromLegacy(s)); render(); } });
const rp = $('read-progress');
const onScroll = () => { const m = document.documentElement.scrollHeight - innerHeight; rp.style.transform = `scaleX(${m > 0 ? Math.min(1, scrollY / m) : 0})`; document.body.classList.toggle('scrolled', scrollY > 8); };
addEventListener('scroll', onScroll, {passive: true});
bus.addEventListener('change', updateDue);

try { await init(); }
catch (e) { main.replaceChildren(h('div', {class: 'page'}, h('h1', {}, 'Não foi possível carregar o conteúdo'), h('p', {}, e.message), h('button', {class: 'btn primary', onclick: () => location.reload()}, 'Tentar novamente'))); document.body.classList.remove('booting'); throw e; }
document.body.classList.remove('booting');
render();
if (!/^academy\//.test(route())) restoreReading(localStorage, route());
