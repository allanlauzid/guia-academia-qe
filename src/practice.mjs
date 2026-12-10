// Prática ativa: flashcards com revisão espaçada, quizzes com feedback e exercícios com autoavaliação.
import {h, md, icon, badge, toast, reduced} from './ui.mjs';
import {S, save, rec, records, get, K} from './store.mjs';
import {reviewRecord, dueCards, attempt} from './adaptive.mjs';

const MODES = [['cards', 'Flashcards'], ['quiz', 'Quiz'], ['ex', 'Exercícios']];
const INTERVAL = {again: 'agora', hard: '1 dia', good: '2 dias', easy: '3 dias'};

export function mountPractice(root, {lesson = null, mode = 'cards'} = {}) {
  const cards = S.bank.cards.filter(c => !lesson || c.lesson === lesson.lesson_id);
  const questions = S.bank.questions.filter(q => !lesson || q.lesson === lesson.lesson_id);
  const exercises = lesson ? lesson.exercises || [] : S.lessons.flatMap(l => (l.exercises || []).map(e => ({...e, _l: l})));
  const head = h('div', {class: 'practice-head'});
  const seg = h('div', {class: 'segmented', role: 'tablist', 'aria-label': 'Modo de prática'});
  const stage = h('div', {class: 'stage'});
  root.append(head, seg, stage);
  const summary = () => {
    const due = S.state ? dueCards(cards, S.state).length : 0;
    const qids = new Set(questions.map(q => q.id));
    const last = new Map(); for (const a of records('attempts').filter(r => qids.has(r.value.question)).sort((a, b) => a.updatedAt - b.updatedAt)) last.set(a.value.question, a.value.correct);
    head.replaceChildren(
      chip('review', due, due === 1 ? 'cartão para revisar' : 'cartões para revisar'),
      chip('bolt', `${[...last.values()].filter(Boolean).length} de ${questions.length}`, 'questões certas'),
      chip('check', `${exercises.filter(e => exDone(e)).length} de ${exercises.length}`, 'exercícios resolvidos'));
  };
  const chip = (i, v, t) => h('span', {class: 'pstat'}, icon(i, 16), h('strong', {}, String(v)), ' ', t);
  const go = m => {
    mode = m; seg.querySelectorAll('button').forEach(b => { b.setAttribute('aria-selected', String(b.dataset.m === m)); b.classList.toggle('on', b.dataset.m === m); });
    stage.replaceChildren(); stage.classList.remove('enter'); void stage.offsetWidth; stage.classList.add('enter');
    ({cards: flash, quiz, ex: exercisesView})[m](stage, {cards, questions, exercises, lesson, refresh: summary});
    summary();
  };
  for (const [m, label] of MODES) seg.append(h('button', {role: 'tab', 'data-m': m, onclick: () => go(m)}, label));
  if (!S.repo) root.prepend(h('p', {class: 'notice'}, 'O armazenamento local está indisponível. Você pode praticar, mas o progresso não será salvo.'));
  go(mode);
}

