// Guia Academia QE — shell, roteamento e telas gerais. Local First: todo progresso fica neste navegador.
import {initGapToggle} from './gaps.mjs';
import {viewBolso} from './bolso.mjs';
import {viewLab} from './lab.mjs';
import {viewConcepts} from './concepts.mjs';
import {h, md, icon, bar, badge, toast, confirmDialog, reveal, norm, download, fmtDate, reduced, whenMounted, stackTables} from './ui.mjs';
import {S, bus, init, change, save, rec, isDone, setDone, get, K, lessonStats, nextSection, weakConcepts, syncFromLegacy, legacyDone, reconcile} from './store.mjs';
import {viewAcademy, viewLesson, viewTutorials} from './lesson.mjs';
import {mountPractice} from './practice.mjs';
import {reset, merge} from './study.mjs';
import {snapshot, bundle, decode, restoreLegacy, replacement, factory} from './compat.mjs';
import {legacyMetrics, clearLegacyMetrics} from './legacy-metrics.mjs';
import {clearLearningLegacy, clearOffline, rememberReading, restoreReading} from './release-fixes.mjs';
import {rememberRoute, migrateCompletions} from './finalize.mjs';
import {MG_HISTORY, MG_ALL, mgSnapshot, mgClear, mgRestore} from './mg-data.mjs';
import {dueCards, competence} from './adaptive.mjs';
import {mountOffline, forceUpdate} from './pwa.mjs';
import {viewGuide, viewModule, viewGlossary, guideMeta} from './guide.mjs';
import {aboutButton, viewChangelog} from './about.mjs';
import {viewApostila} from './export.mjs';
import {mountFocus} from './focus.mjs';
import {mountDialogs} from './dialogs.mjs';

const $ = id => document.getElementById(id);
const main = $('main');
const NAV = [
  ['home', 'Início', 'home'], ['academy', 'Academia QE', 'academy'], ['guia', 'Guia QA', 'guide'], ['acervo', 'Acervo dos alunos', 'library'], ['academy/tutoriais', 'Tutoriais', 'play'],
  ['review', 'Revisar', 'review'], ['minigames', 'Minigames', 'game'], ['study', 'Meu estudo', 'user'], ['apostila', 'Minha apostila', 'book'], ['bolso', 'Resumos de Bolso', 'pocket'], ['help', 'Ajuda', 'help']];
const MOBILE = {home: 'Início', academy: 'Academia', guia: 'Guia QA', review: 'Revisar'};

/* ---------- Shell ---------- */
function buildNav() {
  const side = $('nav'), mob = $('mobile');
  side.replaceChildren(); mob.replaceChildren();
  NAV.forEach(([id, label, ic], i) => {
    if (i === 5) side.append(h('hr', {class: 'nav-sep'}));
    side.append(h('a', {href: '#' + id, 'data-route': id, class: 'nav-item'}, icon(ic), h('span', {}, label), id === 'review' ? h('span', {class: 'nav-count', 'data-due': '', hidden: true}) : null));
    if (MOBILE[id]) mob.append(h('a', {href: '#' + id, 'data-route': id}, h('span', {class: 'mob-ic'}, icon(ic, 22), id === 'review' ? h('span', {class: 'mob-dot', 'data-due': '', hidden: true}) : null), h('span', {}, MOBILE[id])));
  });
  mob.append(h('button', {type: 'button', class: 'mob-more', 'aria-haspopup': 'dialog', onclick: openMore}, h('span', {class: 'mob-ic'}, icon('plus', 22)), h('span', {}, 'Mais')));
}
/* Menu "Mais" no celular: itens secundários, Sobre e versão (bottom sheet). */
function openMore() {
  const items = NAV.filter(([id]) => !MOBILE[id]);
  const d = h('dialog', {class: 'dlg more-sheet', 'aria-label': 'Mais opções'},
    h('nav', {'aria-label': 'Mais opções'}, items.map(([id, label, ic]) => h('a', {class: 'nav-item', href: '#' + id, onclick: () => d.close()}, icon(ic), h('span', {}, label))),
      h('button', {class: 'nav-item', type: 'button', onclick: () => { d.close(); document.getElementById('about')?.click(); }}, icon('info'), h('span', {}, 'Sobre o aplicativo')),
      h('button', {class: 'nav-item', type: 'button', onclick: () => { d.close(); forceUpdate(); }}, icon('replay'), h('span', {}, 'Atualizar o app')),
      h('div', {class: 'nav-item tz-row', role: 'group', 'aria-label': 'Tamanho do texto'}, icon('zoom'), h('span', {}, 'Tamanho do texto'), h('span', {class: 'tz-inline'}, tzControls())),
      document.getElementById('tts')?.hidden === false ? h('button', {class: 'nav-item', type: 'button', 'data-tts-toggle': '', 'aria-pressed': String(ttsPref()), onclick: () => { d.close(); setTTS(!ttsPref(), true); }}, icon('sound'), h('span', {}, ttsPref() ? 'Desligar a leitura em voz alta' : 'Ligar a leitura em voz alta')) : null),
    h('p', {class: 'muted small'}, `Versão ${S.build?.app_version || ''} · conteúdo ${S.build?.content_version || ''}`),
    h('form', {method: 'dialog'}, h('button', {class: 'btn ghost', style: {width: '100%'}}, 'Fechar')));
  d.addEventListener('close', () => d.remove()); d.addEventListener('click', e => { if (e.target === d) d.close(); });
  document.body.append(d); d.showModal();
}
function updateDue() {
  if (!S.state) return;
  const n = dueCards(S.bank.cards, S.state).length;
  document.querySelectorAll('[data-due]').forEach(el => { el.textContent = el.classList.contains('mob-dot') ? '' : n; el.hidden = !n; });
}

/* Tema: claro por padrão, independentemente do aparelho; o escuro só quando a pessoa escolhe no botão. */
function applyTheme(v) {
  const t = v === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = t;
  $('theme').replaceChildren(icon(t === 'dark' ? 'sun' : 'moon'));
  $('theme').setAttribute('aria-label', t === 'dark' ? 'Usar tema claro' : 'Usar tema escuro');
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', t === 'dark' ? '#14141C' : '#F7F7FA');
}
function themePref() { try { return localStorage.getItem('guia-qa-theme') || 'light'; } catch { return 'light'; } }

/* Leitura em voz alta: o botão da barra liga o botão flutuante (src/tts.mjs, carregado só quando ligado).
   Some onde o navegador não tem síntese de voz ou não tem voz em português. */
const TTS_KEY = 'guia-qa-tts';
const ttsPref = () => { try { return localStorage.getItem(TTS_KEY) === '1'; } catch { return false; } };
let ttsMod = null;
function ttsAvailable() {
  if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance !== 'function') return false;
  const vs = speechSynthesis.getVoices();
  return !vs.length || vs.some(v => /^pt/i.test(v.lang)); // lista vazia: as vozes ainda estão carregando
}
async function setTTS(on, first = false) {
  try { localStorage.setItem(TTS_KEY, on ? '1' : '0'); } catch {}
  for (const b of document.querySelectorAll('[data-tts-toggle]')) { b.setAttribute('aria-pressed', String(on)); b.title = on ? 'Desligar a leitura em voz alta' : 'Ligar a leitura em voz alta'; }
  try {
    if (on) { ttsMod ||= await import('./tts.mjs'); ttsMod.enable({first}); }
    else ttsMod?.disable();
  } catch (e) { console.error(e); toast('Não foi possível ligar a leitura em voz alta.', 'err'); }
}
function mountTTS() {
  const b = h('button', {id: 'tts', class: 'icon-btn', type: 'button', 'data-tts-toggle': '', 'aria-pressed': 'false', 'aria-label': 'Leitura em voz alta', onclick: () => setTTS(!ttsPref(), true)}, icon('sound'));
  b.hidden = !ttsAvailable();
  $('theme').before(b);
  const check = () => { const ok = ttsAvailable(); b.hidden = !ok; if (!ok && ttsPref()) ttsMod?.disable(); };
  if ('speechSynthesis' in window) speechSynthesis.addEventListener?.('voiceschanged', check);
  if (!b.hidden && ttsPref()) setTTS(true); else setTTS(false);
}

