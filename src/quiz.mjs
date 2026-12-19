// Academia QE: aba "Quiz" (só nas aulas com o campo `quiz`). Cartões no estilo do Kahoot: pergunta, alternativas clicáveis,
// acerto ou erro na hora e próxima pergunta. Sem ranking nem tempo. O que não apareceu em aula leva um * vermelho.
import {h} from './ui.mjs';

export const hasQuiz = l => !!(l.quiz && Array.isArray(l.quiz.items) && l.quiz.items.length);

const SHAPES = ['▲', '◆', '●', '■'];
const SRC = {tela: 'Visto na tela do Kahoot', fala: 'Dito em aula', gabarito: 'Gabarito do caderno da aula'};
const STATE = new Map();

const star = txt => h('span', {class: 'q-star', title: txt || 'Completado por mim: não apareceu em aula'}, h('span', {'aria-hidden': 'true'}, '*'), h('span', {class: 'sr-only'}, ' (completado por mim, não apareceu em aula)'));

export function quizTab(p, l) {
  const qz = l.quiz, items = qz.items, n = items.length;
  const st = STATE.get(l.lesson_id) || {i: 0, ok: 0, answered: null, missed: []};
  STATE.set(l.lesson_id, st);
  const wrap = h('div', {class: 'quiz'});
  p.append(wrap);

  const draw = () => {
    wrap.replaceChildren();
    if (st.i >= n) return done();
    const it = items[st.i];
    wrap.append(
      h('p', {class: 'lede'}, qz.intro),
      h('p', {class: 'muted small q-legend'}, h('span', {class: 'q-star', 'aria-hidden': 'true'}, '*'), ' em vermelho marca o que eu completei e não apareceu em aula. Sem asterisco, o conteúdo veio da aula.'),
      h('div', {class: 'q-top'},
        h('strong', {}, `Pergunta ${st.i + 1} de ${n}`),
        h('span', {class: 'muted small'}, `${st.ok} certa${st.ok === 1 ? '' : 's'}`),
        h('div', {class: 'q-bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(n), 'aria-valuenow': String(st.i), 'aria-label': 'Progresso do quiz'}, h('i', {style: `width:${Math.round(st.i / n * 100)}%`}))));
    const card = h('section', {class: 'q-card', 'aria-label': `Pergunta ${st.i + 1}`});
    card.append(h('h3', {class: 'q-text'}, it.q, it.inv ? star('Enunciado reconstruído por mim') : null));
    const grid = h('div', {class: 'q-opts n' + it.opts.length, role: 'group', 'aria-label': 'Alternativas'});
    const fb = h('div', {class: 'q-fb', 'aria-live': 'polite'});
    const btns = it.opts.map((o, k) => {
      const b = h('button', {type: 'button', class: 'q-opt c' + k, 'data-k': String(k)},
        h('span', {class: 'q-shape', 'aria-hidden': 'true'}, SHAPES[k]),
        h('span', {class: 'q-t'}, o.t, o.inv ? star() : null),
        h('span', {class: 'q-mark', 'aria-hidden': 'true'}));
      b.onclick = () => pick(k);
      return b;
    });
    grid.append(...btns);
    card.append(grid, fb, h('p', {class: 'muted small q-src'}, SRC[it.src] || ''));
    wrap.append(card);

    const pick = k => {
      if (st.answered != null) return;
      st.answered = k;
      const right = it.opts.findIndex(o => o.ok), good = k === right;
      if (good) st.ok++; else st.missed.push(st.i);
      btns.forEach((b, j) => {
        b.disabled = true;
        b.classList.add(j === right ? 'is-ok' : j === k ? 'is-no' : 'is-dim');
        b.querySelector('.q-mark').textContent = j === right ? '✓' : j === k ? '✕' : '';
      });
      const next = h('button', {type: 'button', class: 'btn primary'}, st.i + 1 >= n ? 'Ver resultado' : 'Próxima pergunta');
      next.onclick = () => { st.i++; st.answered = null; draw(); (wrap.querySelector('.q-text') || wrap.querySelector('h3'))?.setAttribute('tabindex', '-1'); wrap.querySelector('.q-text, .q-end h3')?.focus({preventScroll: true}); };
      fb.replaceChildren(
        h('p', {class: 'q-verdict ' + (good ? 'ok' : 'no')}, h('strong', {}, good ? 'Acertou!' : 'Não foi dessa vez.'), good ? '' : ` Resposta certa: ${it.opts[right].t}.`),
        h('p', {}, it.why), next);
      next.focus({preventScroll: false});
    };
    card.addEventListener('keydown', e => {
      const k = '1234'.indexOf(e.key);
      if (k >= 0 && k < btns.length && st.answered == null && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); pick(k); }
    });
    card.title = '';
    if (btns.length) card.append(h('p', {class: 'muted small q-hint'}, `Dica: as teclas 1 a ${btns.length} escolhem a alternativa.`));
  };

  const done = () => {
    const pct = Math.round(st.ok / n * 100);
    const redo = h('button', {type: 'button', class: 'btn primary'}, 'Refazer o quiz');
    redo.onclick = () => { st.i = 0; st.ok = 0; st.answered = null; st.missed = []; draw(); };
    wrap.append(h('section', {class: 'q-end card'},
      h('h3', {tabindex: '-1'}, `Você acertou ${st.ok} de ${n} (${pct}%)`),
      st.missed.length ? h('div', {}, h('p', {}, 'Para rever:'), h('ul', {}, ...st.missed.map(i => h('li', {}, items[i].q)))) : h('p', {}, 'Gabaritou. Nenhuma pergunta errada.'),
      h('p', {class: 'muted small'}, 'Sem ranking e sem tempo: o placar fica só com você e não é salvo.'), redo));
  };
  draw();
}