/* ---------- Flashcards ---------- */
function flash(stage, {cards, refresh}) {
  if (!cards.length) { stage.append(empty('Nenhum flashcard disponível.')); return; }
  let queue = S.state ? dueCards(cards, S.state) : [...cards];
  let all = false, i = 0, done = 0;
  const box = h('div', {class: 'flash-wrap'});
  stage.append(box);
  const draw = () => {
    box.replaceChildren();
    const c = queue[i];
    if (!c) {
      box.append(h('div', {class: 'empty celebrate'}, icon('sparkle', 28), h('h3', {}, done ? `Sessão concluída: ${done} cartões revisados` : 'Nada para revisar agora'),
        h('p', {class: 'muted'}, 'Os cartões voltam conforme o intervalo que você escolher. Revisar em dias diferentes fixa mais do que repetir no mesmo dia.'),
        h('button', {class: 'btn ghost', onclick: () => { all = true; queue = shuffle([...cards]); i = 0; draw(); }}, 'Estudar todos mesmo assim')));
      return;
    }
    const prog = h('div', {class: 'flash-prog'}, h('span', {}, `${i + 1} de ${queue.length}${all ? ' · modo livre' : ' · pendentes'}`), h('div', {class: 'bar thin'}, h('span', {style: {transform: `scaleX(${i / queue.length})`}})));
    const card = h('button', {class: 'flashcard', 'aria-label': 'Virar cartão', 'aria-pressed': 'false'},
      h('div', {class: 'face front'}, h('p', {class: 'q'}, c.front), h('span', {class: 'hint'}, 'Toque ou pressione Espaço para ver a resposta')),
      h('div', {class: 'face back'}, h('p', {}, c.back), c.example ? h('p', {class: 'ex'}, h('strong', {}, 'Exemplo: '), c.example) : null, h('span', {class: 'hint'}, c.term || '')));
    const grades = h('div', {class: 'grades', hidden: true});
    const flip = () => { card.classList.toggle('flipped'); const f = card.classList.contains('flipped'); card.setAttribute('aria-pressed', String(f)); grades.hidden = !f; if (f) grades.querySelector('button')?.focus({preventScroll: true}); };
    card.onclick = flip;
    [['again', 'Errei', '1'], ['hard', 'Difícil', '2'], ['good', 'Bom', '3'], ['easy', 'Fácil', '4']].forEach(([g, label, k]) => grades.append(h('button', {class: 'grade g-' + g, onclick: () => grade(g)}, h('strong', {}, label), h('small', {}, INTERVAL[g]), h('kbd', {}, k))));
    async function grade(g) {
      grades.querySelectorAll('button').forEach(b => b.disabled = true);
      if (S.repo) { try { await save(reviewRecord(c, g, get('reviews', c.id))); } catch (e) { toast(e.message, 'err'); } }
      done++; card.classList.add('leave'); setTimeout(() => { if (g === 'again' && !all) queue.push(c); i++; draw(); refresh(); }, reduced() ? 0 : 220);
    }
    box.append(prog, card, grades);
    box.onkeydown = e => { if (e.target.tagName === 'TEXTAREA') return; if (e.key === ' ' && e.target === card) return; if (!grades.hidden && '1234'.includes(e.key)) grade(['again', 'hard', 'good', 'easy'][+e.key - 1]); };
    card.focus({preventScroll: true});
  };
  draw();
}