/* Tamanho do texto: a lupa da barra abre A− · porcentagem · A+. Aumenta só o texto do conteúdo (parágrafos, listas,
   tabelas, código); títulos crescem um quarto do aumento; menus, abas e barras ficam iguais (CSS em components.css). */
const TZ_KEY = 'guia-qa-text-zoom', TZ_MIN = 80, TZ_MAX = 200, TZ_STEP = 10;
const tzPref = () => { try { const v = +localStorage.getItem(TZ_KEY); return v >= TZ_MIN && v <= TZ_MAX ? v : 100; } catch { return 100; } };
function applyTZ(v) {
  const r = document.documentElement;
  r.style.setProperty('--tz', String(v / 100));
  if (v === 100) delete r.dataset.tz; else r.dataset.tz = String(v);
  for (const o of document.querySelectorAll('[data-tz-out]')) o.textContent = v + '%';
  for (const b of document.querySelectorAll('[data-tz-step]')) b.disabled = +b.dataset.tzStep < 0 ? v <= TZ_MIN : v >= TZ_MAX;
  dispatchEvent(new Event('resize')); // botão de leitura e marcações se reposicionam
}
function setTZ(v) { v = Math.max(TZ_MIN, Math.min(TZ_MAX, v)); try { localStorage.setItem(TZ_KEY, String(v)); } catch {} applyTZ(v); }
function tzControls() {
  const step = d => h('button', {class: 'tz-a' + (d > 0 ? ' big' : ''), type: 'button', 'data-tz-step': String(d), 'aria-label': d > 0 ? 'Aumentar o texto' : 'Diminuir o texto', title: d > 0 ? 'Aumentar o texto' : 'Diminuir o texto', onclick: () => setTZ(tzPref() + d * TZ_STEP)}, 'A');
  return [step(-1), h('button', {class: 'tz-val', type: 'button', 'data-tz-out': '', 'aria-live': 'polite', title: 'Voltar a 100%', 'aria-label': 'Tamanho do texto. Tocar para voltar a 100%', onclick: () => setTZ(100)}, tzPref() + '%'), step(1)];
}
function mountTextZoom() {
  const pop = h('div', {class: 'tz-pop', id: 'tz-pop', role: 'group', 'aria-label': 'Tamanho do texto', hidden: true}, tzControls());
  const b = h('button', {id: 'tz', class: 'icon-btn', type: 'button', 'aria-label': 'Tamanho do texto', title: 'Tamanho do texto', 'aria-expanded': 'false', 'aria-controls': 'tz-pop'}, icon('zoom'));
  const wrap = h('div', {class: 'tz-wrap'}, b, pop);
  const close = (focus = false) => { if (pop.hidden) return; pop.classList.add('out'); b.setAttribute('aria-expanded', 'false'); setTimeout(() => { pop.hidden = true; pop.classList.remove('out'); }, reduced() ? 0 : 160); if (focus) b.focus(); };
  b.onclick = () => { if (!pop.hidden) return close(); pop.hidden = false; b.setAttribute('aria-expanded', 'true'); applyTZ(tzPref()); };
  document.addEventListener('click', e => { if (!wrap.contains(e.target)) close(); }, true);
  wrap.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(true); } });
  addEventListener('hashchange', () => close());
  $('tts').after(wrap);
  applyTZ(tzPref());
}

/* ---------- Roteamento com transição ---------- */
let current = '', renderDone = Promise.resolve();
const route = () => decodeURIComponent(location.hash.slice(1)) || 'home';
function render() {
  const r = route(); const [base, a, b] = r.split('/');
  try { rememberRoute(localStorage, r); if (base === 'academy' && a) localStorage.setItem('guia-qa-resume-academy', r); } catch {}
  if (base === 'learn' || base === 'road') { location.replace('#' + (base === 'road' || a === 'trilhas' ? 'guia-trilhas' : 'guia')); return; }
  const area = base === 'academy' && a === 'tutoriais' ? 'tutoriais' : AREA_OF(base);
  document.documentElement.dataset.area = area;
  const chip = $('area-chip'); if (chip) { const [t, ic] = AREAS[area]; chip.replaceChildren(icon(ic, 16), h('span', {}, t)); chip.hidden = area === 'neutro'; }
  const navKey = base === 'academy' && a === 'tutoriais' ? 'academy/tutoriais' : base.startsWith('guia') || base === 'glossario' ? 'guia' : ['adaptive', 'practice', 'minigames'].includes(base) ? 'review' : base;
  // nos minigames, o menu lateral marca "Minigames" e o menu de baixo do celular continua marcando "Revisar"
  document.querySelectorAll('[data-route]').forEach(n => {
    const key = base === 'minigames' && n.closest('#nav') ? 'minigames' : navKey;
    if (n.dataset.route === key) n.setAttribute('aria-current', 'page'); else n.removeAttribute('aria-current');
  });
  let view;
  try {
    if (base === 'academy' && a === 'tutoriais') view = viewTutorials();
    else if (base === 'academy' && a) { const l = S.lessons.find(x => x.lesson_id === a); view = l ? viewLesson(l, b) : notFound(); }
    else if (base === 'guia' && a) view = viewModule(a);
    else view = ({home, academy: viewAcademy, acervo, guia: () => viewGuide('modulos'), 'guia-trilhas': () => viewGuide('trilhas'), 'guia-ferramentas': () => viewGuide('ferramentas'), glossario: () => viewGlossary(a), changelog: viewChangelog, apostila: viewApostila, bolso: viewBolso, laboratorio: viewLab, conceitos: viewConcepts, review, adaptive: review, practice: review, minigames: () => lazyMinigames(a), study, help})[base]?.() || notFound();
  } catch (e) { console.error(e); view = h('div', {class: 'page'}, h('h1', {}, 'Algo deu errado'), h('p', {}, e.message)); }
  const sameLesson = base === 'academy' && a && current.split('/')[1] === a;
  const swap = () => { main.replaceChildren(view); stackTables(main); document.title = [view.dataset.part, view.querySelector('h1')?.textContent || 'Início', 'Guia Academia QE'].filter(Boolean).join(' · '); };
  if (document.startViewTransition && !reduced() && current) {
    document.documentElement.dataset.vt = sameLesson ? 'tab' : 'page';
    renderDone = document.startViewTransition(swap).updateCallbackDone.catch(() => {});
  } else { swap(); renderDone = Promise.resolve(); }
  current = r;
  updateDue();
}
const AREAS = {guia: ['Guia QA', 'guide'], academia: ['Academia QE', 'academy'], alunos: ['Acervo dos alunos', 'library'], bolso: ['Resumos de Bolso', 'pocket'], tutoriais: ['Tutoriais', 'play'], lab: ['Laboratório de QA', 'sparkle'], neutro: ['', 'home']};
function AREA_OF(base) { return base === 'academy' ? 'academia' : base.startsWith('guia') || base === 'glossario' ? 'guia' : base === 'acervo' ? 'alunos' : base === 'bolso' ? 'bolso' : base === 'laboratorio' ? 'lab' : 'neutro'; }
const notFound = () => h('div', {class: 'page'}, h('h1', {}, 'Página não encontrada'), h('p', {}, 'O endereço pode ter mudado.'), h('a', {class: 'btn primary', href: '#home'}, 'Ir para o início'));

// Tabelas que aparecem depois (abas da aula, seções abertas, diálogos) também ganham o formato de cartão no celular.
new MutationObserver(muts => { if (muts.some(m => [...m.addedNodes].some(n => n.nodeType === 1 && (n.tagName === 'TABLE' || n.querySelector?.('table'))))) stackTables(main); }).observe(main, {childList: true, subtree: true});

