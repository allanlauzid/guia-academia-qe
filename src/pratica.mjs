// Academia QE: aba "Prática" (só nas aulas com o campo `pratica`). É um Wizard em tela cheia, passo a passo:
// instruções à esquerda, terminal preto com botão de copiar à direita. A página não rola; só o terminal rola.
// Vai até onde foi visto em aula. Passos com `extra` vêm depois de um aviso e com outra cor de fundo.
// O progresso fica só neste navegador (localStorage), por aula.
import {h, icon, confirmDialog} from './ui.mjs';

export const hasPratica = l => !!(l.pratica && Array.isArray(l.pratica.steps) && l.pratica.steps.length);

const KEY = id => 'guia-qa-pratica-' + id;
const load = id => {
  try { const s = JSON.parse(localStorage.getItem(KEY(id)) || '{}'); return {done: Array.isArray(s.done) ? s.done : [], cur: Number.isInteger(s.cur) ? s.cur : 0}; }
  catch { return {done: [], cur: 0}; }
};
const store = (id, st) => { try { localStorage.setItem(KEY(id), JSON.stringify(st)); } catch { /* sem armazenamento: o Wizard continua funcionando */ } };

const COPY_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>';

async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch { /* cai no plano B */ }
  const a = h('textarea', {style: {position: 'fixed', opacity: '0', top: '0', left: '0'}, 'aria-hidden': 'true', tabindex: '-1'});
  a.value = t; document.body.append(a); a.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch { ok = false; }
  a.remove(); return ok;
}

