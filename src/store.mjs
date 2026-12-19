// Estado da aplicação e persistência local (IndexedDB via storage.mjs + chaves legadas em localStorage).
import {openStudy} from './storage.mjs';
import {put} from './study.mjs';
import {reconcileLegacy} from './legacy-metrics.mjs';
import {syncLegacyProgress, writeLegacyProgress} from './release-fixes.mjs';

export const S = {repo: null, state: null, catalog: [], lessons: [], acervo: null, bank: {questions: [], cards: []}, legacyBank: null, undo: null, release: null, build: null, guia: null, glossary: null, changelog: null, error: ''};
export const bus = new EventTarget();
const loadJSON = p => fetch(p).then(r => (r.ok ? r.json() : null)).catch(() => null);

function legacyDone() {
  try { const raw = localStorage.getItem('qe-done'); if (raw === null) return {}; const old = JSON.parse(raw); return Object.fromEntries(S.catalog.map(c => [c.id, old?.[c.id] === true])); } catch { return {}; }
}
export const reconcile = s => (S.legacyBank ? reconcileLegacy(s, localStorage, S.legacyBank) : s);
export function syncFromLegacy(s) { return reconcile(syncLegacyProgress(s, legacyDone(), S.catalog, Date.now(), Number(localStorage.getItem('guia-qa-legacy-edited') || 0))); }
export { legacyDone };

export async function init() {
  // as aulas dependem só do índice: começam a baixar assim que ele chega, sem esperar o banco de questões e os demais arquivos
  const acervoP = loadJSON('data/content-index.json');
  const lessonsP = acervoP.then(acervo => Promise.all((acervo?.lessons || []).map(async e => {
    if (!/^data\/aula-[0-9]+\.json$/.test(e.path)) return null;
    const l = await loadJSON(e.path); return l?.lesson_id === e.id ? l : null;
  })));
  const [catalog, acervo, legacyBank, bank, release, build, guia, glossary, changelog, lessons] = await Promise.all([
    loadJSON('data/catalog.json'), acervoP, loadJSON('data/legacy-bank.json'), loadJSON('data/review.json'), loadJSON('data/release.json'),
    loadJSON('data/build-info.json'), loadJSON('data/guia/index.json'), loadJSON('data/glossary.json'), loadJSON('data/changelog.json'), lessonsP]);
  if (!catalog) throw Error('Catálogo indisponível. Verifique a conexão ou reinstale o conteúdo offline.');
  Object.assign(S, {catalog, acervo, legacyBank, bank: bank || {questions: [], cards: []}, release, build, guia, glossary, changelog});
  S.lessons = lessons.filter(Boolean).sort((a, b) => a.date.localeCompare(b.date));
  try {
    S.repo = await openStudy();
    S.state = await S.repo.change(s => syncFromLegacy(s));
    writeLegacyProgress(localStorage, S.state, S.catalog);
  } catch (e) { S.repo = null; S.state = null; S.error = 'Armazenamento indisponível: ' + e.message; }
}

export async function change(fn) {
  if (!S.repo) throw Error(S.error || 'Armazenamento indisponível neste navegador.');
  S.state = await S.repo.change(fn);
  writeLegacyProgress(localStorage, S.state, S.catalog);
  bus.dispatchEvent(new Event('change'));
  return S.state;
}
export const rec = (kind, id, value, entityId = id) => ({kind, id, entityId, value, updatedAt: Date.now()});
export const save = r => change(s => put(s, r));
export const records = (kind) => (S.state?.records || []).filter(r => r.kind === kind);
export const get = (kind, id) => S.state?.records.find(r => r.kind === kind && r.id === id);
export const isDone = id => !!get('progress', id)?.value.completed;
export const setDone = (id, v) => save(rec('progress', id, {completed: !!v}));
export const pref = (id, fallback) => get('preferences', id)?.value ?? fallback;
export const setPref = (id, v) => save(rec('preferences', id, v));

/* Chaves de progresso da Academia (compatíveis com a versão anterior: lesson:concept) */
export const K = {
  concept: (l, c) => `${l.lesson_id}:${c}`,
  section: (l, s) => `${l.lesson_id}:sec:${s}`,
  comp: (l, c) => `${l.lesson_id}:comp:${c}`,
  view: (l, s) => `${l.lesson_id}:view:${s}`,
  prep: (l, s) => `${l.lesson_id}:prep:${s}`,
};

export function lessonStats(l) {
  const secs = l.sections || [];
  const studied = secs.filter(s => isDone(K.section(l, s.id))).length;
  const viewed = secs.filter(s => get('history', K.view(l, s.id))).length;
  const concepts = l.concepts.filter(c => isDone(K.concept(l, c.id))).length;
  const comps = (l.competencies || []).filter(c => isDone(K.comp(l, c.id))).length;
  const qids = new Set(S.bank.questions.filter(q => q.lesson === l.lesson_id).map(q => q.id));
  const att = records('attempts').filter(r => qids.has(r.value.question));
  const lastByQ = new Map(); for (const a of att.sort((a, b) => a.updatedAt - b.updatedAt)) lastByQ.set(a.value.question, a.value.correct);
  const ex = records('attempts').filter(r => r.entityId === l.lesson_id + ':ex');
  const exDone = new Set(ex.filter(r => r.value.correct).map(r => r.value.question)).size;
  return {sections: secs.length, studied, viewed, concepts, conceptTotal: l.concepts.length, comps, compTotal: (l.competencies || []).length,
    answered: lastByQ.size, correct: [...lastByQ.values()].filter(Boolean).length, questionTotal: qids.size, exDone, exTotal: (l.exercises || []).length};
}

export function nextSection(l) { return (l.sections || []).find(s => !isDone(K.section(l, s.id))) || null; }

export function weakConcepts(l, limit = 4) {
  const by = new Map();
  for (const q of S.bank.questions.filter(q => q.lesson === l.lesson_id)) {
    const a = records('attempts').filter(r => r.value.question === q.id).sort((x, y) => y.updatedAt - x.updatedAt)[0];
    if (a && !a.value.correct) by.set(q.concept_id, (by.get(q.concept_id) || 0) + 1);
  }
  for (const r of records('reviews')) if (r.value.grade === 'again' || r.value.grade === 'hard') {
    const card = S.bank.cards.find(c => c.id === r.id); if (card?.lesson === l.lesson_id) by.set(card.concept_id, (by.get(card.concept_id) || 0) + 1);
  }
  return [...by.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([id]) => l.concepts.find(c => c.id === id)).filter(Boolean);
}