initGapToggle($('gap-toggle'), main);

/* ---------- Início ---------- */
function nextLesson() { const today = new Date().toISOString().slice(0, 10); return (S.acervo?.upcoming || []).filter(u => u.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0] || null; }
function greet() { const hr = new Date().getHours(); return hr < 12 ? 'Bom dia' : hr < 18 ? 'Boa tarde' : 'Boa noite'; }
function home() {
  const root = h('div', {class: 'page home'});
  const l = S.lessons.at(-1);
  const isNew = !(S.state?.records || []).some(r => ['progress', 'attempts', 'reviews', 'history'].includes(r.kind));
  root.append(h('header', {class: 'page-head'},
    h('h1', {}, isNew ? 'Seu caderno de estudos de QA' : `${greet()}. Vamos continuar?`),
    h('p', {class: 'lede'}, isNew ? 'As aulas da Academia em cadernos, prática ativa e um guia de referência. Sem cadastro: tudo fica salvo neste navegador.' : 'Seu progresso está salvo neste dispositivo.')));
  const setor = (k, t, d) => h('h2', {class: 'setor', 'data-fase': k}, t, d ? h('small', {}, d) : null);
  if (l) root.append(setor(3, 'Agora', isNew ? 'Comece por aqui' : 'De onde você parou'), lessonNews(l));
  root.append(setor(0, 'Ambientes', 'Escolha um'), envTiles(l), setor(1, 'Seu progresso'), progressPanel(), setor(2, 'Praticar', 'Depois de ler'), practiceSplit());
  if (isNew) root.append(h('ol', {class: 'onboard', 'data-reveal': '', 'aria-label': 'Como usar o Guia'},
    h('li', {}, h('span', {}, '1'), h('div', {}, h('strong', {}, 'Leia o caderno da aula'), h('small', {}, 'Na ordem em que os temas foram apresentados.'))),
    h('li', {}, h('span', {}, '2'), h('div', {}, h('strong', {}, 'Pratique'), h('small', {}, 'Flashcards, quiz e exercícios com resposta-modelo.'))),
    h('li', {}, h('span', {}, '3'), h('div', {}, h('strong', {}, 'Revise em dias diferentes'), h('small', {}, 'O app avisa quando um cartão volta para revisão.')))));
  const weak = l ? weakConcepts(l, 3) : [];
  root.append(h('h2', {class: 'setor', 'data-fase': 4}, 'Para hoje'), h('ul', {class: 'today'},
    h('li', {}, h('span', {class: 'today-ic'}, icon('flame', 18)), h('div', {}, h('strong', {}, weak.length ? 'Pontos para reforçar' : 'Nenhuma dificuldade registrada'),
      weak.length ? h('div', {class: 'chips'}, weak.map(c => h('a', {class: 'chip', href: `#academy/${l.lesson_id}/${c.id}`}, c.pt))) : h('small', {}, 'Erros em quizzes e cartões marcados como difíceis aparecem aqui.'))),
    nextLesson() ? h('li', {}, h('span', {class: 'today-ic'}, icon('academy', 18)), h('div', {}, h('strong', {}, `Próxima aula prevista: ${fmtDate(nextLesson().date)}`), h('small', {}, 'O caderno da aula é publicado depois do encontro.'))) : null));
  if (!isNew && S.state) {
    let last = 0; try { last = Number(localStorage.getItem('guia-qa-last-backup') || 0); } catch {}
    if (Date.now() - last > 7 * 864e5) root.append(h('div', {class: 'notice soft'}, icon('download', 18), h('span', {}, last ? 'Seu último backup tem mais de uma semana.' : 'Você ainda não exportou um backup do seu progresso.'), h('a', {class: 'link', href: '#study'}, 'Fazer backup')));
  }
  whenMounted(root, () => reveal(root));
  return root;
}
/* Aviso da aula mais recente publicada, com o ponto de onde continuar. */
function lessonNews(l) {
  const st = lessonStats(l), nx = nextSection(l), nn = String(l.number).padStart(2, '0');
  let resume = null; try { resume = localStorage.getItem('guia-qa-resume-academy'); } catch {}
  const target = nx ? `#academy/${l.lesson_id}/${nx.id}` : `#academy/${l.lesson_id}/praticar`;
  return h('section', {class: 'news-card', 'data-reveal': '', 'aria-labelledby': 'news-t'},
    h('div', {class: 'news-copy'},
      h('p', {class: 'news-tag'}, icon('sparkle', 16), h('span', {}, `Aula ${nn} disponível!`)),
      h('h2', {id: 'news-t'}, l.title),
      h('p', {class: 'news-meta'}, `${fmtDate(l.date)} · ${st.sections} seções · ${st.conceptTotal} conceitos`),
      h('p', {class: 'news-next'}, nx ? (st.studied ? `Continue em: ${nx.title}` : `Comece por: ${nx.title}`) : 'Caderno concluído. Hora de praticar.')),
    h('div', {class: 'news-actions'},
      h('a', {class: 'btn primary', href: target}, nx && st.studied ? 'Continuar estudando' : nx ? 'Abrir a aula' : 'Praticar agora', icon('chevron', 16)),
      resume && '#' + resume !== target && /^academy\/[^/]+\/./.test(resume) ? h('a', {class: 'btn ghost', href: '#' + resume}, 'Voltar ao último ponto') : null));
}
/* Duas barras de progresso: Academia QE (seções estudadas em todas as aulas) e Guia QA (módulos concluídos). */
function progressPanel() {
  const secs = S.lessons.reduce((a, l) => { const st = lessonStats(l); return [a[0] + st.studied, a[1] + st.sections]; }, [0, 0]);
  const mods = guideMeta().groups.flatMap(g => g.modules), done = mods.filter(isDone).length;
  const row = (href, ic, tone, name, n, total, unit) => {
    const pct = total ? Math.round(n / total * 100) : 0;
    return h('a', {class: 'prog-row ' + tone, href},
      h('span', {class: 'prog-ic', 'aria-hidden': 'true'}, icon(ic, 18)),
      h('span', {class: 'prog-name'}, name),
      h('span', {class: 'prog-bar', 'aria-hidden': 'true'}, h('span', {style: {'--p': pct / 100}})),
      h('span', {class: 'prog-num'}, h('strong', {}, `${pct}%`), ' ', h('small', {}, `${n} de ${total} ${unit}`)));
  };
  return h('section', {class: 'prog-panel', 'data-reveal': '', 'aria-label': 'Seu progresso e novidades'},
    row('#academy', 'academy', 'academia', 'Academia QE', secs[0], secs[1], 'seções'),
    row('#guia', 'guide', 'guia', 'Guia QA', done, mods.length, 'módulos'),
    acervoRow());
}
/* Terceira linha: o material mais recente do Acervo dos alunos (a última linha preenchida da planilha).
   Mostra a cópia guardada na hora e confere a planilha em segundo plano (no máximo a cada 10 min). "Novo" some depois que a pessoa abre o Acervo. */