/** Abre o Wizard em tela cheia (um <dialog>), no passo `start`. */
function openWizard(l, start, opener, onClose) {
  const pr = l.pratica, steps = pr.steps, n = steps.filter(s => !s.extra).length;
  const st = load(l.lesson_id);
  let cur = Math.min(Math.max(start, 0), steps.length - 1), tabIdx = 0, timer = 0;

  const dlg = h('dialog', {class: 'pw-dialog', 'aria-label': pr.title});
  const themeBtn = h('button', {type: 'button', class: 'pw-theme'});
  const closeBtn = h('button', {type: 'button', class: 'btn ghost pw-close'}, 'Fechar');
  const cnt = h('span', {class: 'pw-cnt'});
  const chips = h('div', {class: 'pw-chips', role: 'group', 'aria-label': 'Passos'});
  const barI = h('i');
  const banner = h('div', {class: 'pw-banner', hidden: true}, 'A partir daqui NÃO foi visto em aula. É só o fechamento de um raciocínio.');
  const left = h('section', {class: 'pw-left', 'aria-live': 'polite'});
  const tlabel = h('div', {class: 'pw-tlabel'});
  const copyTxt = h('span', {}, 'Copiar');
  const copyBtn = h('button', {type: 'button', class: 'pw-copy', 'aria-label': 'Copiar o texto do terminal'}, h('span', {html: COPY_SVG}), copyTxt);
  const ptabs = h('div', {class: 'pw-ptabs', role: 'tablist', 'aria-label': 'Arquivos deste passo', hidden: true});
  const tbody = h('pre', {class: 'pw-tbody', tabindex: '0'});
  const prev = h('button', {type: 'button', class: 'btn ghost pw-nav'}, '← Anterior');
  const next = h('button', {type: 'button', class: 'btn primary pw-nav'}, 'Próximo →');
  const doneBox = h('input', {type: 'checkbox', id: 'pw-done'});

  const stepChips = steps.map((s, i) => {
    const num = steps.slice(0, i + 1).filter(x => !x.extra).length;
    const b = h('button', {type: 'button', class: 'pw-chip' + (s.extra ? ' x' : ''), title: s.t, 'aria-label': (s.extra ? 'Extra: ' : 'Passo ') + (s.extra ? i + 1 - n : num) + ': ' + s.t}, s.extra ? 'E' + (i + 1 - n) : String(num));
    b.onclick = () => go(i);
    chips.append(b); return b;
  });

  dlg.append(
    h('header', {class: 'pw-top'},
      h('div', {class: 'pw-row'}, h('h1', {}, pr.title), cnt, themeBtn, closeBtn),
      chips, h('div', {class: 'pw-bar'}, barI)),
    banner,
    h('main', {class: 'pw-main'}, left,
      h('section', {class: 'pw-term', 'aria-label': 'Terminal'},
        h('div', {class: 'pw-thead'}, h('div', {class: 'pw-dots', 'aria-hidden': 'true'}, h('i'), h('i'), h('i')), tlabel, copyBtn),
        ptabs, tbody)),
    h('footer', {class: 'pw-foot'}, prev, h('label', {class: 'pw-check', for: 'pw-done'}, doneBox, ' Concluí este passo'), next));

  const paintTheme = () => {
    const dark = document.documentElement.dataset.theme === 'dark';
    themeBtn.replaceChildren(icon(dark ? 'sun' : 'moon', 18));
    themeBtn.setAttribute('aria-label', dark ? 'Usar tema claro' : 'Usar tema escuro');
    themeBtn.title = themeBtn.getAttribute('aria-label');
  };
  // o botão de tema é o mesmo do site: clicar aqui aciona o dele (troca o tema e guarda a escolha)
  themeBtn.onclick = () => document.getElementById('theme')?.click();
  const mo = new MutationObserver(paintTheme);
  mo.observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
  paintTheme();

  const resetCopy = () => { clearTimeout(timer); copyBtn.classList.remove('ok'); copyTxt.textContent = 'Copiar'; };
  copyBtn.onclick = async () => {
    const pn = steps[cur].panels[tabIdx];
    const ok = await copyText(pn.text);
    copyBtn.classList.toggle('ok', ok); copyTxt.textContent = ok ? 'Copiado' : 'Selecione e copie';
    clearTimeout(timer); timer = setTimeout(resetCopy, 1800);
  };

  const paintTerm = () => {
    const s = steps[cur], pn = s.panels[tabIdx];
    tlabel.textContent = pn.label;
    tbody.textContent = pn.text; tbody.scrollTop = 0;
    tbody.classList.toggle('is-view', pn.k === 'view');
    copyBtn.hidden = pn.k === 'view';
    ptabs.hidden = s.panels.length < 2;
    ptabs.replaceChildren(...s.panels.map((p, i) => {
      const b = h('button', {type: 'button', role: 'tab', class: 'pw-ptab' + (i === tabIdx ? ' on' : ''), 'aria-selected': String(i === tabIdx)}, p.label);
      b.onclick = () => { tabIdx = i; paintTerm(); };
      return b;
    }));
    resetCopy();
  };

  const render = () => {
    const s = steps[cur], num = steps.slice(0, cur + 1).filter(x => !x.extra).length;
    dlg.classList.toggle('is-extra', !!s.extra);
    banner.hidden = !s.extra;
    left.replaceChildren(
      h('div', {class: 'pw-head'},
        h('div', {class: 'pw-ic', 'aria-hidden': 'true'}, s.ic || '•'),
        h('div', {}, h('div', {class: 'pw-kick'}, s.extra ? 'Fechamento (não visto em aula)' : `Passo ${num} de ${n}`), h('h2', {}, s.t))),
      h('ol', {class: 'pw-steps'}, s.do.map(d => h('li', {}, d))),
      h('div', {class: 'pw-res'}, h('b', {}, '✓ Resultado: '), s.res),
      s.tip ? h('div', {class: 'pw-tip'}, '💡 ' + s.tip) : null);
    left.scrollTop = 0;
    paintTerm();
    doneBox.checked = st.done.includes(s.id);
    prev.disabled = cur === 0;
    next.textContent = cur === steps.length - 1 ? 'Concluir' : 'Próximo →';
    stepChips.forEach((c, i) => { c.classList.toggle('done', st.done.includes(steps[i].id)); c.classList.toggle('cur', i === cur); if (i === cur) c.setAttribute('aria-current', 'step'); else c.removeAttribute('aria-current'); });
    const d = steps.filter(x => !x.extra && st.done.includes(x.id)).length;
    cnt.textContent = `${d} de ${n} passos`;
    barI.style.width = Math.round(d / n * 100) + '%';
    st.cur = cur; store(l.lesson_id, st);
  };
  const go = i => { cur = i; tabIdx = 0; render(); };

  doneBox.onchange = () => {
    const id = steps[cur].id;
    st.done = st.done.filter(x => x !== id);
    if (doneBox.checked) st.done.push(id);
    render();
  };
  prev.onclick = () => { if (cur > 0) go(cur - 1); };
  next.onclick = () => { if (cur < steps.length - 1) go(cur + 1); else dlg.close(); };
  closeBtn.onclick = () => dlg.close();
  dlg.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,textarea')) return;
    if (e.key === 'ArrowRight' && cur < steps.length - 1) { e.preventDefault(); go(cur + 1); }
    if (e.key === 'ArrowLeft' && cur > 0) { e.preventDefault(); go(cur - 1); }
  });
  dlg.addEventListener('close', () => { mo.disconnect(); clearTimeout(timer); dlg.remove(); onClose?.(); opener?.focus?.({preventScroll: true}); });

  document.body.append(dlg);
  render();
  dlg.showModal();
  next.focus({preventScroll: true});
}

