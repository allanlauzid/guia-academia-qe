// Academia QE: linha do tempo das aulas e página da aula (visão geral, caderno, conceitos, perguntas, praticar, exemplos).
import {h, md, icon, bar, badge, originBadge, accordion, reveal, norm, toast, fmtDate, reduced, whenMounted} from './ui.mjs';
import {S, K, isDone, setDone, get, save, rec, lessonStats, nextSection, weakConcepts} from './store.mjs';
import {mountPractice} from './practice.mjs';
import {exportButton} from './export.mjs';
import {hasPrep, prepTab} from './prep.mjs';
import {hasQuiz, quizTab} from './quiz.mjs';
import {hasPratica, praticaTab} from './pratica.mjs';
import {starSection, beforeButton} from './gaps.mjs';

const TABS = [['visao', 'Visão geral'], ['caderno', 'Caderno'], ['conceitos', 'Conceitos'], ['perguntas', 'Perguntas'], ['praticar', 'Praticar'], ['exemplos', 'Exemplos']];
// Aba extra, à esquerda de "Visão geral", só nas aulas com `prep` (o que preparar para a próxima aula). Nunca é a aba padrão.
const PREP_TAB = ['preparar', 'Preparar para a próxima aula'];
// Aba "Quiz" (depois de Praticar) só nas aulas com `quiz`.
const QUIZ_TAB = ['quiz', 'Quiz'];
// Aba "Resumo de Bolso": sempre a última, só nas aulas que já têm o PDF (campo `bolso`).
const BOLSO_TAB = ['bolso', 'Resumo de Bolso'];
// Aba "Prática": Wizard em tela cheia, só nas aulas com o campo `pratica`; fica depois de Exemplos e antes do Resumo de Bolso.
const PRATICA_TAB = ['pratica', 'Prática'];
const tabsOf = l => { let base = hasQuiz(l) ? [...TABS.slice(0, 5), QUIZ_TAB, ...TABS.slice(5)] : TABS; if (hasPratica(l)) base = [...base, PRATICA_TAB]; if (l.bolso?.pdf) base = [...base, BOLSO_TAB]; return hasPrep(l) ? [PREP_TAB, ...base] : base; };
const SCHEDULE = () => { const today = new Date().toISOString().slice(0, 10); return (S.acervo?.upcoming || []).filter(u => u.date >= today); };

/** Trilha de seções: um segmento por seção, preenchido quando estudada. É o indicador de progresso da Academia. */
export function sectionTrack(l, {links = true, cls = ''} = {}) {
  const st = lessonStats(l);
  return h('ol', {class: 'track ' + cls, 'data-track': l.lesson_id, 'aria-label': `${st.studied} de ${st.sections} seções estudadas`},
    l.sections.map((s, i) => {
      const done = isDone(K.section(l, s.id)), seen = !!get('history', K.view(l, s.id));
      const label = `Seção ${i + 1}: ${s.title}${done ? ' (estudada)' : seen ? ' (lida)' : ''}`;
      const num = cls.includes('lg') ? h('span', {class: 'trk-n', 'aria-hidden': 'true'}, String(i + 1)) : null;
      const li = h('li', {class: done ? 'done' : seen ? 'seen' : '', 'data-sec': s.id, style: {'--i': i}},
        links ? h('a', {href: `#academy/${l.lesson_id}/${s.id}`, title: label, 'aria-label': label}, num) : h('span', {title: label}, num));
      // celular (sem mouse): o toque mostra a animação, faz uma pausa curta e só então abre a seção
      const a = li.querySelector('a');
      if (a && num) a.addEventListener('click', e => {
        if (matchMedia('(hover: hover)').matches || reduced()) return;
        e.preventDefault();
        if (li.classList.contains('hot')) return;
        li.classList.add('hot');
        setTimeout(() => { location.hash = a.getAttribute('href'); }, 160);
      });
      return li;
    }));
}
export function markTrack(l, sid, done) {
  document.querySelectorAll(`[data-track="${l.lesson_id}"] li[data-sec="${sid}"]`).forEach(li => { li.classList.toggle('done', done); if (done) { li.classList.remove('fill'); void li.offsetWidth; li.classList.add('fill'); } });
  document.querySelectorAll(`[data-track="${l.lesson_id}"]`).forEach(t => { const s = lessonStats(l); t.setAttribute('aria-label', `${s.studied} de ${s.sections} seções estudadas`); });
  document.querySelectorAll(`[data-count="${l.lesson_id}"]`).forEach(n => { n.textContent = lessonStats(l).studied; });
}

