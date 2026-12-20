// Janelas (modais): todo <dialog> fecha ao clicar fora dele e ganha um X no canto superior direito.
import {h, icon} from './ui.mjs';

// já trazem o próprio botão de fechar no cabeçalho
const OWN_CLOSE = '.sheet, .palette, .pw-dialog, .bolso-dlg, .kw-dialog';

/** Pede para fechar como o Esc faria (respeita quem trata o evento `cancel`, como a confirmação com animação). */
function askClose(d) {
  const ev = new Event('cancel', {cancelable: true});
  d.dispatchEvent(ev);
  if (!ev.defaultPrevented && d.open) d.close();
}

function enhance(d) {
  if (d.dataset.dlgx) return;
  d.dataset.dlgx = '1';
  // clique fora: o toque tem de começar e terminar fora da caixa (não fecha ao soltar o mouse depois de selecionar texto)
  const outside = e => { const r = d.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
  let down = false;
  d.addEventListener('pointerdown', e => { down = e.target === d && outside(e); });
  d.addEventListener('click', e => { if (down && e.target === d && outside(e)) askClose(d); down = false; });
  if (!d.matches(OWN_CLOSE) && !d.querySelector(':scope > .dlg-x')) {
    d.classList.add('has-x');
    d.append(h('button', {type: 'button', class: 'icon-btn dlg-x', 'aria-label': 'Fechar', title: 'Fechar', onclick: () => askClose(d)}, icon('x', 18)));
  }
}

export function mountDialogs() {
  const scan = n => { if (n.nodeType !== 1) return; if (n.matches('dialog')) enhance(n); n.querySelectorAll?.('dialog').forEach(enhance); };
  document.querySelectorAll('dialog').forEach(enhance);
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(scan))).observe(document.documentElement, {childList: true, subtree: true});
}