export function praticaTab(p, l) {
  const pr = l.pratica, steps = pr.steps, normal = steps.filter(s => !s.extra);
  const wrap = h('section', {class: 'pratica'});
  p.append(wrap);

  const paint = () => {
    const st = load(l.lesson_id), d = normal.filter(s => st.done.includes(s.id)).length;
    const started = d > 0 || st.cur > 0;
    const at = Math.min(Math.max(st.cur, 0), steps.length - 1);
    const go = (i, el) => openWizard(l, i, el, paint);
    const startBtn = h('button', {type: 'button', class: 'btn primary'}, started ? `Continuar (passo ${at + 1} de ${steps.length})` : 'Começar o Wizard');
    startBtn.onclick = () => go(at, startBtn);
    const reset = h('button', {type: 'button', class: 'btn ghost'}, 'Recomeçar');
    reset.onclick = async () => {
      const ok = await confirmDialog({title: 'Recomeçar a prática?', body: 'Apaga só as marcas de "concluído" desta aula, neste navegador.', confirm: 'Recomeçar', danger: true});
      if (ok) { store(l.lesson_id, {done: [], cur: 0}); paint(); }
    };
    const list = h('ol', {class: 'pratica-list'});
    let sepDone = false;
    steps.forEach((s, i) => {
      if (s.extra && !sepDone) { sepDone = true; list.append(h('li', {class: 'pratica-sep'}, 'Fechamento: a partir daqui não foi visto em aula')); }
      const isDone = st.done.includes(s.id);
      const b = h('button', {type: 'button', class: 'pratica-item' + (isDone ? ' is-done' : '') + (s.extra ? ' is-extra' : '')},
        h('span', {class: 'pi-ic', 'aria-hidden': 'true'}, s.ic || '•'), h('span', {class: 'pi-t'}, s.t),
        isDone ? h('span', {class: 'pi-ok'}, h('span', {'aria-hidden': 'true'}, '✓'), h('span', {class: 'sr-only'}, ' (concluído)')) : null);
      b.onclick = () => go(i, b);
      list.append(h('li', {}, b));
    });
    wrap.replaceChildren(
      h('p', {class: 'lede'}, pr.intro),
      h('p', {class: 'muted small'}, 'O Wizard abre em tela cheia: instruções à esquerda e o terminal, com botão de copiar, à direita. Setas do teclado mudam de passo. O progresso fica salvo só neste navegador.'),
      h('div', {class: 'pratica-actions'}, startBtn, started ? reset : null, h('span', {class: 'pratica-prog'}, `${d} de ${normal.length} passos concluídos`)),
      list);
  };
  paint();
}
