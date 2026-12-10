# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/). Versões do app seguem [SemVer](https://semver.org/lang/pt-BR/).
A versão do conteúdo didático é separada (aparece em "Sobre o aplicativo" e nos PDFs) e muda sem exigir nova versão do app.

## [0.6.2] - 2026-12-10

### Changed
- Celular: a barra do alto some ao rolar a página para baixo e volta ao primeiro gesto para cima.
- Celular deitado: menu de baixo mais baixo (ícone e nome lado a lado) e abas da aula rolando com a página. Antes, barra, menu e abas cobriam até 47% da tela.
- Telas de toque: botões, links de menu, filtros, letras do glossário e "Concluído" com pelo menos 44 px.
- Campos de busca, filtro e anotação com 16 px, para o iPhone não dar zoom ao tocar.
- Busca no celular mostra o texto "Buscar…", e não uma caixa vazia.
- Textos de no mínimo 13 px no celular; exemplos do glossário com 14 px.
- Aulas no celular: as bordas das abas esmaecem onde há mais abas; a trilha de navegação virou "‹ Academia QE"; "Imprimir / Salvar PDF" foi para o fim da página.
- A rolagem que assenta por blocos ficou só nos cartões e listas; as seções de texto corrido rolam livres.
- Minigames no menu lateral e no menu "Mais".
- Busca aberta pelo teclado (Ctrl+K ou /) aparece na hora; pelo toque, mantém a entrada suave.
- "Concluído" no Guia dá um pulinho ao ser marcado; os cartões da central de minigames entram em sequência.
- Primeira visita mais rápida: fontes, dados e módulos começam a baixar junto com o HTML, as aulas não esperam o banco de questões e o código dos minigames só carrega quando eles são abertos. No teste em 4G lento, o conteúdo principal passou de 3,6–4,3 s para 2,7–2,8 s.

### Fixed
- Acervo e Minha apostila rolavam para o lado em telas de 320 px.

## [0.6.1] - 2026-12-10

### Changed
- Minigames com cara de jogo de celular: botões com degrau, placar dourado, pergunta em cartão branco, fundo com padrão em movimento e tela de resultado com 0 a 3 estrelas.
- Resposta a cada ação: pontos que voam até o placar, placar que rola, faíscas no acerto e tremor do palco no erro (com opção "Tremor da tela" na tela inicial de cada jogo).
- KaRoop: no celular em pé, alternativas embaixo, perto do polegar; cronômetro em anel; o tom do acerto sobe a cada acerto seguido.
- Tepow Ran: corredor redesenhado (contorno, faixa dourada, tênis), portas maiores com placa ✓/✗, poeira e inclinação nas trocas de pista, distância e pontos na barra do alto, dica de controle que some depois de usada.
- Forca: letras em peças que viram, mascote que reage ao acerto e ao erro, botões de dica e de eliminar com contador.
- Sons preparados para arquivos gravados (`data/minigames.json` → `sons`), com variações, tom levemente diferente a cada vez e limite de sons simultâneos; até os arquivos chegarem, continuam os sons sintetizados.

### Fixed
- Forca: palavras longas passavam da borda com o celular deitado.
- Forca: a primeira peça do boneco aparecia solta no ar; agora cada pose começa pela peça que segura na forca.
- Forca: o troféu do placar sumia ao fim de cada palavra.
- KaRoop: no verdadeiro ou falso, o ✓ da resposta certa ficava por cima do ✗; a alternativa errada escolhida agora tem ✗ e contorno vermelho.
- KaRoop e Tepow Ran: afirmações que começavam com "Verdadeiro ou falso:" repetiam o rótulo que o jogo já mostra.

## [0.6.0] - 2026-12-10

### Added
- Minigames no Revisar (`#minigames`), com botão colorido de destaque: **KaRoop** (5 perguntas de 30 s, no máximo 2 difíceis e 3 médias, pontos pela rapidez), **Tepow Ran** (corrida com portas V/F, obstáculos, 22 cenários e estrela bônus com pergunta difícil: +100 m ou −100 m) e **Forca** (5 palavras das aulas, 3 dicas, 6 ajudas, 45 s por tentativa, boneco da Sala de Estudo em roxo).
- Tela de pontuação comum, recordes no aparelho, cartão de placar para compartilhar (imagem gerada no navegador) e ranking da turma pela planilha, com assinatura HMAC contra edição de terceiros e reserva privada (`tools/apps-script/ranking.gs`, `docs/ranking-minigames.md`). O ranking fica desligado até o endpoint ser configurado.
- Jogos em tela cheia, sem a navegação do site; a Forca pede o celular na horizontal; controles por teclado (setas/WASD/espaço) e por toque (deslizar).
- Banco de 349 afirmações de verdadeiro ou falso das Aulas 01 e 02 e 20 questões difíceis novas; todas as questões ganharam o campo `difficulty`.
- Modo "Verdadeiro ou falso" no Quiz (Praticar e Revisar).
- GSAP 3.13 guardada no site (`assets/vendor/`) para as animações da Forca funcionarem offline.

