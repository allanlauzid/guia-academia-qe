// Página "Resumos de Bolso": todos os PDFs como ícones de aplicativo. Clicar abre uma janela com o PDF e o botão de baixar.
// No canto superior esquerdo, o .zip com todos. Os dados vêm de resumos/index.json (gerado por tools/gen_resumo_bolso.py).
import {h, icon, toast, fmtDate} from './ui.mjs';

const CORES = ['#6E45C2', '#1F6B73', '#245C9E', '#9A3D7A', '#2F7D4E', '#B0532B', '#4C2D8F', '#7A5A12', '#3B5BA9', '#A23B4E'];
const nome = it => `resumo-de-bolso-aula-${String(it.aula).padStart(2, '0')}.pdf`;
const mobile = () => matchMedia('(max-width:900px),(hover:none)').matches;

export function viewBolso() {
  const root = h('div', {class: 'page bolso-page'});
  const grid = h('ul', {class: 'bolso-grid', 'aria-label': 'Resumos de Bolso por aula'});
  const zip = h('a', {class: 'btn primary bolso-zip', href: 'resumos/resumos-de-bolso.zip', download: 'resumos-de-bolso.zip'}, icon('download', 18), 'Baixar todos (.zip)');
  root.append(
    h('div', {class: 'bolso-top'}, zip),
    h('header', {class: 'page-head'}, h('h1', {}, 'Resumos de Bolso'),
      h('p', {class: 'lede'}, 'O essencial de cada aula em poucas páginas, com quiz e gabarito no fim. Toque num resumo para abrir; use a seta para baixar.'),
      h('p', {class: 'muted small'}, 'Inspirado no formato dos resumos de MC que a turma aprovou. Os originais estão no Acervo dos alunos.')),
    grid);
  fetch('resumos/index.json').then(r => r.json()).then(d => {
    if (!d.itens?.length) { zip.hidden = true; grid.replaceChildren(h('li', {class: 'muted'}, 'Ainda não há resumos. Eles aparecem aqui quando a primeira aula ganhar o seu Resumo de Bolso.')); return; }
    grid.replaceChildren(...d.itens.map((it, i) => tile(it, i)));
  }).catch(() => grid.replaceChildren(h('li', {class: 'muted'}, 'Não foi possível carregar os resumos.')));
  return root;
}

function tile(it, i) {
  const n = String(it.aula).padStart(2, '0');
  const abrir = h('button', {type: 'button', class: 'bolso-app', style: {'--c': CORES[i % CORES.length]}, 'aria-label': `Abrir o Resumo de Bolso da Aula ${n}: ${it.titulo}`},
    h('span', {class: 'bolso-ic', 'aria-hidden': 'true'}, h('small', {}, 'Aula'), h('b', {}, n), icon('pocket', 16)),
    h('span', {class: 'bolso-nome'}, it.titulo));
  abrir.onclick = () => abrirPdf(it);
  const baixar = h('a', {class: 'bolso-dl', href: it.pdf, download: nome(it), 'aria-label': `Baixar o Resumo de Bolso da Aula ${n} (PDF, ${it.kb} KB)`, title: `Baixar (PDF, ${it.kb} KB)`}, icon('download', 18));
  return h('li', {class: 'bolso-item'}, abrir, baixar);
}

function abrirPdf(it) {
  const n = String(it.aula).padStart(2, '0');
  const fechar = h('button', {type: 'button', class: 'btn ghost', 'aria-label': 'Fechar'}, icon('x', 18), 'Fechar');
  const corpo = mobile()
    ? h('div', {class: 'bolso-dlg-capa'}, h('img', {src: it.capa, alt: `Primeira página do Resumo de Bolso da Aula ${n}`, width: '496', height: '702'}),
        h('a', {class: 'btn ghost', href: it.pdf, target: '_blank', rel: 'noopener'}, 'Abrir o PDF em tela cheia'))
    : h('object', {class: 'bolso-dlg-pdf', data: it.pdf + '#view=FitH', type: 'application/pdf', 'aria-label': `Resumo de Bolso da Aula ${n}`},
        h('p', {}, 'Seu navegador não mostra PDF aqui. ', h('a', {href: it.pdf, target: '_blank', rel: 'noopener'}, 'Abrir o PDF')));
  const dlg = h('dialog', {class: 'bolso-dlg', 'aria-label': `Resumo de Bolso da Aula ${n}`},
    h('div', {class: 'bolso-dlg-head'},
      h('div', {}, h('p', {class: 'muted small'}, `Aula ${n} · ${fmtDate(it.data)} · ${it.paginas} páginas`), h('h2', {}, it.titulo)),
      h('div', {class: 'bolso-dlg-acts'}, h('a', {class: 'btn primary', href: it.pdf, download: nome(it)}, icon('download', 18), 'Baixar'), fechar)),
    corpo,
    h('p', {class: 'bolso-dlg-foot'}, h('a', {class: 'link', href: `#academy/${it.lesson_id}`}, `Ir para a Aula ${n} no Guia`)));
  fechar.onclick = () => dlg.close();
  dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('.bolso-dlg-foot a')) dlg.close(); });
  dlg.addEventListener('close', () => { const back = document.activeElement; dlg.remove(); });
  document.body.append(dlg); dlg.showModal(); fechar.focus();
}