const ACERVO_SEEN = 'guia-qa-acervo-visto';
function acervoRow() {
  const a = h('a', {class: 'prog-row alunos acv-row', href: '#acervo'});
  const fill = v => {
    const local = [...(S.acervo?.contributions || []), ...(S.acervo?.links || [])];
    const sheet = v?.items || [];
    const last = sheet.at(-1) || local.at(-1) || null;
    const total = local.length + sheet.length;
    let seen = ''; try { seen = localStorage.getItem(ACERVO_SEEN) || ''; } catch {}
    const href = last ? (last.url || last.path || '') : '';
    const isNew = !!last && href !== seen;
    const tg = last ? typeOf(last) : null;
    a.replaceChildren(
      h('span', {class: 'prog-ic', 'aria-hidden': 'true'}, icon('library', 18)),
      h('span', {class: 'prog-name'}, 'Acervo dos alunos', isNew ? h('span', {class: 'acv-new'}, 'Novo') : null),
      last ? h('span', {class: 'acv-latest'}, h('span', {class: 'acv-tag t-' + tg}, typeLabel(last)),
        h('span', {class: 'acv-latest-t', title: last.title}, h('span', {class: 'sr-only'}, 'Mais recente: '), last.title, last.shared_by ? h('small', {}, ` · ${last.shared_by}`) : null))
        : h('span', {class: 'acv-latest muted'}, 'Nenhum material ainda'),
      h('span', {class: 'prog-num'}, h('strong', {}, String(total)), ' ', h('small', {}, total === 1 ? 'material' : 'materiais')));
  };
  const cached = cachedSheet();
  fill(cached);
  if (navigator.onLine && (!cached || Date.now() - new Date(cached.at).getTime() > 10 * 60e3))
    loadSheet().then(v => { if (a.isConnected) fill(v); }).catch(() => {});
  return a;
}
/* Barra dividida: Revisão | Minigames, cada lado com o resumo do que há para fazer. */
function practiceSplit() {
  const due = S.state ? dueCards(S.bank.cards, S.state).length : 0;
  let rec = {}; try { rec = JSON.parse(localStorage.getItem('guia-qa-mg-records') || '{}') || {}; } catch {}
  const plays = Object.values(rec).reduce((a, r) => a + (r?.plays || 0), 0);
  const best = Math.max(0, ...Object.values(rec).map(r => r?.best || 0));
  return h('nav', {class: 'split-bar', 'data-reveal': '', 'aria-label': 'Praticar'},
    h('a', {class: 'split-side review', href: '#review'},
      h('span', {class: 'split-ic', 'aria-hidden': 'true'}, icon('review', 20)),
      h('span', {class: 'split-t'}, h('strong', {}, 'Revisão'),
        h('small', {}, due ? `${due} ${due === 1 ? 'cartão' : 'cartões'} para revisar` : 'Revisão em dia'),
        h('small', {}, `${S.bank.questions.length} questões no quiz`))),
    h('a', {class: 'split-side games', href: '#minigames'},
      h('span', {class: 'split-ic', 'aria-hidden': 'true'}, icon('game', 20)),
      h('span', {class: 'split-t'}, h('strong', {}, 'Minigames'),
        h('small', {}, 'KaRoop · Tepow Ran · Forca'),
        h('small', {}, plays ? `Recorde: ${best.toLocaleString('pt-BR')} pts · ${plays} ${plays === 1 ? 'partida' : 'partidas'}` : 'Treine jogando'))));
}
/* Ambientes: três botões quadrados no alto do início, cada um com a cor do ambiente.
   A descrição aparece ao passar o mouse ou ao focar pelo teclado; no toque, o primeiro toque mostra a descrição e o segundo abre. */
function envTiles(l) {
  const mods = guideMeta().groups.flatMap(g => g.modules);
  const items = [
    ['#academy', 'academy', 'Academia QE', 'Cadernos das aulas, com prática.', l ? `${S.lessons.length} aula${S.lessons.length > 1 ? 's' : ''} · ${lessonStats(l).studied}/${lessonStats(l).sections} seções` : 'Em breve', 'academia'],
    ['#guia', 'guide', 'Guia QA', 'Referência de QA e QE por tema.', `${mods.filter(isDone).length}/${mods.length} módulos`, 'guia'],
    ['#acervo', 'library', 'Acervo dos alunos', 'Materiais da turma.', `${(S.acervo?.contributions?.length || 0) + (cachedSheet()?.items.length || 0)} materiais`, 'alunos']];
  const nav = h('nav', {class: 'env-tiles', 'aria-label': 'Ambientes'});
  let touch = false;
  const closeAll = except => nav.querySelectorAll('.env-tile.open').forEach(t => t !== except && t.classList.remove('open'));
  items.forEach(([href, ic, t, d, meta, tone], i) => {
    const a = h('a', {class: 'env-tile ' + tone, href, style: {'--i': i}, 'aria-label': `${t}: ${d}`},
      h('span', {class: 'env-tile-ic', 'aria-hidden': 'true'}, icon(ic, 30)),
      h('strong', {class: 'env-tile-t'}, t),
      h('span', {class: 'env-tile-d', 'aria-hidden': 'true'}, h('span', {class: 'env-tile-in'}, h('span', {}, d), h('small', {}, meta))));
    a.addEventListener('pointerdown', e => { touch = e.pointerType === 'touch' || e.pointerType === 'pen'; });
    a.addEventListener('click', e => {
      if (!touch || a.classList.contains('open')) return;
      e.preventDefault(); closeAll(a); a.classList.add('open');
    });
    nav.append(a);
  });
  const outside = e => { if (!nav.isConnected) return document.removeEventListener('pointerdown', outside); if (!nav.contains(e.target)) closeAll(); };
  document.addEventListener('pointerdown', outside);
  return nav;
}

