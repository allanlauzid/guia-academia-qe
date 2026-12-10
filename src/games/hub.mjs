// Central dos minigames (#minigames) e roteamento para cada jogo (#minigames/<jogo>).
import {h, icon, whenMounted} from '../ui.mjs';
import {GAMES, bestOf, plays, rankingEnabled, fetchRanking, flushQueue, loadMinigames} from './common.mjs';
import {viewKaRoop} from './karoop.mjs';

const ART = {
  karoop: () => h('div', {class: 'mg-art kr-art', 'aria-hidden': 'true'}, ['▲', '◆', '●', '■'].map((s, i) => h('span', {class: 'c' + i}, s))),
  tepow: () => h('div', {class: 'mg-art tp-art', 'aria-hidden': 'true'}, h('span', {class: 'door v'}, 'V'), h('span', {class: 'runner'}), h('span', {class: 'door f'}, 'F')),
  forca: () => h('div', {class: 'mg-art mg-art-forca', 'aria-hidden': 'true'}, h('span', {class: 'gal'}), h('span', {class: 'word'}, 'B _ G')),
};

function lazy(loader) {
  const box = h('div', {class: 'gm-loading'}, h('p', {class: 'muted'}, 'Carregando o jogo…'));
  // a troca de tela pode estar dentro de uma View Transition: só substitui quando o marcador já estiver no documento
  loader().then(el => whenMounted(box, () => box.replaceWith(el))).catch(e => box.replaceChildren(h('p', {}, 'Não foi possível abrir o jogo: ' + e.message)));
  return box;
}

export function viewMinigames(sub) {
  loadMinigames();
  if (sub === 'karoop') return viewKaRoop();
  if (sub === 'tepow') return lazy(async () => (await import('./tepow.mjs')).viewTepow());
  if (sub === 'forca') return lazy(async () => (await import('./forca.mjs')).viewForca());
  flushQueue();
  const root = h('div', {class: 'page mg-hub'});
  root.append(h('header', {class: 'page-head'},
    h('p', {class: 'eyebrow'}, h('a', {href: '#review'}, 'Revisar'), ' › Minigames'),
    h('h1', {class: 'mg-title'}, 'Minigames'),
    h('p', {class: 'lede'}, 'Três jogos curtos com as perguntas das aulas. Jogue, veja a explicação de cada erro e tente bater o seu recorde.')));
  const grid = h('div', {class: 'mg-grid'});
  for (const g of Object.values(GAMES)) {
    const top = h('p', {class: 'mg-top small'});
    grid.append(h('a', {class: 'mg-card', href: '#minigames/' + g.id, style: {'--g1': g.colors[0], '--g2': g.colors[1], '--i': grid.children.length}},
      ART[g.id](),
      h('div', {class: 'mg-body'}, h('h2', {}, g.title), h('p', {}, g.tagline),
        h('p', {class: 'mg-meta'}, icon('trophy', 16), ` Recorde: ${bestOf(g.id).toLocaleString('pt-BR')}`, h('span', {class: 'dot'}, '·'), `${plays(g.id)} partidas`), top,
        h('span', {class: 'btn mg-play'}, icon('play', 16), 'Jogar'))));
    rankingEnabled().then(on => { if (!on) return; fetchRanking(g.id).then(({rows}) => { if (rows[0]) top.replaceChildren(icon('sparkle', 14), ` Líder da turma: ${rows[0].nome} (${Number(rows[0].pontuacao).toLocaleString('pt-BR')})`); }); });
  }
  root.append(grid,
    h('section', {class: 'card subtle mg-help'}, h('h2', {}, 'Como os jogos ajudam a estudar'),
      h('ul', {}, h('li', {}, 'As perguntas são as mesmas do Quiz e do Revisar, e os seus erros entram em “Meus erros”.'),
        h('li', {}, 'Cada resposta mostra a explicação. Errar e ler o porquê fixa mais do que acertar no chute.'),
        h('li', {}, 'Partidas de 2 a 5 minutos: boas para revisar em intervalos curtos.'),
        h('li', {}, 'O som começa desligado e pode ser ligado no alto da tela do jogo.'))));
  return root;
}