/** Guias práticos da Academia (páginas estáticas, uma pasta tutorial-NOME por guia). Para incluir outro tutorial, é só acrescentar uma linha aqui. */
export const TUTORIALS = [
  {id: 'git', logo: 'git', title: 'Git do zero', short: 'Git', desc: 'Do primeiro commit ao envio para o servidor: configurar, commit, branches, merge, remotos e como desfazer.', chips: ['8 capítulos', 'Pro Git'], href: 'tutorial-git/index.html'},
  {id: 'github', logo: 'github', title: 'GitHub do zero', short: 'GitHub', desc: 'Conta segura, repositório, push e pull request, passo a passo.', chips: ['7 capítulos'], href: 'tutorial-github/index.html'},
  {id: 'swagger', logo: 'swagger', title: 'Swagger Editor e OpenAPI', short: 'Swagger', desc: 'Entenda o contrato de uma API e escreva o seu no Swagger Editor.', chips: ['6 capítulos', 'OpenAPI'], href: 'tutorial-swagger/index.html'},
  {id: 'bruno', logo: 'bruno', title: 'Testando APIs com o Bruno', short: 'Bruno', desc: 'Guia prático em 15 capítulos, do zero, com a API pública de treino GoRest.', chips: ['15 capítulos', 'Bruno 4.4'], href: 'tutorial-bruno/index.html'},
  {id: 'gemini', logo: 'gemini', title: 'Google AI Studio e Gemini', short: 'Gemini', desc: 'Chave de API com segurança, primeiros prompts e como chamar o modelo por código.', chips: ['6 capítulos'], href: 'tutorial-gemini/index.html'},
  {id: 'agentes', logo: 'agentes', title: 'Agentes de IA', short: 'Agentes', desc: 'Como um agente decide, age e verifica o próprio trabalho, e qual é o seu papel nisso.', chips: ['6 capítulos'], href: 'tutorial-agentes/index.html'},
  {id: 'antigravity', logo: 'antigravity', title: 'Google Antigravity', short: 'Antigravity', desc: 'A plataforma de agentes do Google: formatos, plano de implementação, revisão e CLI.', chips: ['6 capítulos'], href: 'tutorial-antigravity/index.html'},
  {id: 'playwright', logo: 'playwright', title: 'Automação web com Playwright', short: 'Playwright', desc: 'Do zero ao primeiro teste, com a documentação oficial: instalação, locators, Codegen, depuração e o projeto Playwright + Cucumber da Aula 08.', chips: ['11 capítulos', 'Playwright 1.66'], href: 'tutorial-playwright/index.html'},
  {id: 'tosca', logo: 'tosca', title: 'Tricentis Tosca do zero', short: 'Tosca', desc: 'Automação sem código para as aulas de janeiro: escanear telas, montar TestCases, combinar dados e executar, com a aplicação de treino da Tricentis.', chips: ['10 capítulos', 'Tosca 2026.1'], href: 'tutorial-tosca/index.html'},
];
const logoImg = (t, cls = 'tut-logo') => h('span', {class: cls, 'aria-hidden': 'true'}, h('img', {src: `assets/logos/${t.logo}.svg`, alt: '', width: 28, height: 28, loading: 'lazy'}));

export function viewTutorials() {
  const root = h('div', {class: 'page'});
  root.append(h('nav', {class: 'crumbs', 'aria-label': 'Você está em'}, h('ol', {}, h('li', {}, h('a', {href: '#academy'}, 'Academia QE')), h('li', {}, h('span', {'aria-current': 'page'}, 'Tutoriais')))));
  root.append(h('header', {class: 'page-head', 'data-reveal': ''}, h('h1', {}, 'Tutoriais'), h('p', {class: 'lede'}, 'Guias práticos, passo a passo, para instalar e usar as ferramentas das aulas. Cada um abre em uma página própria, com o progresso salvo neste navegador.')));
  const list = h('div', {class: 'tut-list'});
  for (const t of TUTORIALS) list.append(h('a', {class: 'card lesson-card tool-card', href: t.href, 'data-reveal': ''},
    logoImg(t), h('div', {class: 'lesson-card-main'}, h('h2', {}, t.title), h('p', {class: 'muted'}, t.desc), h('div', {class: 'chips'}, t.chips.map(c => badge(c))))));
  root.append(list);
  whenMounted(root, () => reveal(root));
  return root;
}