/* ---------- Revisar ---------- */
function review() {
  const root = h('div', {class: 'page'});
  root.append(h('header', {class: 'page-head'}, h('h1', {}, 'Revisar'),
    h('p', {class: 'lede'}, 'Lembrar sem consultar fixa mais do que reler. Use os cartões em dias diferentes e o quiz misturado para alternar temas.')),
    h('a', {class: 'mg-cta', href: '#minigames'}, h('span', {class: 'mg-cta-ic', 'aria-hidden': 'true'}, icon('game', 26)), h('span', {class: 'mg-cta-t'}, h('strong', {}, 'Minigames'), h('small', {}, 'KaRoop · Tepow Ran · Forca')), icon('chevron', 20)));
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
// O Acervo lê direto a planilha do Google (compartilhada com "qualquer pessoa com o link"): tudo que está nela aparece aqui, sem revisão.
const ACERVO_PLANILHA = 'https://docs.google.com/spreadsheets/d/1etiP2OOxIFtwA3XbQOXDklKZnmOAHEr6WSM02tUSeMg/edit?gid=0#gid=0';
const ACERVO_CSV = 'https://docs.google.com/spreadsheets/d/1etiP2OOxIFtwA3XbQOXDklKZnmOAHEr6WSM02tUSeMg/gviz/tq?tqx=out:csv&headers=1&gid=0';
const ACERVO_DRIVE = 'https://drive.google.com/drive/folders/1OJHXBxLmQRxLyjoYRCCJIPzPOFxtCC-m?usp=sharing';
const ACERVO_CACHE = 'guia-qa-acervo-planilha-v2';
function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
// Só links http/https viram botão: qualquer outro esquema (javascript:, data:…) é descartado, porque a planilha é aberta para edição por terceiros.
function safeUrl(v) { try { const u = new URL(String(v).trim()); return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null; } catch { return null; } }
/* Tipo do material, pelo endereço do link: vira a tag e a cor do cartão no Acervo. */
const TAGS = {youtube: 'YouTube', pdf: 'PDF', doc: 'Doc', quizlet: 'Quizlet', notion: 'Notion', spotify: 'Spotify', drive: 'Drive', imagem: 'Imagem', md: 'MD', site: 'Site'};
/* Tipo escrito na coluna da planilha (entre "Conteúdo" e "Descrição") → tag do site. Valor desconhecido vira tag cinza com o próprio texto. */
const TYPE_ALIASES = {pdf: 'pdf', site: 'site', link: 'site', web: 'site', plataforma: 'site', youtube: 'youtube', yt: 'youtube', video: 'youtube',
  doc: 'doc', docs: 'doc', documento: 'doc', 'google docs': 'doc', word: 'doc', quizlet: 'quizlet', flashcards: 'quizlet', notion: 'notion',
  spotify: 'spotify', podcast: 'spotify', drive: 'drive', md: 'md', markdown: 'md', '.md': 'md', imagem: 'imagem', imagens: 'imagem', image: 'imagem', img: 'imagem', foto: 'imagem', print: 'imagem', screenshot: 'imagem'};
// categorias que a versão antiga adivinhava pelo endereço: não aparecem mais (a tag já diz o tipo)
const GUESSED = new Set(['Vídeo', 'Arquivo', 'Anotações', 'Flashcards', 'Link']);
const typeKey = v => { const k = norm(String(v || '').trim()); return k ? (TYPE_ALIASES[k] || 'outro') : ''; };
/** Tipo de um material: o da planilha, quando preenchido; senão, o que o endereço do link indica. */
function typeOf(x) { const k = typeKey(x.tipo); return k || tagOf(x.url || x.path || ''); }
function typeLabel(x) { const k = typeOf(x); return k === 'outro' ? String(x.tipo).trim().slice(0, 16) : TAGS[k]; }
/* Cor do cartão: tipo conhecido e preenchido na planilha → cor cheia. Campo vazio (tipo deduzido do link) ou formato novo → versão pastel das mesmas cores;
   formato novo escolhe sempre a mesma cor pastel a partir do próprio nome. */
const SOFT_KEYS = ['site', 'pdf', 'youtube', 'quizlet', 'doc', 'spotify', 'drive', 'imagem', 'notion'];
function toneClass(x) {
  const k = typeOf(x), raw = String(x.tipo || '').trim();
  if (!raw) return 'soft s-' + k;
  if (k === 'outro') { let n = 0; for (const c of norm(raw)) n = (n * 31 + c.charCodeAt(0)) >>> 0; return 'soft s-' + SOFT_KEYS[n % SOFT_KEYS.length]; }
  return 'tag-' + k;
}
/* Data de postagem (coluna A): aceita 5/11/2026, 05/11/26 14:30, 2026-11-05 e 5/11 (sem ano = ano atual). Devolve {y, m, d} ou null. */
function parseDate(v) {
  const t = String(v || '').trim(); let m;
  if ((m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return ok(+m[1], +m[2], +m[3]);
  if ((m = t.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?!\d)/))) return ok(m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : new Date().getFullYear(), +m[2], +m[1]);
  return null;
  function ok(y, mo, d) { const t = new Date(y, mo - 1, d); return t.getFullYear() === y && t.getMonth() === mo - 1 && t.getDate() === d ? {y, m: mo, d} : null; }
}
const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const MESES_LONGO = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const dayStart = dt => new Date(dt.y, dt.m - 1, dt.d).getTime();
const monthKey = dt => `${dt.y}-${String(dt.m).padStart(2, '0')}`;
function tagOf(href) {
  let u; try { u = new URL(href, location.href); } catch { return 'site'; }
  const host = u.hostname.replace(/^www\./, ''), path = u.pathname.toLowerCase();
  if (/(^|\.)(youtube\.com|youtu\.be)$/.test(host)) return 'youtube';
  if (host === 'quizlet.com' || host.endsWith('.quizlet.com')) return 'quizlet';
  if (/(^|\.)notion\.(so|site|com)$/.test(host)) return 'notion';
  if (path.endsWith('.pdf')) return 'pdf';
  if (path.endsWith('.md') || path.endsWith('.markdown')) return 'md';
  if (host === 'drive.google.com' || host === 'docs.google.com') return 'drive';
  return 'site';
}
function sheetItems(csv) {
  const rows = parseCsv(csv).filter(r => r.some(x => x.trim()));
  const head = (rows[0] || []).map(norm);
  const col = (names, fb) => { const i = head.findIndex(x => names.some(n => x.startsWith(n))); return i >= 0 ? i : fb; };
  const iA = col(['aluno', 'nome', 'publicad', 'compartilhad'], 1), iC = col(['conteudo', 'link'], 2);
  // coluna da data: pelo cabeçalho ("Data") ou, com o cabeçalho vazio, a coluna cujos valores são datas (hoje a A)
  let iDt = col(['data', 'postad'], -1);
  if (iDt < 0) {
    const data = rows.slice(1); let best = -1, bestN = 0;
    (rows[0] || []).forEach((_, j) => { if (j === iA || j === iC) return; const vals = data.map(r => (r[j] || '').trim()).filter(Boolean); const n = vals.filter(v => parseDate(v)).length; if (vals.length && n / vals.length >= .5 && n > bestN) { best = j; bestN = n; } });
    iDt = best;
  }
  // coluna do tipo: pelo cabeçalho ("Tipo", "Categoria", "Formato") ou, com o cabeçalho vazio, pela coluna cujos valores são tipos conhecidos
  let iT = col(['tipo', 'categoria', 'formato'], -1);
  if (iT < 0) {
    const data = rows.slice(1); let best = -1, bestN = 0;
    (rows[0] || []).forEach((_, j) => { if (j === iA || j === iC || j === iDt) return; const vals = data.map(r => (r[j] || '').trim()).filter(Boolean); const n = vals.filter(v => TYPE_ALIASES[norm(v)]).length; if (vals.length && n / vals.length >= .5 && n > bestN) { best = j; bestN = n; } });
    iT = best;
  }
  const iD = col(['descricao'], 4), seen = new Set(), out = [];
  for (const r of rows.slice(1)) {
    const url = safeUrl(r[iC] || ''); if (!url || seen.has(url)) continue; seen.add(url);
    const host = new URL(url).hostname.replace(/^www\./, '');
    out.push({title: (r[iD] || '').trim().slice(0, 200) || host, shared_by: (r[iA] || '').trim().slice(0, 80), category: '', tipo: iT >= 0 ? (r[iT] || '').trim().slice(0, 30) : '', date: iDt >= 0 ? parseDate(r[iDt]) : null, host, url});
  }
  return out;
}
function cachedSheet() { try { const v = JSON.parse(localStorage.getItem(ACERVO_CACHE) || 'null'); return v && Array.isArray(v.items) ? v : null; } catch { return null; } }
async function loadSheet() {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 12000);
  try {
    const res = await fetch(ACERVO_CSV, {signal: ctl.signal, cache: 'no-store'});
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const items = sheetItems(await res.text());
    const v = {items, at: new Date().toISOString()};
    try { localStorage.setItem(ACERVO_CACHE, JSON.stringify(v)); } catch {}
    return {...v, live: true};
  } finally { clearTimeout(t); }
}
/* Ordenação do Acervo: cada opção tem os dois sentidos; clicar de novo na opção marcada inverte. */
const ACERVO_SORTS = [
  {id: 'data', label: 'Data de upload', hints: ['Mais recentes primeiro', 'Mais antigos primeiro'], first: -1, val: x => x.date ? dayStart(x.date) : null},
  {id: 'nome', label: 'Nome', hints: ['A a Z', 'Z a A'], first: 1, val: x => x.title || null},
  {id: 'tipo', label: 'Tipo', hints: ['A a Z', 'Z a A'], first: 1, val: x => typeLabel(x) || null}];