### Changed
- O site abre sempre no tema claro, mesmo com o aparelho no modo escuro; o escuro só aparece quando a pessoa escolhe no botão (e fica lembrado).
- Alternativas das questões com fundos alternados e letra colorida (A a E); V/F com ✓ e ✗.
- No celular, a rolagem assenta no início de cada bloco (sem prender blocos longos), alvos de toque maiores e perguntas com letra maior.

## [0.5.1] - 2026-12-10

### Added
- Aula 02 da Academia QE (09/12/2026): testes não funcionais (performance, carga, estresse, segurança e acessibilidade), teste exploratório, limpa-trilho e smoke test, manual × automação, modelos cascata, V e ágil, o QA no time ágil, riscos de qualidade, gerenciamento de testes e ciclo de vida do bug. São 14 seções, 40 conceitos com conexão ao CTFL (v4.0.1 e BSTQB v4.0, com seção e página), 45 perguntas, 18 exemplos, 15 ferramentas, 8 exercícios e 11 competências.
- 39 questões objetivas (`aq51` a `aq89`) e 45 flashcards da Aula 02 em `data/review.json`, originais, com a posição da resposta certa variada.
- Aula 03 (10/12/2026) registrada como próxima aula em `data/content-index.json`.

## [0.5.0] - 2026-12-09

Primeira versão numerada no esquema definitivo. Por decisão do autor, a numeração recomeça em 0.5.0; as pré-versões anteriores estão registradas abaixo.

### Added
- Guia QA dentro do app: cada módulo tem página própria (`#guia/<módulo>`) com trilha de navegação, nível, pré-requisitos, índice da página, favoritos, "Visto na Academia QE" e navegação anterior/próximo.
- Glossário bilíngue compartilhado (`#glossario`), com índice alfabético e consulta a partir dos termos destacados nos módulos.
- Módulo 05 reescrito como "Artefatos de teste: Test Scenario, Test Case, Test Suite e Test Plan", com a definição de Test Suite do ISTQB CTFL v4.0.1, critérios de agrupamento, exemplos (functional, smoke, regression, API, automated), uso em ferramentas e exercícios.
- Cores por ambiente (Guia QA azul, Academia QE roxo, Material dos alunos verde-petróleo), com nome e ícone do ambiente no cabeçalho e contraste verificado (`tools/contrast.py`).
- "Sobre o aplicativo": versão carregada, versão do conteúdo, build, horários, commit, cache, verificação de atualização e cópia das informações técnicas.
- Histórico de versões dentro do app (`#changelog`).
- Exportação "Imprimir / Salvar PDF" em módulos e aulas, nas modalidades completo, resumo e caderno de estudos, com opções de gabarito, anotações, papel e impressão econômica.
- "Minha apostila": seleção, ordenação e geração de um PDF único com capa e sumário, salva no navegador.
- Menu "Mais" no celular, com itens secundários e versão.
- `tools/build.py`, `tools/smoke.py`, `tools/contrast.py` e documentação em `docs/`.

### Changed
- "Acervo" passa a se chamar "Material dos alunos" na navegação.
- `sw.js` passa a ser gerado pelo build a partir de `tools/sw.template.js`, com cache identificado pelo build.
- A data da próxima aula vem dos dados (`content-index.json`), não do código.
- 33 questões objetivas da Aula 01 tiveram as alternativas reequilibradas (posição e tamanho da resposta certa), sem mudar o conteúdo.

### Removed
- Arquivos que nada carregava: `data/qa-report.json`, `src/academy.mjs`, `src/acervo.mjs`, `src/adaptive-ui.mjs` e `src/integration.mjs`.

### Deprecated
- `legacy.html` vira só um redirecionamento; as ferramentas que ainda não foram migradas ficam em `classico.html`.

## [7.0.0-pre] - 2026-12-08

Publicada no GitHub Pages com o número 7.0.0 (commit `5900812`). Renumerada como pré-versão.

### Added
- Aula 01 reorganizada em caderno cronológico, com conceitos, quiz, flashcards e exercícios.
- Interface com busca global, prática ativa e animações.

## [6.0.0-rc.7-pre] - 2026-12-08

Versão intermediária encontrada em `Downloads\guia-academia-qe-site` (não publicada no repositório).

## [0.5-pre] - 2026-12-07

Guia QA original em página única (título "v5.0", relido como v0.5 por decisão do autor), com 21 módulos, glossário, laboratórios e simulados.