/* ---------- Quiz ---------- */
function quiz(stage, {questions, lesson, refresh}) {
  const wrong = () => { const last = new Map(); for (const a of records('attempts').sort((a, b) => a.updatedAt - b.updatedAt)) last.set(a.value.question, a.value.correct); return questions.filter(q => last.get(q.id) === false); };
  const sets = [
    ['aula', 'Revisão da aula', 'As perguntas do quiz feito em aula, com justificativa', questions.filter(q => q.kind === 'aula')],
    ['sit', 'Situações práticas', 'Cenários do dia a dia do QA', questions.filter(q => q.kind === 'situacional')],
    ['conc', 'Conceitos', 'Definições e distinções importantes', questions.filter(q => q.kind === 'conceitual' || !q.kind)],
    ['vf', 'Verdadeiro ou falso', 'Afirmações rápidas sobre as aulas; 15 por rodada', questions.filter(q => q.kind === 'vf')],
    ['mix', 'Misturado', '10 questões sorteadas de todos os temas', null],
    ['err', 'Meus erros', 'Só o que você errou da última vez', null]];
  const pick = h('div', {class: 'quiz-sets'});
  for (const [id, title, desc, list] of sets) {
    const items = id === 'mix' ? shuffle([...questions]).slice(0, 10) : id === 'err' ? wrong() : id === 'vf' ? shuffle([...list]).slice(0, 15) : list;
    pick.append(h('button', {class: 'set-card', 'data-reveal': '', disabled: !items.length, onclick: () => run(id === 'mix' ? items : shuffleOptions(items), title)},
      h('strong', {}, title), h('span', {}, desc), h('small', {}, items.length ? `${items.length} questões` : id === 'err' ? 'Nenhum erro registrado' : 'Indisponível')));
  }
  stage.append(pick);
  pick.querySelectorAll('[data-reveal]').forEach((e, i) => { e.style.setProperty('--d', i * 30 + 'ms'); e.classList.add('stagger'); });

  function run(list, title) {
    let i = 0, score = 0; const missed = [], marks = [];
    const area = h('div', {class: 'quiz-run'});
    stage.replaceChildren(area);
    const draw = () => {
      area.replaceChildren();
      const q = list[i];
      if (!q) return finish();
      const opts = h('div', {class: 'options', role: 'group', 'aria-label': 'Alternativas'});
      const fb = h('div', {class: 'feedback', 'aria-live': 'polite'});
      area.append(h('div', {class: 'quiz-top'}, h('button', {class: 'btn ghost sm', onclick: () => { stage.replaceChildren(); quiz(stage, {questions, lesson, refresh}); }}, icon('back', 14), title), h('span', {class: 'muted small'}, `${i + 1} de ${list.length}`)),
        h('div', {class: 'bar thin'}, h('span', {style: {transform: `scaleX(${i / list.length})`}})),
        h('h3', {class: 'quiz-q'}, q.question), opts, fb);
      const tf = q.options.length === 2;
      q.options.forEach((o, j) => opts.append(h('button', {class: 'opt' + (tf ? ' opt-tf' : ''), onclick: () => answer(j)}, h('span', {class: 'opt-k', 'aria-hidden': tf ? 'true' : null}, tf ? (j ? '✗' : '✓') : 'ABCDE'[j]), h('span', {}, o))));
      async function answer(j) {
        const btns = [...opts.children]; btns.forEach(b => b.disabled = true);
        const ok = j === q.correct_index;
        btns[q.correct_index].classList.add('right'); if (!ok) btns[j].classList.add('wrong');
        if (ok) score++; else missed.push(q);
        marks.push(ok);
        if (S.repo) { try { await save(attempt(q, j)); } catch (e) { toast(e.message, 'err'); } }
        const c = lessonOf(q)?.concepts.find(c => c.id === q.concept_id);
        fb.append(h('div', {class: 'fb ' + (ok ? 'ok' : 'no')}, h('strong', {}, ok ? 'Correto.' : 'Ainda não.'), h('p', {}, q.explanation),
          h('div', {class: 'row'}, c ? h('a', {class: 'link sm', href: `#academy/${lessonOf(q).lesson_id}/${c.id}`}, `Rever: ${c.pt}`) : null, h('span', {class: 'spacer'}),
            h('button', {class: 'btn primary', onclick: () => { i++; draw(); }}, i + 1 < list.length ? 'Próxima' : 'Ver resultado', icon('chevron', 16)))));
        fb.querySelector('.btn.primary').focus({preventScroll: true});
        refresh();
      }
      opts.querySelector('button')?.focus({preventScroll: true});
    };
    const finish = () => {
      const concepts = [...new Set(missed.map(q => q.concept_id))].map(id => ({id, c: lessonOf(missed.find(q => q.concept_id === id))?.concepts.find(c => c.id === id), l: lessonOf(missed.find(q => q.concept_id === id))})).filter(x => x.c);
      area.append(h('div', {class: 'result'},
        h('div', {class: 'score', role: 'img', 'aria-label': `${score} de ${list.length} certas`}, h('strong', {}, String(score)), h('span', {}, `/${list.length}`),
          h('ol', {class: 'score-dots', 'aria-hidden': 'true'}, marks.map((m, k) => h('li', {class: m ? 'ok' : 'no', style: {'--i': k}})))),
        h('div', {}, h('h3', {}, score === list.length ? 'Gabaritou.' : score >= list.length * .7 ? 'Bom resultado.' : 'Vale revisar antes de seguir.'),
          h('p', {class: 'muted'}, score === list.length ? 'Volte em alguns dias com o modo misturado para confirmar que ficou.' : 'Revise os conceitos abaixo e refaça só os erros.'),
          concepts.length ? h('div', {class: 'chips'}, concepts.map(x => h('a', {class: 'chip', href: `#academy/${x.l.lesson_id}/${x.c.id}`}, x.c.pt))) : null,
          h('div', {class: 'row'}, h('button', {class: 'btn primary', onclick: () => { stage.replaceChildren(); quiz(stage, {questions, lesson, refresh}); }}, 'Escolher outro quiz'),
            missed.length ? h('button', {class: 'btn ghost', onclick: () => run(shuffleOptions(missed), 'Meus erros')}, 'Refazer os erros') : null))));
    };
    draw();
  }
}
const lessonOf = q => S.lessons.find(l => l.lesson_id === q.lesson) || S.lessons[0];