const collator = new Intl.Collator('pt-BR', {numeric: true, sensitivity: 'base'});
/** Lista ordenada (cópia). Sem ordenação escolhida, mantém a ordem da planilha; quem não tem o dado fica sempre no fim; empate mantém a ordem original. */
function sortAcervo(list, {id, flip}) {
  const o = ACERVO_SORTS.find(s => s.id === id); if (!o) return list;
  const dir = o.first * (flip ? -1 : 1);
  return list.map(x => [o.val(x), x]).sort(([a], [b]) => a === null || b === null ? (a === null) - (b === null) : dir * (typeof a === 'number' ? a - b : collator.compare(a, b))).map(([, x]) => x);
}
/** Botão só com o ícone de ordenar, que abre o menu de opções. */
function sortMenu(state, onChange) {
  const btn = h('button', {type: 'button', class: 'icon-btn acv-sort-btn', 'aria-haspopup': 'menu', 'aria-expanded': 'false'}, icon('sort'));
  const menu = h('div', {class: 'acv-sort-menu', role: 'menu', 'aria-label': 'Ordenar por', hidden: true});
  const box = h('div', {class: 'acv-sort'}, btn, menu);
  const paint = () => {
    const cur = ACERVO_SORTS.find(o => o.id === state.id), t = cur ? `Ordenar (${cur.label}: ${cur.hints[+state.flip]})` : 'Ordenar';
    btn.setAttribute('aria-label', t); btn.title = t; btn.classList.toggle('on', !!cur);
    menu.replaceChildren(...ACERVO_SORTS.map(o => { const on = o === cur;
      return h('button', {type: 'button', role: 'menuitemradio', 'aria-checked': String(on), tabindex: '-1', onclick: () => { state.flip = on && !state.flip; state.id = o.id; paint(); toggle(false); btn.focus(); onChange(); }},
        h('span', {class: 'acv-sort-ck', 'aria-hidden': 'true'}, on ? icon('check', 16) : null), h('span', {}, o.label, h('small', {}, o.hints[on ? +state.flip : 0]))); }));
  };
  const outside = e => { if (!box.contains(e.target)) toggle(false); };
  const toggle = open => { menu.hidden = !open; btn.setAttribute('aria-expanded', String(open)); document[open ? 'addEventListener' : 'removeEventListener']('pointerdown', outside);
    if (open) (menu.querySelector('[aria-checked=true]') || menu.firstChild).focus(); };
  btn.onclick = () => toggle(menu.hidden);
  menu.addEventListener('keydown', e => {
    const its = [...menu.children], i = its.indexOf(document.activeElement), n = its.length;
    const to = {ArrowDown: (i + 1) % n, ArrowUp: (i - 1 + n) % n, Home: 0, End: n - 1}[e.key];
    if (to !== undefined) { e.preventDefault(); its[to].focus(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); toggle(false); btn.focus(); }
    else if (e.key === 'Tab') toggle(false);
  });
  paint(); return box;
}
function acervo() {
  const idx = S.acervo;
  const root = h('div', {class: 'page'});
  const status = h('p', {class: 'muted small', role: 'status'}, 'Carregando a planilha…');
  root.append(h('header', {class: 'page-head'}, h('h1', {}, 'Acervo dos alunos'),
    h('p', {class: 'lede'}, 'Resumos, mapas mentais, exercícios resolvidos e links compartilhados pela turma. A lista vem direto da planilha do Acervo: o que for adicionado lá aparece aqui. O crédito indica quem compartilhou, não necessariamente quem é o autor.'),
    h('p', {class: 'acv-actions'},
      h('a', {class: 'btn primary', href: ACERVO_PLANILHA, target: '_blank', rel: 'noopener noreferrer'}, icon('library', 16), 'Abrir a planilha do Acervo (nova aba)'),
      h('a', {class: 'btn primary', href: ACERVO_DRIVE, target: '_blank', rel: 'noopener noreferrer'}, icon('folder', 16), 'Abrir o Drive com os PDFs (nova aba)')),
    status));
  let items = [...(idx?.contributions || []), ...(idx?.links || [])];
  const q = h('input', {type: 'search', class: 'field', placeholder: 'Buscar material, assunto ou colaborador', 'aria-label': 'Buscar no acervo'});
  const cat = h('select', {class: 'field', 'aria-label': 'Tipo de material'});
  const who = h('select', {class: 'field', 'aria-label': 'Quem publicou'});
  const when_ = h('select', {class: 'field', 'aria-label': 'Período de postagem'});
  const list = h('div', {class: 'example-grid'});
  const empty = h('div', {class: 'empty big'}, h('span', {class: 'empty-ic'}, icon('library', 28)), h('h2', {}, 'Nenhum material por aqui ainda'),
    h('p', {}, 'Quando alguém acrescentar um link na planilha, ele aparece nesta página.'));
  const order = {id: '', flip: false};
  root.append(h('div', {class: 'filters'}, q, sortMenu(order, () => draw()), cat, who, when_), list, empty);
  // filtro pelos tipos que existem na lista (na ordem da legenda), com a contagem de cada um
  const fillCats = () => { const cur = cat.value; const n = {}; items.forEach(x => { const t = typeOf(x); n[t] = (n[t] || 0) + 1; });
    cat.replaceChildren(h('option', {value: ''}, 'Todos os tipos'), ...[...Object.keys(TAGS), 'outro'].filter(t => n[t]).map(t => h('option', {value: t}, `${t === 'outro' ? 'Outros' : TAGS[t]} (${n[t]})`))); cat.value = n[cur] ? cur : ''; };
  // filtro por quem publicou (nomes iguais, sem diferença de maiúsculas ou acento, contam como uma pessoa)
  const fillWho = () => { const cur = who.value; const n = new Map(); items.forEach(x => { const nm = (x.shared_by || '').trim(); if (!nm) return; const k = norm(nm); const e = n.get(k) || {name: nm, n: 0}; e.n++; n.set(k, e); });
    who.replaceChildren(h('option', {value: ''}, 'Todas as pessoas'), ...[...n].sort((a, b) => a[1].name.localeCompare(b[1].name, 'pt-BR')).map(([k, e]) => h('option', {value: k}, `${e.name} (${e.n})`))); who.value = n.has(cur) ? cur : ''; };
  // filtro de tempo: últimos 7 / 30 dias e cada mês que tem material
  const fillWhen = () => { const cur = when_.value; const m = new Map(); items.forEach(x => { if (x.date) m.set(monthKey(x.date), (m.get(monthKey(x.date)) || 0) + 1); });
    when_.replaceChildren(h('option', {value: ''}, 'Qualquer data'), h('option', {value: '7'}, 'Últimos 7 dias'), h('option', {value: '30'}, 'Últimos 30 dias'),
      ...[...m].sort((a, b) => b[0].localeCompare(a[0])).map(([k, c]) => { const [y, mo] = k.split('-'); return h('option', {value: 'm' + k}, `${MESES_LONGO[+mo - 1][0].toUpperCase()}${MESES_LONGO[+mo - 1].slice(1)} de ${y} (${c})`); })); when_.value = [...when_.options].some(o => o.value === cur) ? cur : ''; };
  const inPeriod = x => { const v = when_.value; if (!v) return true; if (!x.date) return false;
    if (v[0] === 'm') return monthKey(x.date) === v.slice(1);
    const now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime(); return dayStart(x.date) >= today - (+v - 1) * 864e5 && dayStart(x.date) <= today; };
  const draw = () => {
    list.replaceChildren();
    const shown = items.filter(x => { const t = typeOf(x); return norm([x.title, x.shared_by, x.category, x.description, x.host, typeLabel(x), ...(x.tags || [])].join(' ')).includes(norm(q.value)) && (!cat.value || t === cat.value) && (!who.value || norm(x.shared_by || '') === who.value) && inPeriod(x); });
    sortAcervo(shown, order).forEach(x => { const tl = typeLabel(x);
      const dt = x.date ? h('time', {class: 'acv-date', datetime: `${x.date.y}-${String(x.date.m).padStart(2, '0')}-${String(x.date.d).padStart(2, '0')}`, title: `Postado em ${String(x.date.d).padStart(2, '0')}/${String(x.date.m).padStart(2, '0')}/${x.date.y}`}, `${x.date.d} ${MESES[x.date.m - 1]}`) : null;
      list.append(h('article', {class: 'card acervo-card ' + toneClass(x)}, h('div', {class: 'acv-top'}, h('span', {class: 'acv-tag'}, tl), dt), h('h3', {}, x.title), h('p', {class: 'meta'}, [GUESSED.has(x.category) ? null : x.category, x.host, S.lessons.find(l => l.lesson_id === x.lesson_id)?.title].filter(Boolean).join(' · ')), x.description ? h('p', {}, x.description) : null,
        x.shared_by ? h('small', {class: 'muted'}, 'Compartilhado por ' + x.shared_by) : null, h('div', {class: 'chips'}, (x.tags || []).map(t => badge(t))),
        h('a', {class: 'btn ghost sm', href: x.url || x.path, target: '_blank', rel: 'noopener noreferrer', 'aria-label': `Abrir material: ${x.title} (${tl}, abre em nova aba)`}, 'Abrir material'))); });
    empty.hidden = shown.length > 0 || status.dataset.state === 'loading';
  };
  // a planilha cresce para baixo: a última linha é o material mais novo, que fica no topo
  const apply = (v, note) => { items = [...v.items].reverse().concat(idx?.contributions || [], idx?.links || []); status.dataset.state = 'done'; status.textContent = note; fillCats(); fillWho(); fillWhen(); draw();
    const last = v.items.at(-1); if (last) try { localStorage.setItem(ACERVO_SEEN, last.url || last.path || ''); } catch {} };
  const when = iso => { try { return new Date(iso).toLocaleString('pt-BR', {dateStyle: 'short', timeStyle: 'short'}); } catch { return ''; } };
  q.oninput = cat.onchange = who.onchange = when_.onchange = draw;
  status.dataset.state = 'loading'; empty.hidden = true; fillCats(); fillWho(); fillWhen(); draw();
  const old = cachedSheet(); if (old) apply(old, 'Atualizando… mostrando a última cópia de ' + when(old.at));
  loadSheet().then(v => apply(v, `${v.items.length} material${v.items.length === 1 ? '' : 'is'} · planilha lida agora`))
    .catch(() => { status.dataset.state = 'done'; if (old) apply(old, 'Sem conexão com a planilha. Mostrando a última cópia salva, de ' + when(old.at) + '.'); else { status.textContent = 'Não foi possível ler a planilha agora. Verifique a conexão e tente de novo.'; draw(); } });
  whenMounted(root, () => reveal(root));
  return root;
}