/** Barra de bolinhas (uma por aula). Cada botão rola a página até a aula e marca a aula visível como ativa. */
let lockDay = false;
const pad2 = n => String(n).padStart(2, '0');
const shortDate = d => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
function dayNav(entries) {
  const nav = h('nav', {class: 'day-dots-wrap', 'aria-label': 'Ir para o dia da aula'});
  const list = h('ol', {class: 'day-dots'});
  entries.forEach((e, i) => {
    const b = h('button', {type: 'button', class: 'day-dot' + (e.upcoming ? ' up' : ''), 'data-i': i,
      'aria-label': `Ir para a Aula ${pad2(e.n)}, ${fmtDate(e.date)}${e.upcoming ? ' (o caderno ainda não saiu)' : ''}`, title: `Aula ${pad2(e.n)} · ${e.title}`},
      h('b', {}, String(e.n)), h('small', {}, shortDate(e.date)));
    b.onclick = () => { lockDay = true; for (const ev of ['wheel', 'touchmove', 'keydown']) window.addEventListener(ev, () => { lockDay = false; }, {once: true, passive: true}); setActiveDay(list, i); e.el.scrollIntoView({behavior: reduced() ? 'auto' : 'smooth', block: 'start'}); };
    list.append(h('li', {}, b));
  });
  nav.append(list);
  setActiveDay(list, 0);
  return nav;
}
function setActiveDay(list, i) {
  const btns = [...list.querySelectorAll('.day-dot')];
  btns.forEach((b, k) => { b.classList.toggle('on', k === i); if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  const b = btns[i]; if (b && list.scrollWidth > list.clientWidth) list.scrollLeft = Math.max(0, b.offsetLeft - (list.clientWidth - b.offsetWidth) / 2);
}
/** Acompanha a rolagem: a aula que está sob a barra fixa fica marcada. */
function watchDays(root, host, entries) {
  const list = host.querySelector('.day-dots'); if (!list || !('IntersectionObserver' in window)) return;
  const top = Math.round(host.getBoundingClientRect().bottom) + 8, seen = new Set();
  const io = new IntersectionObserver(recs => {
    if (lockDay) return;
    for (const r of recs) { const i = entries.findIndex(e => e.el === r.target); if (r.isIntersecting) seen.add(i); else seen.delete(i); }
    const bottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    if (bottom) setActiveDay(list, entries.length - 1);
    else if (seen.size) setActiveDay(list, Math.min(...seen));
  }, {rootMargin: `-${top}px 0px -55% 0px`, threshold: [0, 1]});
  entries.forEach(e => io.observe(e.el));
}

/** Fases do curso: a linha do tempo agrupa as aulas por assunto, cada fase com uma cor (`--fase` em setores.css). Aula além da última fase entra nela. */
const FASES = [[3, 'Base: testes e BDD'], [5, 'APIs'], [7, 'IA aplicada a QE'], [11, 'Automação com Playwright'], [Infinity, 'Tricentis Tosca']];
const faseOf = n => FASES.findIndex(f => n <= f[0]);
/** Faixa que abre uma fase, com o intervalo de aulas que está na tela. */
function faseHead(k, nums) {
  const a = Math.min(...nums), b = Math.max(...nums);
  return h('li', {class: 'tl-fase', 'data-fase': k}, h('h2', {class: 'setor'}, FASES[k][1], h('small', {}, !nums.length ? 'Em breve' : a === b ? `Aula ${a}` : `Aulas ${a} a ${b}`)));
}

export function viewAcademy() {
  const root = h('div', {class: 'page'});
  root.append(h('header', {class: 'page-head', 'data-reveal': ''},
    h('h1', {}, 'Academia QE'),
    h('p', {class: 'lede'}, 'Cadernos de estudo das aulas, na ordem em que os temas foram apresentados, com prática para fixar cada conceito.')));
  // Bolinhas fixas: uma por aula, para pular direto para o dia. Ficam coladas no topo quando a página rola.
  const entries = [];
  const dayNavHost = h('div', {class: 'day-nav'});
  root.append(dayNavHost);
  // Tutoriais ficam num botão só; dentro dele estão todos os guias práticos.
  root.append(h('a', {class: 'tut-row', href: '#academy/tutoriais'},
    h('span', {class: 'tut-row-t'}, h('strong', {}, 'Tutoriais'), h('small', {}, `${TUTORIALS.length} guias passo a passo das ferramentas das aulas`)),
    h('span', {class: 'tut-logos'}, TUTORIALS.map(t => logoImg(t, 'tut-logo sm'))), icon('chevron', 18)));
  const tl = h('ol', {class: 'timeline'});
  const nums = [...S.lessons.map(l => l.number), ...SCHEDULE().map(s => s.n)];
  let fase = -1;
  const abre = n => { const k = faseOf(n); if (k !== fase) { fase = k; tl.append(faseHead(k, nums.filter(x => faseOf(x) === k))); } return k; };
  const agora = S.lessons.find(l => lessonStats(l).studied && nextSection(l)) || S.lessons.find(l => nextSection(l));
  for (const l of S.lessons) {
    const st = lessonStats(l), nx = nextSection(l), k = abre(l.number);
    const item = h('li', {class: 'tl-item' + (l === agora ? ' agora' : ''), id: `aula-${l.number}`, 'data-fase': k, 'data-reveal': ''},
      h('div', {class: 'tl-dot' + (nx ? '' : ' feito')}, h('span', {}, String(l.number || ''))),
      h('a', {class: 'card lesson-card' + (l === agora ? ' aceso' : ''), href: `#academy/${l.lesson_id}`},
        h('div', {class: 'lesson-card-main'},
          h('h3', {class: 'tl-t'}, `Aula ${String(l.number).padStart(2, '0')} · ${l.title}`),
          h('p', {class: 'meta'}, `${fmtDate(l.date)} · ${st.sections} seções · ${st.conceptTotal} conceitos`),
          h('p', {class: 'muted'}, l.overview),
          // a trilha só aparece na aula do momento e nas que já começaram: 11 trilhas vazias não informam nada
          l === agora || st.studied ? h('div', {class: 'lesson-card-progress'}, sectionTrack(l, {links: false}), h('small', {class: 'muted'}, nx ? `${st.studied} de ${st.sections} seções estudadas · próxima: ${nx.title}` : 'Caderno concluído')) : null,
          l === agora ? h('span', {class: 'ir'}, st.studied ? 'Continue aqui' : 'Comece aqui', icon('chevron', 16)) : null)));
    tl.append(item); entries.push({n: l.number, date: l.date, title: l.title, el: item, upcoming: false});
  }
  for (const s of SCHEDULE().filter(x => !S.lessons.some(l => l.number === x.n))) {
    const item = h('li', {class: 'tl-item upcoming', id: `aula-${s.n}`, 'data-fase': abre(s.n), 'data-reveal': ''}, h('div', {class: 'tl-dot'}, h('span', {}, String(s.n))),
      h('div', {class: 'card ghost-card'}, h('h2', {}, `Aula ${String(s.n).padStart(2, '0')} · ${s.title}`), h('p', {class: 'meta'}, fmtDate(s.date)), h('p', {class: 'muted'}, 'O caderno será publicado depois da aula.')));
    beforeButton(s.n).then(b => b && item.querySelector('.card').append(b));
    tl.append(item); entries.push({n: s.n, date: s.date, title: s.title, el: item, upcoming: true});
  }
  if (!S.lessons.some(l => /tosca/i.test(l.title))) {
    const jan = h('li', {class: 'tl-item upcoming', id: 'aula-tosca', hidden: '', 'data-reveal': ''}, h('div', {class: 'tl-dot'}, h('span', {}, '★')), h('div', {class: 'card ghost-card'}, h('h2', {}, 'Janeiro · Tricentis Tosca'), h('p', {class: 'muted'}, 'Material de revisão para estudar antes das aulas.')));
    beforeButton('tosca').then(b => { if (b) { jan.querySelector('.card').append(b); jan.hidden = false; } }); // sem revisão de Tosca em gaps.json (molde), o cartão não aparece
    tl.append(jan);
  }
  root.append(tl);
  if (!S.lessons.length) root.append(h('div', {class: 'empty'}, h('h2', {}, 'Nenhuma aula publicada ainda'), h('p', {}, 'Os cadernos aparecem aqui depois de cada aula.')));
  if (entries.length > 1) dayNavHost.append(dayNav(entries)); else dayNavHost.remove();
  whenMounted(root, () => { reveal(root); if (entries.length > 1) watchDays(root, dayNavHost, entries); });
  return root;
}

export function viewLesson(l, sub) {
  const T = tabsOf(l);
  const sec = (l.sections || []).find(s => s.id === sub);
  const concept = !sec && !T.some(t => t[0] === sub) ? l.concepts.find(c => c.id === sub) : null;
  const tab = sec ? 'caderno' : concept ? 'conceitos' : T.some(t => t[0] === sub) ? sub : 'visao';
  const st = lessonStats(l);
  const root = h('div', {class: 'page lesson'});
  root.append(h('nav', {class: 'crumbs', 'aria-label': 'Você está em'}, h('ol', {}, h('li', {}, h('a', {href: '#academy'}, 'Academia QE')), h('li', {}, h('span', {'aria-current': 'page'}, `Aula ${String(l.number).padStart(2, '0')} · ${l.title}`)))));
  // só a Visão geral abre com o cabeçalho completo; nas outras abas ele encolhe para o conteúdo caber na primeira tela
  const curto = tab !== 'visao';
  const resumo = h('p', {class: 'lede', id: 'aula-resumo'}, l.overview);
  const mais = h('button', {type: 'button', class: 'hero-mais', 'aria-expanded': 'false', 'aria-controls': 'aula-resumo', hidden: true}, 'Ler o resumo inteiro');
  mais.onclick = () => { const v = resumo.classList.toggle('tudo'); mais.setAttribute('aria-expanded', String(v)); mais.textContent = v ? 'Mostrar menos' : 'Ler o resumo inteiro'; };
  const linha = h('div', {class: 'hero-linha'}, h('div', {class: 'page-actions'}, exportButton({kind: 'aula', id: l.lesson_id})));
  root.append(h('header', {class: 'lesson-hero' + (curto ? ' curto' : '')},
    h('h1', {}, l.title.replace(/Dia (\d)/, 'Dia\u00a0$1')),
    h('p', {class: 'meta'}, `Aula ${String(l.number).padStart(2, '0')} · ${fmtDate(l.date)} · ${l.duration_label || ''}`),
    curto ? null : h('div', {class: 'hero-resumo'}, resumo, mais),
    curto ? null : linha,
    h('div', {class: 'hero-progress'}, sectionTrack(l, {cls: 'lg'}),
      h('p', {class: 'meta'}, h('strong', {'data-count': l.lesson_id}, String(st.studied)), ` de ${st.sections} seções estudadas` + (curto ? '' : ` · ${st.concepts} de ${st.conceptTotal} conceitos dominados · ${st.correct} de ${st.questionTotal} questões certas`)))));
  if (!curto) beforeButton(l.number).then(b => b && linha.prepend(b));
  const tabs = h('nav', {class: 'tabs', 'aria-label': 'Partes da aula'});
  for (const [id, label] of T) {
    const prep = id === 'preparar';
    const a = h('a', {href: `#academy/${l.lesson_id}/${id}`, 'aria-current': id === tab ? 'page' : null, class: (id === tab ? 'on' : '') + (prep ? ' tab-prep' : ''), 'aria-label': prep ? label : null, title: prep ? label : null}, prep ? icon('alert', 20) : label);
    tabs.append(a);
  }
  root.append(h('div', {class: 'tabs-sentinel', 'aria-hidden': 'true'}), h('div', {class: 'tabs-wrap'}, tabs));
  const panel = h('section', {class: 'tab-panel', 'aria-label': T.find(t => t[0] === tab)[1]});
  root.dataset.part = T.find(t => t[0] === tab)[1];
  root.append(panel);
  // "Imprimir / Salvar PDF" também no fim da página; no celular, só lá (no alto ele competia com o começo da aula)
  root.append(h('div', {class: 'page-actions end-print'}, exportButton({kind: 'aula', id: l.lesson_id})));
  ({preparar: prepTab, visao: overview, caderno: notebook, conceitos: conceptsTab, perguntas: questionsTab, praticar: practiceTab, quiz: quizTab, exemplos: examplesTab, pratica: praticaTab, bolso: bolsoTab})[tab](panel, l, sec, concept);
  whenMounted(root, () => {
    reveal(root);
    if (!curto) mais.hidden = resumo.scrollHeight <= resumo.clientHeight + 4;
    // aba ativa centralizada só na horizontal (scrollIntoView podia rolar a página) e bordas que indicam mais abas
    const on = tabs.querySelector('.on'); if (on && tabs.scrollWidth > tabs.clientWidth) tabs.scrollLeft = Math.max(0, on.offsetLeft - (tabs.clientWidth - on.offsetWidth) / 2);
    const edges = () => { const m = tabs.scrollWidth - tabs.clientWidth; tabs.classList.toggle('more-l', tabs.scrollLeft > 4); tabs.classList.toggle('more-r', tabs.scrollLeft < m - 4); };
    tabs.addEventListener('scroll', edges, {passive: true}); edges();
    if (sec) root.querySelector('.notebook')?.scrollIntoView({behavior: 'auto', block: 'start'});
    if (concept) openConcept(l, concept.id);
  });
  return root;
}

/* ---------- Resumo de Bolso (PDF por aula) ---------- */
function bolsoTab(p, l) {
  const b = l.bolso, n = String(l.number).padStart(2, '0');
  const file = `resumo-de-bolso-aula-${n}.pdf`;
  p.append(h('section', {class: 'bolso'},
    h('p', {class: 'lede'}, `O essencial da Aula ${n} em ${b.paginas} páginas para ler, imprimir ou levar no celular, com quiz e gabarito no fim.`),
    h('p', {class: 'muted small'}, 'Inspirado no formato dos resumos de MC que a turma aprovou. ', h('span', {class: 'q-star', 'aria-hidden': 'true'}, '*'), ' em vermelho no quiz marca o que foi completado pelo Guia e não apareceu em aula.'),
    h('div', {class: 'bolso-actions'},
      h('a', {class: 'btn primary', href: b.pdf, target: '_blank', rel: 'noopener'}, icon('note', 16), 'Abrir o PDF'),
      h('a', {class: 'btn ghost', href: b.pdf, download: file}, 'Baixar (.pdf)')),
    h('a', {class: 'bolso-capa', href: b.pdf, target: '_blank', rel: 'noopener', 'aria-label': `Abrir o Resumo de Bolso da Aula ${n} (PDF)`}, h('img', {src: b.capa, alt: `Primeira página do Resumo de Bolso da Aula ${n}`, loading: 'lazy', width: '496', height: '702'})),
    h('object', {class: 'bolso-pdf', data: b.pdf + '#view=FitH', type: 'application/pdf', 'aria-label': `Resumo de Bolso da Aula ${n}`},
      h('p', {}, 'Seu navegador não mostra PDF aqui. ', h('a', {href: b.pdf, target: '_blank', rel: 'noopener'}, 'Abrir o PDF')))));
}

/* ---------- Resumo em palavras-chave (topo da Visão geral) ---------- */
/** Encurta o nome de um conceito para caber num botão: tira parênteses e corta em " e ", ":" ou " – " quando ainda está longo. */
function shortKw(t) {
  let x = String(t || '').replace(/\s*\([^)]*\)/g, '').trim();
  if (x.length > 26) x = x.split(/\s+[–—-]\s+|:\s+|\s+e\s+|\s+ou\s+|\s+x\s+|\s+×\s+/)[0];
  if (x.length > 30) { const w = x.split(' '); x = ''; for (const a of w) { if ((x + ' ' + a).trim().length > 28) break; x = (x + ' ' + a).trim(); } }
  return x;
}
/** Início, meio e fim: as seções em três terços; cada seção contribui com até 2 palavras-chave (campo `keywords` da seção manda, se existir). */
function kwGroups(l) {
  const byId = new Map(l.concepts.map(c => [c.id, c]));
  const secs = l.sections.map(s => {
    let kws = (s.keywords && s.keywords.length) ? s.keywords : (s.concepts || []).slice(0, 2).map(id => shortKw(byId.get(id)?.pt)).filter(Boolean);
    if (!kws.length) kws = /^abertura/i.test(s.title) ? [] : [shortKw(s.title.split(/:\s|\s[–—]\s/)[0])];
    return {s, kws: [...new Set(kws)].slice(0, 2)};
  }).filter(x => x.kws.length);
  const seen = new Set();  // a mesma palavra não aparece duas vezes no resumo
  for (const x of secs) x.kws = x.kws.filter(k => { const key = k.toLowerCase(); if (seen.has(key)) return false; seen.add(key); return true; });
  const live = secs.filter(x => x.kws.length);
  const n = live.length, a = Math.ceil(n / 3), b = Math.ceil((n - a) / 2);
  return [['Início', live.slice(0, a)], ['Meio', live.slice(a, a + b)], ['Fim', live.slice(a + b)]].filter(g => g[1].length);
}
function kwBody(l) {
  const root = h('div', {class: 'kw-groups'});
  for (const [label, secs] of kwGroups(l)) {
    root.append(h('section', {class: 'kw-group', 'aria-label': label},
      h('h3', {class: 'kw-h'}, label),
      h('ul', {class: 'kw-list'}, secs.flatMap(({s, kws}) => kws.map(k => h('li', {}, h('a', {class: 'kw', href: `#academy/${l.lesson_id}/${s.id}`, title: `Ir para: ${s.title}`}, k, h('span', {class: 'sr-only'}, ` (seção: ${s.title})`))))))));
  }
  return root;
}
function kwSummary(l) {
  const box = h('section', {class: 'card kw-card', 'aria-label': 'Resumo da aula em palavras-chave'});
  const body = h('div', {class: 'kw-clip'}, kwBody(l));
  const more = h('button', {type: 'button', class: 'btn ghost sm kw-more', hidden: true}, 'Mostrar tudo em tela cheia');
  box.append(h('h2', {class: 'kw-title'}, 'A aula em palavras-chave'), h('p', {class: 'muted small'}, 'Do começo ao fim da aula. Toque numa palavra para ir direto à parte que explica o assunto.'), body, more);
  more.onclick = () => {
    const dlg = h('dialog', {class: 'kw-dialog', 'aria-label': 'Resumo da aula em tela cheia'});
    const close = h('button', {type: 'button', class: 'btn primary'}, 'Fechar');
    close.onclick = () => dlg.close();
    dlg.append(h('div', {class: 'kw-dhead'}, h('h2', {}, `Aula ${String(l.number).padStart(2, '0')}: palavras-chave`), close), kwBody(l));
    dlg.addEventListener('close', () => { dlg.remove(); more.focus(); });
    dlg.addEventListener('click', e => { if (e.target.closest('a.kw')) dlg.close(); });
    document.body.append(dlg); dlg.showModal();
  };
  whenMounted(box, () => { const chk = () => { more.hidden = !(body.scrollHeight > body.clientHeight + 4); box.classList.toggle('is-clipped', !more.hidden); const lim = body.getBoundingClientRect().bottom; for (const a of body.querySelectorAll('a,button')) { if (a.getBoundingClientRect().bottom > lim + 1) { a.tabIndex = -1; a.setAttribute('aria-hidden', 'true'); a.style.visibility = 'hidden'; } else { a.removeAttribute('tabindex'); a.removeAttribute('aria-hidden'); a.style.visibility = ''; } } }; chk(); addEventListener('resize', chk, {passive: true}); document.fonts?.ready?.then(chk); });
  return box;
}

/* ---------- Visão geral ---------- */
function overview(p, l) {
  const st = lessonStats(l), nx = nextSection(l), weak = weakConcepts(l);
  p.append(h('div', {class: 'grid-2'},
    h('div', {class: 'card aceso'},
      h('h2', {}, nx ? nx.title : 'Hora de praticar'),
      h('p', {class: 'meta'}, nx ? `Próxima seção do caderno · ≈ ${nx.minutes} min de aula` : 'Caderno concluído'),
      h('p', {}, nx ? nx.summary : 'Você marcou todas as seções. Fixe com flashcards e exercícios.'),
      h('a', {class: 'btn primary', href: nx ? `#academy/${l.lesson_id}/${nx.id}` : `#academy/${l.lesson_id}/praticar`}, nx ? 'Abrir seção' : 'Praticar', icon('chevron', 16))),
    h('div', {class: 'card'},
      h('h2', {class: 'h3'}, 'Seu domínio desta aula'),
      meter('Lido', st.viewed, st.sections), meter('Estudado', st.studied, st.sections), meter('Praticado', st.answered + st.exDone, st.questionTotal + st.exTotal), meter('Competências', st.comps, st.compTotal),
      h('p', {class: 'muted small'}, 'Ler não é o mesmo que dominar: as competências você mesmo confirma depois de praticar.'))));
  p.append(kwSummary(l));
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

/* ---------- Caderno (em passos: uma seção por vez) ---------- */
let glideId = 0;
/** Rola a página até a posição em que as abas (Visão geral, Caderno…) ficam coladas no topo. */
function glideToTabs(p, ms = 450) {
  const root = p.closest('.page.lesson'), sent = root?.querySelector('.tabs-sentinel'), wrap = root?.querySelector('.tabs-wrap');
  if (!sent || !wrap) return;
  const y0 = scrollY, y1 = Math.max(0, Math.round(sent.getBoundingClientRect().top + y0 - (parseFloat(getComputedStyle(wrap).top) || 0)));
  cancelAnimationFrame(glideId);
  if (reduced() || Math.abs(y1 - y0) < 2) { scrollTo({top: y1, behavior: 'auto'}); return; }
  const html = document.documentElement, t0 = performance.now(), ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const evs = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
  const end = () => { cancelAnimationFrame(glideId); html.style.scrollBehavior = ''; evs.forEach(n => removeEventListener(n, end)); };
  html.style.scrollBehavior = 'auto';
  evs.forEach(n => addEventListener(n, end, {passive: true, once: true}));
  const step = now => {
    const k = Math.min(1, (now - t0) / ms);
    scrollTo(0, y0 + (y1 - y0) * ease(k));
    if (k < 1) glideId = requestAnimationFrame(step); else end();
  };
  glideId = requestAnimationFrame(step);
}

function notebook(p, l, sec) {
  const total = l.sections.length;
  if (!total) { p.append(h('p', {class: 'muted'}, 'Esta aula ainda não tem seções no caderno.')); return; }
  const idx = Math.max(0, l.sections.findIndex(s => s.id === sec?.id));
  const nextHref = idx < total - 1 ? `#academy/${l.lesson_id}/${l.sections[idx + 1].id}` : `#academy/${l.lesson_id}/praticar`;
  const list = h('ol', {});
  l.sections.forEach((s, i) => {
    const done = isDone(K.section(l, s.id));
    list.append(h('li', {}, h('a', {href: `#academy/${l.lesson_id}/${s.id}`, 'data-sec': s.id, class: (done ? 'done' : '') + (i === idx ? ' active' : ''), 'aria-current': i === idx ? 'step' : null, title: s.title}, h('span', {class: 'toc-n'}, done ? icon('check', 18) : String(i + 1)), h('span', {class: 'toc-t'}, s.title))));
  });
  const menuBtn = h('button', {type: 'button', class: 'btn primary nb-menu-btn', 'aria-expanded': 'false', 'aria-controls': 'nb-menu'}, icon('note', 16), h('span', {}, 'Seções do caderno'), icon('chevron', 16));
  const menuWrap = h('div', {class: 'nb-menu-wrap'}, h('div', {class: 'nb-menu-in'}, h('nav', {class: 'toc nb-menu', id: 'nb-menu', 'aria-label': 'Seções do caderno'}, list)));
  menuWrap.inert = true;
  const bar = h('div', {class: 'nb-wiz'},
    h('div', {class: 'nb-wiz-row'}, menuBtn, h('span', {class: 'spacer'}), h('a', {class: 'btn nb-next', href: nextHref}, 'Avançar', icon('chevron', 16))),
    menuWrap);
  const setOpen = (v, glide) => {
    menuBtn.setAttribute('aria-expanded', String(v));
    menuWrap.classList.toggle('open', v);
    menuWrap.inert = !v;
    if (v && glide) glideToTabs(p);
  };
  menuBtn.onclick = () => setOpen(menuBtn.getAttribute('aria-expanded') !== 'true', true);
  list.addEventListener('click', e => { if (e.target.closest('a')) setOpen(false); });
  const body = h('div', {class: 'reader'}, renderSection(l, l.sections[idx], idx));
  p.append(h('div', {class: 'notebook nb-wizard'}, bar, h('div', {}, body)));
  whenMounted(p, () => {
    // clicar fora do menu (ou apertar Esc) fecha
    const away = e => {
      if (!p.isConnected) { document.removeEventListener('pointerdown', away, true); document.removeEventListener('keydown', esc); return; }
      if (menuBtn.getAttribute('aria-expanded') === 'true' && !menuBtn.contains(e.target) && !menuWrap.contains(e.target)) setOpen(false);
    };
    const esc = e => { if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') { setOpen(false); menuBtn.focus({preventScroll: true}); } };
    document.addEventListener('pointerdown', away, true);
    document.addEventListener('keydown', esc);
    spy(p, l);
  });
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
  const blks = s.blocks.map(b => block(b, l)); sec.append(...blks); starSection(l, s, blks);
  if (s.concepts.length) sec.append(h('div', {class: 'nb-concepts'}, h('span', {class: 'muted small'}, 'Conceitos desta seção'),
    h('div', {class: 'chips'}, s.concepts.map(cid => { const c = l.concepts.find(x => x.id === cid); return c && h('button', {class: 'chip' + (isDone(K.concept(l, cid)) ? ' done' : ''), onclick: () => openConcept(l, cid)}, c.pt); }))));
  const btn = h('button', {class: 'btn ' + (isDone(key) ? 'done' : 'quiet'), disabled: !S.repo}, isDone(key) ? [icon('check', 16), 'Seção estudada'] : 'Marcar seção como estudada');
  btn.onclick = async () => {
    const v = !isDone(key);
    try {
      await setDone(key, v);
      btn.className = 'btn ' + (v ? 'done pop' : 'quiet'); btn.replaceChildren(...(v ? [icon('check', 16), 'Seção estudada'] : ['Marcar seção como estudada']));
      document.querySelectorAll(`a[data-sec="${s.id}"]`).forEach(a => { a.classList.toggle('done', v); a.querySelector('.toc-n')?.replaceChildren(v ? icon('check', 12) : String(i + 1)); });
      markTrack(l, s.id, v);
      if (v) toast('Seção marcada como estudada');
    } catch (e) { toast(e.message, 'err'); }
  };
  const nav = h('footer', {class: 'nb-foot'}, btn,
    h('span', {class: 'spacer'}),
    i > 0 ? h('a', {class: 'btn ghost', href: `#academy/${l.lesson_id}/${l.sections[i - 1].id}`}, icon('back', 16), 'Anterior') : null,
    i < l.sections.length - 1 ? h('a', {class: 'btn nb-next', href: `#academy/${l.lesson_id}/${l.sections[i + 1].id}`}, 'Avançar', icon('chevron', 16)) : h('a', {class: 'btn nb-next', href: `#academy/${l.lesson_id}/praticar`}, 'Avançar', icon('chevron', 16)));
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
