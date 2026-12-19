// Laboratório de QA (#laboratorio): o próprio site como objeto de estudo.
// v1: o pacote de agentes para download. Plano de teste, API, Playwright, painel e tour entram nas próximas fases.
import {h, icon} from './ui.mjs';

const REPO = 'https://github.com/allanlauzid/guia-academia-qe';
const ZIP = 'laboratorio/agentes-guia-qe.zip';

const GRUPOS = [
  ['Criação', 'Construtor do site (cria do zero a partir do molde)'],
  ['Coordenação', 'Orquestrador, Auditor de privacidade, Documentador'],
  ['Captura da aula', 'Transcritor (Whisper turbo), Leitor de telas (slides e código mostrados), Analista da aula, Conferente de material do instrutor'],
  ['Conteúdo da aula', 'Caderno, prática, Quiz, Preparar, palavras-chave, simulador de IDE, Ilustrador, Resumo de Bolso'],
  ['Conteúdo geral', 'Glossário e revisão, minigames, Guia QA, tutoriais, Acervo, agenda, identidade visual'],
  ['Laboratório', 'Plano de teste, API, Playwright, bugs, painel e plano do site (em espera)'],
  ['Painel de conceitos', 'Mantenedor do painel: liga cada conceito das aulas aos agentes que o aplicam'],
  ['Entrega', 'Build e versão, Verificador final'],
];

export function viewLab() {
  const root = h('div', {class: 'page lab-page'});
  const nums = h('p', {class: 'muted small lab-nums'}, 'Pacote em .zip com os agentes, os scripts e o molde do site.');
  root.append(
    h('nav', {class: 'crumbs', 'aria-label': 'Você está em'}, h('ol', {}, h('li', {}, h('a', {href: '#home'}, 'Início')), h('li', {}, h('span', {'aria-current': 'page'}, 'Laboratório de QA')))),
    h('header', {class: 'page-head'}, h('h1', {}, 'Laboratório de QA'),
      h('p', {class: 'lede'}, 'Aqui o próprio site vira objeto de estudo: como ele é construído, conferido e testado com o que as aulas ensinaram.')),
    h('section', {class: 'card lab-card', 'aria-labelledby': 'lab-ag'},
      h('h2', {id: 'lab-ag'}, 'Pacote de agentes para o Antigravity'),
      h('p', {}, 'Os agentes que transformam a transcrição de cada aula num site de estudo como este: caderno, quiz, revisão, minigames, Resumo de Bolso e tutoriais. Se o site ainda não existe, eles criam do zero. A organização segue o workspace de agente mostrado na Aula 07.'),
      h('div', {class: 'row wrap lab-acoes'},
        h('a', {class: 'btn primary', href: ZIP, download: 'agentes-guia-qe.zip'}, icon('download', 18), 'Baixar o pacote (.zip)'),
        h('a', {class: 'btn ghost', href: '#academy/qe-aula-07'}, 'Rever a Aula 07')),
      nums,
      h('h3', {}, 'Como usar'),
      h('ol', {class: 'lab-passos'},
        h('li', {}, 'Baixe e descompacte o pacote numa pasta sua.'),
        h('li', {}, 'Instale Antigravity, Python e ffmpeg, e o transcritor (passo a passo no README.md do pacote).'),
        h('li', {}, 'Abra a pasta no Antigravity. Na primeira vez, o agente pergunta no chat onde ficam o site, as transcrições e o transcritor, e guarda as respostas.'),
        h('li', {}, 'Digite /criar-guia. Ele descobre sozinho se precisa criar o site ou fazer uma aula nova.')),
      h('h3', {}, 'Os agentes'),
      h('dl', {class: 'about-dl lab-grupos'}, GRUPOS.flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])),
      h('p', {class: 'muted small'}, 'Nenhum arquivo do pacote traz nome de pessoa, e-mail, caminho pessoal, token, material oficial ou solução de desafio. Os agentes nunca fazem commit nem push.')),
    h('section', {class: 'card lab-card', 'aria-labelledby': 'lab-rel'},
      h('h2', {id: 'lab-rel'}, 'README-relatório'),
      h('p', {}, 'Para cada aula: o que ela ensinou, onde está no site e como o próprio site aplica a técnica (aplicado ou planejado).'),
      h('a', {class: 'btn ghost', href: REPO + '/blob/main/RELATORIO.md', target: '_blank', rel: 'noopener'}, 'Abrir o relatório no GitHub')),
    h('section', {class: 'card lab-card lab-breve', 'aria-labelledby': 'lab-br'},
      h('h2', {id: 'lab-br'}, 'Em breve'),
      h('ul', {}, h('li', {}, 'Plano de teste do site, riscos e cenários em Gherkin (Aulas 01 a 03)'), h('li', {}, 'Os dados do site como API, com OpenAPI e collection do Bruno (Aulas 04 e 05)'),
        h('li', {}, 'Suíte Playwright + BDD do próprio site e Painel de qualidade (Aula 08)'), h('li', {}, 'Tour animado pelos recursos do Laboratório'))));
  fetch('laboratorio/agentes.json').then(r => r.json()).then(d => {
    nums.textContent = `${d.versao ? 'Agente v' + d.versao + ' · ' : ''}Pacote em .zip · ${(d.kb / 1024).toFixed(1).replace('.', ',')} MB · ${d.skills} skills · ${d.arquivos_pacote} arquivos do pacote e ${d.arquivos_molde} do molde do site.`;
  }).catch(() => {});
  return root;
}