/* ---------- Guia QA (módulos e trilhas) ---------- */
/* ---------- Meu estudo ---------- */
function study() {
  const root = h('div', {class: 'page'});
  root.append(h('header', {class: 'page-head'}, h('h1', {}, 'Meu estudo'),
    h('p', {class: 'lede'}, 'Tudo aqui fica só neste navegador. Exporte um backup para trocar de dispositivo ou antes de limpar os dados do navegador.'),
    h('p', {}, h('a', {class: 'btn ghost sm', href: '#apostila'}, icon('book', 16), 'Montar minha apostila em PDF'))));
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
    h('p', {class: 'muted small'}, 'Notas e preferências são preservadas, exceto em “Apagar todos os dados locais”. Os minigames (recordes, trilhas, ranking local e Supergame) só são redefinidos se você marcar essa opção ao confirmar, ou em “Redefinir minigames”. Exporte um backup antes.'),
    h('div', {class: 'row wrap'},
      h('button', {class: 'btn ghost', disabled: !S.repo, onclick: resetAcademy}, 'Redefinir Academia'),
      h('button', {class: 'btn ghost', disabled: !S.repo, onclick: resetGuide}, 'Redefinir Guia QA'),
      h('button', {class: 'btn ghost', disabled: !S.repo, onclick: resetAll}, 'Redefinir todo o progresso'),
      h('button', {class: 'btn ghost', onclick: resetMinigames}, 'Redefinir só os minigames'),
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
function mgOption() {
  const box = h('input', {type: 'checkbox'});
  return {box, node: h('label', {class: 'ck'}, box, 'Também redefinir o histórico dos minigames (recordes, trilhas, ranking local e Supergame)')};
}
async function doReset(ids, label, withMg = false) {
  const before = S.state, legacy = snapshot(localStorage), mg = mgSnapshot(localStorage, MG_HISTORY);
  await change(s => { const n = reset(s, {ids, confirmed: true, reinforced: ids === null}); return ids === null ? clearLegacyMetrics(n) : n; });
  if (ids === null) clearLearningLegacy(localStorage, null);
  if (withMg) mgClear(localStorage, MG_HISTORY);
  S.undo = {before, after: S.state.revision, legacy, mg: withMg ? mg : null};
  toast(withMg ? label + ' e histórico dos minigames redefinidos' : label + ' redefinido'); render();
}
async function resetMinigames() {
  if (!await confirmDialog({title: 'Redefinir só os minigames?', body: 'Recordes, progresso das trilhas, ranking local e o tabuleiro do Supergame voltam ao início. Progresso das aulas, questões, flashcards, notas e preferências são preservados. As respostas dos minigames que já entraram em “Meus erros” e no Revisar continuam; use “Redefinir Academia” para limpá-las.', confirm: 'Redefinir minigames', danger: true})) return;
  const mg = mgSnapshot(localStorage, MG_HISTORY);
  mgClear(localStorage, MG_HISTORY);
  S.undo = {before: null, after: null, legacy: null, mg};
  toast('Histórico dos minigames redefinido'); render();
}
async function resetAcademy() {
  const ids = new Set((S.state?.records || []).map(r => r.entityId).filter(id => S.lessons.some(l => id.startsWith(l.lesson_id + ':'))));
  for (const l of S.lessons) for (const c of l.concepts) ids.add(K.concept(l, c.id));
  for (const c of S.bank.cards) ids.add(c.module);
  for (const q of S.bank.questions) ids.add(q.module);
  const mg = mgOption();
  if (await confirmDialog({title: 'Redefinir a Academia?', body: 'Seções, conceitos, competências, exercícios, questões e flashcards da Academia voltam ao início. Notas são preservadas.', confirm: 'Redefinir', danger: true, extra: mg.node}))
    doReset([...ids].filter(Boolean), 'Progresso da Academia', mg.box.checked).catch(e => toast(e.message, 'err'));
}
async function resetGuide() {
  if (await confirmDialog({title: 'Redefinir o Guia QA?', body: 'Os módulos do Guia voltam a “não concluído”. A Academia não é afetada.', confirm: 'Redefinir', danger: true}))
    doReset(S.catalog.map(c => c.id), 'Progresso do Guia').catch(e => toast(e.message, 'err'));
}
async function resetAll() {
  const mg = mgOption();
  if (await confirmDialog({title: 'Redefinir todo o progresso?', body: 'Academia, Guia QA, questões, flashcards e registros legados voltam ao início. Notas e preferências são preservadas.', confirm: 'Redefinir tudo', danger: true, require: 'REDEFINIR', extra: mg.node}))
    doReset(null, 'Todo o progresso', mg.box.checked).catch(e => toast(e.message, 'err'));
}
async function undoReset() {
  const u = S.undo; if (!u) return;
  try {
    if (u.before) {
      await change(s => { if (s.revision !== u.after) throw Error('Os dados mudaram desde a redefinição.'); return {...u.before, revision: s.revision + 1}; });
      restoreLegacy(localStorage, u.legacy, true);
    }
    if (u.mg) mgRestore(localStorage, u.mg, MG_HISTORY);
    S.undo = null; toast('Redefinição desfeita'); render();
  } catch (e) { toast(e.message, 'err'); }
}
async function factoryReset() {
  if (!await confirmDialog({title: 'Apagar todos os dados locais?', body: 'Progresso, notas, preferências, registros legados e conteúdo offline serão apagados deste navegador. **Não há como desfazer.**', confirm: 'Apagar tudo', danger: true, require: 'APAGAR'})) return;
  const before = snapshot(localStorage), mgBefore = mgSnapshot(localStorage, MG_ALL);
  try {
    restoreLegacy(localStorage, {}, true); localStorage.removeItem('guia-qa-legacy-edited');
    await change(s => factory(s, true)); S.undo = null;
    mgClear(localStorage, MG_ALL);
    try { await clearOffline(new URL('./', location.href).href); } catch {}
    toast('Dados locais apagados'); render();
  } catch (e) { restoreLegacy(localStorage, before, true); mgRestore(localStorage, mgBefore, MG_ALL); toast(e.message, 'err'); }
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
    ['Como ouvir o texto em voz alta?', 'Ligue o alto-falante na barra do alto (no celular, também em **Mais**). Aparece um botão redondo no canto. **Um toque** lê a página a partir do que está na tela. Para ouvir só um trecho, **arraste o botão** até a primeira palavra, espere meio segundo até ela ficar amarela e continue arrastando para cima ou para baixo até o fim do trecho; solte e toque no botão. Também dá para selecionar o texto do jeito normal e tocar no botão. Durante a leitura, o botão pausa e continua, **1×** muda a velocidade e **×** (ou Esc) para. A marcação some se você tocar em outro lugar, apertar uma tecla ou ficar 10 segundos sem mexer. A voz é a do seu aparelho.'],
    ['Atalhos de teclado', '**Ctrl + K** ou **/** abre a busca. Nos flashcards, **Espaço** vira o cartão e **1 a 4** avaliam.'],
    ['Isto é oficial?', 'Não. É um caderno de estudos independente, feito por um participante da Academia. Não substitui materiais oficiais nem o syllabus ISTQB.']];
  for (const [q, a] of items) root.append(h('div', {class: 'faq', 'data-reveal': ''}, h('h2', {}, q), h('p', {html: md(a)})));
  root.append(h('p', {class: 'muted small'}, `Versão ${S.build?.app_version || ''} · conteúdo ${S.build?.content_version || ''} · `, h('a', {class: 'link', href: '#changelog'}, 'histórico de versões')), h('p', {}, h('a', {class: 'link', href: 'classico.html'}, 'Abrir o Guia QA clássico (v0.5), com simulado, oficina de artefatos e caderno de erros')));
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
  const content = new Set(guideMeta().groups.flatMap(g => g.modules)), toolHref = Object.fromEntries((guideMeta().tools || []).map(t => [t.id, t.href]));
  for (const c of S.catalog) rows.push({o: 'Guia QA', k: content.has(c.id) ? 'Módulo' : 'Ferramenta', t: c.title.replace(/^\d+ · /, ''), d: '', x: c.text, href: content.has(c.id) ? '#guia/' + c.id : (toolHref[c.id] || 'classico.html#' + c.id)});
  for (const t of S.glossary?.terms || []) rows.push({o: 'Guia QA', k: 'Glossário', t: t.term, d: t.pt, x: t.definition + ' ' + t.example, href: '#glossario/' + t.id});
  return rows;
}
let idx;
function openSearch(how) {
  if (document.querySelector('dialog.palette') || !S.catalog.length) return;
  idx ||= searchIndex();
  const input = h('input', {type: 'search', class: 'pal-input', placeholder: 'Buscar em Academia, Acervo e Guia QA', 'aria-label': 'Buscar', autocomplete: 'off', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'pal-list', 'aria-autocomplete': 'list'});
  const list = h('ul', {class: 'pal-list', id: 'pal-list', role: 'listbox', 'aria-label': 'Resultados'});
  // pelo teclado (Ctrl+K ou /) a busca abre na hora: ação frequente não espera animação; pelo toque, mantém a entrada suave
  const d = h('dialog', {class: 'palette' + (how === 'key' ? ' instant' : ''), 'aria-label': 'Busca global'}, h('div', {class: 'pal-top'}, icon('search'), input, h('kbd', {}, 'Esc')), list, h('p', {class: 'pal-foot'}, '↑ ↓ navegar · Enter abrir · resultados indicam a origem'));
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
mountTTS();
mountTextZoom();
mountFocus();
mountDialogs();
$('theme').onclick = () => { const v = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('guia-qa-theme', v); } catch {} applyTheme(v); };
$('search-btn').onclick = () => openSearch('tap');
$('theme').before(aboutButton());
addEventListener('keydown', e => {
  if ((e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName))) { e.preventDefault(); openSearch('key'); }
});
$('skip-content').addEventListener('click', e => { e.preventDefault(); main.focus(); });
let prev = route();
addEventListener('hashchange', () => {
  rememberReading(localStorage, prev, scrollY);
  const r = route(), [base, a, sub] = r.split('/');
  const sameLesson = base === 'academy' && a && prev.split('/')[1] === a;
  const prevBase = prev.split('/')[0];
  const inPage = sameLesson && /^s\d+$/.test(sub || '') && document.getElementById('sec-' + sub);
  prev = r;
  document.querySelectorAll('dialog[open]').forEach(d => { d.close(); d.remove(); });
  if (inPage) { inPage.scrollIntoView({behavior: reduced() ? 'auto' : 'smooth', block: 'start'}); return; }
  render();
  if (base === 'academy' && /^s\d+$/.test(sub || '')) {/* a própria aula rola até a seção */}
  else if (sameLesson) scrollTo({top: Math.min(scrollY, document.querySelector('.tabs-wrap')?.offsetTop - 80 || 0)});
  else if (base === 'academy' && a) scrollTo({top: 0});
  else restoreReading(localStorage, r);
  const sameGuide = ['guia', 'guia-trilhas', 'guia-ferramentas'].includes(base) && ['guia', 'guia-trilhas', 'guia-ferramentas'].includes(prevBase);
  // com a transição animada, a tela nova entra um instante depois: o foco espera a troca
  renderDone.then(() => { const cur = (sameLesson || sameGuide) && document.querySelector('main .tabs a[aria-current="page"]'); (cur || main).focus({preventScroll: true}); });
});
addEventListener('pagehide', () => rememberReading(localStorage, prev, scrollY));
addEventListener('pageshow', async e => { if (e.persisted && S.repo) { await change(s => syncFromLegacy(s)); render(); } });
// Minigames só carregam o código quando alguém abre a central (não pesam na primeira visita)
function lazyMinigames(sub) {
  const box = h('div', {class: 'page', 'aria-busy': 'true'});
  box.append(h('h1', {class: 'sr-only'}, 'Minigames'));
  import('./games/hub.mjs').then(m => whenMounted(box, () => { const v = m.viewMinigames(sub); box.replaceWith(v); document.title = ({karoop: 'KaRoop · ', tepow: 'Tepow Ran · ', forca: 'Forca · ', supergame: 'Supergame · '}[sub] || '') + 'Minigames · Guia Academia QE'; }))
    .catch(e => box.replaceChildren(h('p', {}, 'Não foi possível abrir os minigames: ' + e.message)));
  return box;
}
const rp = $('read-progress');
const onScroll = () => { const m = document.documentElement.scrollHeight - innerHeight; rp.style.transform = `scaleX(${m > 0 ? Math.min(1, scrollY / m) : 0})`; document.body.classList.toggle('scrolled', scrollY > 8); };
addEventListener('scroll', onScroll, {passive: true});
// Celular: a barra do alto some ao rolar para baixo (mais texto na tela) e volta ao primeiro gesto para cima.
{
  const narrow = matchMedia('(max-width:900px)'), root = document.documentElement;
  let lastY = scrollY, acc = 0;
  const show = () => { root.classList.remove('hide-top'); acc = 0; };
  addEventListener('scroll', () => {
    const y = scrollY, dy = y - lastY; lastY = y;
    if (!narrow.matches || y < 120 || root.classList.contains('gm') || root.classList.contains('gap-aviso') || document.querySelector('dialog[open]')) return show();
    if ((dy > 0) !== (acc > 0)) acc = 0;
    acc += dy;
    if (acc > 24) root.classList.add('hide-top'); else if (acc < -12) root.classList.remove('hide-top');
  }, {passive: true});
  addEventListener('hashchange', show);
  document.querySelector('.topbar')?.addEventListener('focusin', show);
}
bus.addEventListener('change', updateDue);

try { await init(); }
catch (e) { main.replaceChildren(h('div', {class: 'page'}, h('h1', {}, 'Não foi possível carregar o conteúdo'), h('p', {}, e.message), h('button', {class: 'btn primary', onclick: () => location.reload()}, 'Tentar novamente'))); document.body.classList.remove('booting'); throw e; }
document.body.classList.remove('booting');
$('side-about').onclick = () => $('about').click();
$('side-update').onclick = () => forceUpdate();
$('side-version').textContent = S.build ? 'v' + S.build.app_version : '';
render();
if (!/^academy\//.test(route())) restoreReading(localStorage, route());