/* ---------- Exercícios ---------- */
function exDone(e) { const l = e._l || S.lessons[0]; return records('attempts').some(r => r.entityId === (l?.lesson_id + ':ex') && r.value.question === e.id && r.value.correct); }

function exercisesView(stage, {exercises, lesson, refresh}) {
  if (!exercises.length) { stage.append(empty('Nenhum exercício disponível.')); return; }
  stage.append(h('p', {class: 'muted'}, 'Resolva antes de abrir a resposta-modelo. Depois, avalie com honestidade: é isso que alimenta suas revisões.'));
  const levels = {1: 'Fixação', 2: 'Aplicação', 3: 'Análise'};
  for (const e of exercises) {
    const l = e._l || lesson;
    const draftKey = `${l.lesson_id}:ex:${e.id}`;
    const ta = h('textarea', {class: 'field', rows: 4, placeholder: 'Escreva sua resposta aqui (fica salva neste dispositivo)', 'aria-label': 'Sua resposta'}, get('notes', draftKey)?.value || '');
    let t; ta.oninput = () => { clearTimeout(t); t = setTimeout(() => S.repo && save(rec('notes', draftKey, ta.value)).catch(() => {}), 600); };
    const ans = h('div', {class: 'answer', hidden: true}, h('div', {class: 'blk-head'}, h('h4', {}, 'Resposta-modelo'), badge('Complemento')), h('p', {html: md(e.answer)}),
      h('div', {class: 'row'}, h('span', {class: 'muted small'}, 'Como foi?'),
        h('button', {class: 'btn sm ok', onclick: () => self(true)}, 'Acertei'), h('button', {class: 'btn sm ghost', onclick: () => self(false)}, 'Preciso revisar')));
    const show = h('button', {class: 'btn ghost sm', onclick: () => { ans.hidden = !ans.hidden; show.textContent = ans.hidden ? 'Ver resposta-modelo' : 'Ocultar resposta'; if (!ans.hidden && !reduced()) ans.animate([{opacity: 0, transform: 'translateY(-6px)'}, {opacity: 1, transform: 'none'}], {duration: 220, easing: 'ease-out'}); }}, 'Ver resposta-modelo');
    const card = h('article', {class: 'card exercise' + (exDone(e) ? ' done' : ''), 'data-reveal': ''},
      h('div', {class: 'blk-head'}, h('span', {class: 'lvl lvl-' + e.level}, levels[e.level]), h('h3', {}, e.title), exDone(e) ? h('span', {class: 'tick'}, icon('check', 14)) : null),
      h('p', {class: 'prompt', html: md(e.prompt)}), ta, h('div', {class: 'row'}, show), ans);
    async function self(ok) {
      if (!S.repo) return toast('Armazenamento indisponível', 'err');
      try { await save({kind: 'attempts', id: crypto.randomUUID(), entityId: l.lesson_id + ':ex', updatedAt: Date.now(), value: {question: e.id, correct: ok}}); card.classList.toggle('done', ok); if (ok) card.classList.add('pop'); toast(ok ? 'Exercício registrado como resolvido' : 'Anotado para revisão'); refresh(); }
      catch (err) { toast(err.message, 'err'); }
    }
    stage.append(card);
  }
  stage.querySelectorAll('[data-reveal]').forEach((e, i) => { e.style.setProperty('--d', Math.min(i, 8) * 30 + 'ms'); e.classList.add('stagger'); });
}

const empty = t => h('div', {class: 'empty'}, h('p', {}, t));
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function shuffleOptions(list) { return [...list]; }
export {shuffle};
