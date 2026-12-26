# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/). Versões do app seguem [SemVer](https://semver.org/lang/pt-BR/).
A versão do conteúdo didático é separada (aparece em "Sobre o aplicativo" e nos PDFs) e muda sem exigir nova versão do app.

## [0.12.0] - 2026-12-26

### Changed
- **Uma só coisa acesa por tela:** as faixas coloridas da 0.11.0 saíram. O único bloco cheio de cor é a próxima ação (a aula do momento, a próxima seção ou o próximo capítulo do tutorial); o resto da página é calmo e se organiza por tamanho de letra e espaço.
- **Início:** a aula do momento vem primeiro, com a trilha de seções. "Ambientes" e "Seu progresso", que mostravam os mesmos três destinos, viraram uma lista só, "Onde estudar".
- **Aula:** o resumo mostra três linhas, com "Ler o resumo inteiro". Fora da Visão geral o cabeçalho encolhe, e o conteúdo da aba aparece na primeira tela.
- **Lista de aulas:** linhas simples no lugar de cartões iguais; a trilha de seções aparece só na aula do momento e nas que já começaram.
- **Guia QA, mapa da aula e tutoriais:** listas numa única superfície, com divisórias.
- **Linhas de texto mais curtas** (até cerca de 80 caracteres) e tamanhos de título fixos por tipo de tela.
- **Movimento mais rápido:** troca de tela em 180 ms, painéis em 260 ms e rolagem até as abas em 450 ms (eram 2 s). No caderno, a seção entra pelo lado para onde a pessoa foi.
- `docs/DESIGN.md`: seções 6 e 9 reescritas.

### Fixed
- Título "Minigames" ilegível (degradê roxo sobre faixa roxa).
- Trilha de seções não muda mais de tamanho ao passar o mouse.
- Cabeçalho das tabelas do caderno vai até a borda.
- Sair de uma aula não abre mais a tela seguinte já rolada: ela começa do alto, ou do ponto em que a pessoa parou. O início sempre abre no alto.
- Telas de 320 px: sem rolagem lateral nas perguntas e no caderno.

### Removed
- Brilho em loop nas etiquetas do Acervo, giro do botão de leitura em voz alta e quiques das estrelas de revisão.

## [0.11.0] - 2026-12-26

### Added
- **Setores nítidos** (`assets/setores.css`): cada tela abre com uma faixa na cor do ambiente, e cada parte da tela tem um título em faixa. Pensado para quem se perde em páginas longas (TDAH): próxima ação primeiro, uma coisa em destaque por vez e menos texto de uma vez.
- **Academia QE por fases:** a linha do tempo agrupa as aulas em Base, APIs, IA, Playwright e Tosca, uma cor por fase. A aula em que você parou recebe o selo "Comece aqui" ou "Continue aqui".

### Changed
- **Início:** a aula do momento vem antes dos ambientes; as partes da tela passam a ter título (Agora, Ambientes, Seu progresso, Praticar, Para hoje).
- **Aula:** a próxima seção aparece antes das palavras-chave; a aba atual é um bloco cheio; "Avançar" passa a ser o botão principal do caderno.
- **Lista de aulas:** resumo limitado a duas linhas (o texto completo continua na página da aula).
- **Guia QA e Tutoriais:** grupos, títulos de capítulo e capítulo atual com destaque de cor.
- `docs/DESIGN.md`: seção 9 com as regras dos setores.

## [0.10.3] - 2026-12-23

### Added
- **Aula 11** (`data/aula-11.json`, 22/12/2026 — Automação web com Playwright, Dia 4: testes de API, autenticação Bearer, boas práticas e orientações do desafio): 13 seções (148 min), 40 conceitos inéditos, 46 perguntas abertas (100% dos conceitos e dúvidas da turma), 16 exemplos, 10 ferramentas, 6 exercícios, 10 competências e aba **"Preparar para a próxima aula"** (conferência dos 12 cenários verdes, checklist do desafio e preparação para **Tricentis Tosca** em 04/01/2027).
- **Simulador de IDE da Aula 11** (`data/aula-11-projeto.json`, gerado por `tools/gen_ide_projects.py`): projeto completo `academia-playwright` do Dia 4 com 24 arquivos (`.vscode/extensions.json`, `.vscode/settings.json`, base do Dia 3, `api/UsuariosApi.js`, `api/ContaApi.js`, `features/api.feature`, `steps/api.steps.js`, cenário híbrido `features/front-api.feature` e step `faço login com o usuário criado` em `steps/login.steps.js`), com e-mails em `@example.com` e sem conteúdo do desafio avaliado.
- **Complementos dos pacotes `dia3-fim` / `dia4-fim` e PDFs de exercícios:** adicionados `.vscode/extensions.json` e `.vscode/settings.json` ao projeto IDE da Aula 10 (19 arquivos), 2 exercícios práticos em `data/aula-10.json` (`@exercicio-dia3`, incluindo `FormulariosPage.js` e cupom `QA10`), 2 exercícios de aquecimento de API em `data/aula-11.json` (`@exercicio-dia4`) e callout complementar sobre o padrão híbrido `@front-api` na seção `s11`.
- **Wizard Prática da Aula 11** (`tools/gen_pratica.py`): 9 passos fiéis à prática de API em sala + 1 passo extra (locator encadeado com `hasText` sem `data-testid`).
- **Quiz da Aula 11** (`tools/gen_quiz.py`): 10 perguntas (não houve Kahoot ao vivo; itens marcados com `*` vermelho indicando síntese do Guia a partir dos slides, dúvidas e depurações).
- **Resumo de Bolso da Aula 11** (`resumos/resumo-de-bolso-aula-11.pdf`, capa `resumos/resumo-de-bolso-aula-11.jpg`, 4 páginas — 2 de conteúdo + 2 de quiz/gabarito, catálogo e `resumos-de-bolso.zip` atualizados).
- **Revisão e Glossário** (`data/review.json`, `data/glossary.json`): +30 objetivas (`aq387`–`aq416`, 7 de dificuldade 3), +4 difíceis (`xq50`–`xq53`), +120 V/F (`vf1352`–`vf1471`, 50% verdadeiras, 24 difíceis), +30 flashcards com frente em pergunta e +7 termos novos no glossário (`189`–`195`).
- **Minigames** (`data/minigames.json`): +50 palavras inéditas na Forca (`f501`–`f550`) para o Dia 11 (10 fases × 5 palavras).
- **Painel de conceitos** (`data/concept-map.json`, agente nº 31): atualizado para 176 conceitos (+10 da Aula 11: 3 aplicados, 1 parcial e 6 planejados; 30 conceitos específicos da aula ficam de fora).
- **Estrelas roxas da Aula 11** (`data/gaps.json`, agente nº 33): 6 tópicos complementares aprovados — 3 novos (`truthy-falsy-js`, `seletores-css-basicos`, `stack-trace`) e 3 de retorno (`fixture-chaves`, `ler-json`, `await-autowait`); total do site: 44 conteúdos e 49 estrelas.

### Changed
- `data/content-index.json`: Aula 11 adicionada em `lessons` e `upcoming` atualizado para a Aula 12 (04/01/2027 — Tricentis Tosca, Dia 1).

## [0.10.2] - 2026-12-22

### Added
- **Aula 10** (`data/aula-10.json`, 21/12/2026 — Automação web com Playwright, Dia 3): 13 seções (155 min), 40 conceitos inéditos, 46 perguntas abertas (100% dos conceitos e dúvidas da turma), 16 exemplos, 10 ferramentas, 6 exercícios, 10 competências e aba **"Preparar para a próxima aula"** (conferência dos 7 cenários verdes, GitHub, treino de Quebra e Conserta e revisão HTTP para a Aula 11).
- **Simulador de IDE da Aula 10** (`data/aula-10-projeto.json`, gerado por `tools/gen_ide_projects.py`): projeto completo `academia-playwright` do Dia 3 com 17 arquivos (`README.md`, `.gitignore`, `.env.example`, `support/bdd.js`, `support/dados.js`, `pages/CadastroPage.js`, `pages/HomePage.js`, `features/cadastro.feature`, `steps/cadastro.steps.js` e `steps/comum.steps.js`), com e-mails padronizados em `@example.com`.
- **Wizard Prática da Aula 10** (`tools/gen_pratica.py`): 11 passos fiéis à prática da sala + 1 passo extra (segundo commit usando apenas `git push`).
- **Quiz da Aula 10** (`tools/gen_quiz.py`): 10 perguntas (não houve Kahoot ao vivo; itens marcados com `*` vermelho indicando síntese do Guia a partir dos slides, perguntas de sala e erros depurados).
- **Resumo de Bolso da Aula 10** (`resumos/resumo-de-bolso-aula-10.pdf`, capa `resumos/resumo-de-bolso-aula-10.jpg`, 4 páginas — 2 de conteúdo + 2 de quiz/gabarito, catálogo e `resumos-de-bolso.zip` atualizados).
- **Revisão e Glossário** (`data/review.json`, `data/glossary.json`): +30 objetivas (`aq357`–`aq386`, 7 de dificuldade 3), +4 difíceis (`xq46`–`xq49`), +120 V/F (`vf1232`–`vf1351`, 50% verdadeiras, 24 difíceis), +30 flashcards com frente em pergunta e +8 termos novos no glossário (`181`–`188`).
- **Minigames** (`data/minigames.json`): +50 palavras inéditas na Forca (`f451`–`f500`) para o Dia 10 (10 fases × 5 palavras).
- **Painel de conceitos** (`data/concept-map.json`, agente nº 31): atualizado para 166 conceitos (+10 da Aula 10: 3 aplicados, 1 parcial e 6 planejados; 30 conceitos específicos da aula ficam de fora).

### Changed
- `data/content-index.json`: Aula 10 adicionada em `lessons` e `upcoming` atualizado para a Aula 11 (22/12/2026 — Playwright: testes de API e desafio individual).

## [0.10.1] - 2026-12-19

### Added
- **Ordenar o Acervo dos alunos**: botão com o ícone de ordenar ao lado da busca, com as opções data de upload, nome e tipo (clicar de novo na opção marcada inverte a ordem).
- **Link do repositório no "Sobre o aplicativo"**, clicável, dentro de uma caixa acima da versão carregada, com botão **Copy**.
- **Documentação oficial no topo de cada tutorial**: aviso "Baseado na documentação oficial", com os links clicáveis dentro de uma caixa e botão **Copiar** (`tools/tutorial_docs.py`).
- Botão **Tutoriais** no menu lateral, abaixo de Acervo dos alunos (ordem: Início, Academia QE, Guia QA, Acervo dos alunos, Tutoriais), que abre direto a página de tutoriais (no celular, fica em **Mais**).
- **Aula 09** (`data/aula-09.json`, 18/12/2026 — Automação web com Playwright, Dia 2): 12 seções (157 min), 40 conceitos inéditos, 46 perguntas abertas (100% dos conceitos e dúvidas da turma), 16 exemplos, 9 ferramentas, 6 exercícios, 10 competências e aba **"Preparar para a próxima aula"** (conta gratuita no GitHub, confirmação do Git e Checkpoint 2 com `5 passed`).
- **Simulador de IDE da Aula 09** (`data/aula-09-projeto.json`, gerado por `tools/gen_ide_projects.py`): os 14 arquivos do snapshot `dia2-fim` (12 idênticos; `.env.example` e `features/login.feature` só com os e-mails trocados por `@example.com`; o `package-lock.json` ficou de fora) (com `pages/LoginPage.js`, `pages/HomePage.js`, `steps/comum.steps.js`, `features/login.feature` e `.env.example`), com e-mails padronizados em `@example.com`.
- **Quiz da Aula 09** (`tools/gen_quiz.py`): 10 perguntas (não houve Kahoot ao vivo; itens marcados com `*` vermelho indicando síntese do Guia a partir dos slides, dúvidas e erros depurados em aula).
- **Resumo de Bolso da Aula 09** (`resumos/resumo-de-bolso-aula-09.pdf`, capa `resumos/resumo-de-bolso-aula-09.jpg`, 4 páginas, catálogo e `resumos-de-bolso.zip` atualizados).
- **Revisão e Glossário** (`data/review.json`, `data/glossary.json`): +30 objetivas (`aq327`–`aq356`, 7 de dificuldade 3), +4 difíceis (`xq42`–`xq45`), +120 V/F (`vf1112`–`vf1231`, 52,5% verdadeiras, 31 difíceis), +30 flashcards com frente em pergunta e +8 termos novos no glossário (`173`–`180`).
- **Minigames** (`data/minigames.json`): +50 palavras inéditas na Forca (`f401`–`f450`) para o Dia 9 (10 fases × 5 palavras).

- **Painel de conceitos** (`#conceitos`, botão no "Sobre o aplicativo"; `src/concepts.mjs`, `data/concept-map.json` gerado pelo agente nº 31, `ferramentas/geradores/mapa_de_conceitos.py` do pacote): 156 conceitos das aulas 01 a 09 que algum agente aplica, numa tela só, com filtro por dia e por tópico, descrição rápida, árvore de arquivos, trechos reais de código e botão de informação com a explicação detalhada. Conceitos que nenhum agente aplica ficam de fora.
- Painel de conceitos: tela inicial (introdução, resumo 64/13/79, "da aula ao conceito" em três cartões, cartões por aula e por tópico, exemplo clicável); tela travada sem rolagem horizontal nem vertical, em modo horizontal e vertical; conceitos em colunas (uma por aula; só a coluna rola na vertical se faltar espaço, sem barra: setas animadas no fim e no início da coluna, com clique ou arraste) com botões < > nas laterais e arraste (mouse e toque) quando não cabem; ao clicar, a aba abre ao lado da coluna, a célula fica no lugar e emendada na aba, as demais escurecem, e a aba só fecha pelos botões (i, X e Fechar; Esc também); "Sair | Painel de conceitos" no topo, sem o topo do site (só o botão de tema na mesma linha); X de fechar ao lado do "i" (mantido o Fechar de baixo).

### Added (agente)
- **Agente v2.1:** perfis de processamento (tudo, só o básico, básico com elementos a mais [padrão], personalizado) e novo agente nº 31 (Painel de conceitos).
- **Agente versionado (v1.1):** `agente.md` e `CHANGELOG.md` do pacote registram a versão; `laboratorio/agentes.json` e o Laboratório de QA mostram a versão do agente; o pacote baixável foi regerado com as correções desta versão.

### Fixed
- **Aulas 01 a 08 aprovadas no validador novo** (a 06 e a 09 já passavam): V/F falsas reescritas sem palavra absoluta (Aulas 01, 02, 03 e 08), alternativas do Quiz reequilibradas em tamanho (`tools/gen_quiz.py`, Aulas 01 a 05 e 07), distratores da revisão da Aula 08 (`aq271`–`aq299`, `xq34`–`xq37`) alongados para a certa deixar de ser a mais curta, e minutos das Aulas 01 e 02 ajustados para 180.
- **`tools/smoke.py`**: rota `#conceitos` (tela sem rolagem, barra do site oculta, 9 colunas, cartão abre e só fecha por botão/Esc) e axe em `tools/out/axe.min.js` (axe-core 4.14.1), usado por padrão quando existe.
- **Rodada de correção da Aula 09 (19/12/2026, auditoria técnica e de QE antes do commit):** CTFL (papéis é 1.4.5, p. 21, e não 1.4.4; FL-6.2.1 é K1; "oráculo (1.3)" removido; POM e 6.2 viraram relação indireta); caderno (Jira fora da lista de pipelines e citado à parte como ferramenta só mencionada em aula, Bruno com CLI em complemento, `taught` separando aula de complemento, bloco `ide` marcado como `aula`); revisão (34 objetivas com tamanhos equilibrados, 17 falsas sem absolutos); quiz (10 perguntas com tamanhos e gabarito equilibrados, V/F virou verdadeiro); Forca (dicas que entregavam a palavra e 4 termos trocados); glossário 176 em português; simulador com a tabela Gherkin realinhada; Resumo de Bolso com o título completo.
- `tools/build.py`: grava sempre com LF e compara em bytes (`--check` agora acusa CRLF em `changelog.json` e `sw.js`).

### Changed
- `data/content-index.json`: Aula 09 adicionada em `lessons` e `upcoming` atualizado para a Aula 10 (21/12/2026 — Playwright: cadastro, asserções e Git/GitHub).

## [0.10.0] - 2026-12-18

### Added
- Aba **"Preparar para a próxima aula"** na página da aula (`src/prep.mjs`): aparece à esquerda de "Visão geral" só nas aulas que têm o campo `prep` no JSON, mostra apenas o ícone de alerta vermelho (círculo com exclamação, fundo transparente, com nome acessível e dica) e nunca é a aba padrão: a aula continua abrindo em "Visão geral". Traz um resumo de até 5 linhas da aula do dia e um assistente passo a passo (um passo por vez, ilustração, comando com botão de copiar, "Como saber que deu certo", marcação de passo concluído salva no navegador, setas do teclado, deslizar no celular e movimento reduzido respeitado).
- Aulas 04, 05 e 06: `prep` com o que a turma devia preparar para a aula seguinte (Bruno e GoRest; conta Google; Google AI Studio e Gemini), conferido nos JSONs das aulas e na transcrição da Aula 06.
- Aula 08: `prep` "Instalar o Playwright" com 7 passos (Node.js LTS, VS Code, Git, extensões, versões no PowerShell reaberto, `npm install` + Chromium com Planos B e C, Checkpoint 1) e 3 respostas para "Deu erro?".
- `tools/build.py` valida o `prep` (resumo de 1 a 5 linhas de até 140 caracteres, passos com id único, título e texto).
- Barra de **bolinhas por aula** em `#academy`: um botão redondo por dia de aula (número e dd/mm), que rola a página até a aula. Fica fixa abaixo da barra superior enquanto a página rola, marca a aula visível como atual (`aria-current`) e respeita movimento reduzido.
- Página **Tutoriais** (`#academy/tutoriais`, `viewTutorials()` em `src/lesson.mjs`): reúne os guias práticos numa lista (`TUTORIALS`). A tela Academia QE agora tem um botão "Tutoriais" no lugar do cartão do Bruno.
- Tutorial **Automação web com Playwright** (`tutorial-playwright/`, 11 capítulos gerados por `tools/gen_tutorial_playwright.py`): instalação, arquivos criados, rodar testes, primeiro teste, locators e Codegen, depuração, Playwright + Cucumber da Aula 08 e erros comuns. Base: documentação oficial (consultada em 18/12/2026) e Aula 08; comandos só da documentação vêm marcados como "não executado".

- Seis tutoriais novos, gerados por `tools/gen_tutorials_extra.py`: **Git** (8 capítulos), **GitHub** (7), **Swagger Editor e OpenAPI** (6), **Google AI Studio e Gemini** (6), **Agentes de IA** (6) e **Google Antigravity** (6). Baseados nas documentações oficiais indicadas (consultadas em 18/12/2026); comandos só da documentação vêm marcados como "não executado".
- Logo de cada tutorial no cartão da página Tutoriais (`assets/logos/`, ícones do pacote simple-icons, CC0; o do Playwright é o logo oficial do site playwright.dev, da Microsoft, sob CC BY 4.0; Antigravity e Agentes usam ícones genéricos próprios, porque não há logo de uso livre).
- Aba **Quiz** (`src/quiz.mjs`, campo `quiz` nas aulas 01 a 07, gravado por `tools/gen_quiz.py`): 68 perguntas no estilo do Kahoot (alternativas coloridas, acerto ou erro na hora, explicação, próxima pergunta, teclas 1 a 4, placar só local e sem ranking). Cada pergunta indica a origem (tela do Kahoot, fala da aula ou gabarito do caderno). O que foi completado e não apareceu em aula leva um **\*** vermelho, no enunciado ou na alternativa. A Aula 06 usa "pode ou não pode colar?" e a Aula 07 inclui o mini-exercício "Prompt, workflow ou agente?".
- `tools/build.py` valida o `quiz` (2 a 4 alternativas, exatamente uma certa, origem válida).
- **Resumo em palavras-chave** no topo da "Visão geral" de todas as aulas: Início, Meio e Fim (as seções em três partes), com palavras clicáveis que levam à seção que as explica. Se for grande, o botão "Mostrar tudo em tela cheia" abre o resumo completo. A seção pode ter o campo opcional `keywords` para ajustar as palavras.
- Simuladores de IDE (bloco `ide` já existente) nas aulas **05** (modelo de collection do Bruno com GoRest, cURLs e environment, `data/aula-05-projeto.json`) e **07** (esqueleto do workspace do agente, sem a solução do desafio, `data/aula-07-projeto.json`), gerados por `tools/gen_ide_projects.py`. Dados fictícios e `SEU_TOKEN`; o modelo do Bruno não foi executado contra a API.
- **Guarda de privacidade** em `tools/build.py`: o build falha se qualquer arquivo versionado tiver e-mail real, link interno (Teams, SharePoint, Kahoot com PIN, planilhas e pastas fora do Acervo), segredo, telefone, CPF, material da Accenture, arquivo `.env` ou um nome da lista local (`../_local/nomes_proibidos.txt`, fora do repositório; variável `QE_NOMES_PROIBIDOS`).
### Changed
- Tutorial do Bruno: o link de volta agora leva a "Tutoriais"; o progresso salvo continua o mesmo (`tutorial.js` passou a usar `data-tut` como prefixo, com `tbruno` como padrão).
- `tools/build.py` passa a empacotar `tutorial-playwright/`.
- Aula 08: o simulador de IDE agora traz o projeto final entregue pelo instrutor (`steps/acesso.steps.js` com `getByRole` e o texto da feature, import `'../support/bdd.js'`). O caderno (seção 12), uma pergunta, um exercício, três itens da revisão, uma dica da Forca e o tutorial do Playwright explicam a versão da tela e a versão final.
- `tools/smoke.py` não traz mais nome de pessoa: usa a lista privada.
- Quiz: mais perguntas conferidas nas telas compartilhadas e na transcrição. Aula 01 com as 10 perguntas no texto exato da tela (sem asterisco); Aula 04 com o texto real de REST × SOAP e da pergunta sobre response; Aula 07 com "O que é um token?" como apareceu. Ficaram com asterisco só as perguntas que nenhuma tela mostrou (Aula 02, que não tem vídeo; 3 da Aula 04; 2 da Aula 07).
- Aula 08: a versão do Node.js agora explica a diferença entre a fala da aula (20 ou superior) e a documentação oficial atual (22, 24 ou 26), no caderno e no "Preparar".
- Trilha de seções no topo da aula: cada segmento mostra o número da seção. Ao passar o mouse (ou focar pelo teclado), ele cresce para cima na mesma cor e mostra o número maior; no celular, o toque mostra a animação, espera um instante e abre a seção.
- Índice "Seções do caderno": texto do mesmo tamanho do texto principal (16 px), coluna mais larga, no máximo 3 linhas por título (com "…" e o título completo ao passar o mouse) e caixas de número com o dobro do tamanho e mais destaque.
- Aba **Resumo de Bolso** (sempre a última): PDF da aula para ler, imprimir ou baixar, com quiz e gabarito no fim; no celular mostra a capa e os botões. Inspirado no formato dos resumos de MC que a turma aprovou, com cores e ilustrações próprias e sem material da Accenture. Gerado por `tools/gen_resumo_bolso.py` a partir de conteúdo curado em `resumos/conteudo/aula-NN.json` (Aulas 01 a 08, de 700 a 1.000 palavras de conteúdo em 2 a 3 páginas, como os originais), que confere a lista privada de nomes antes de gravar. Guia do formato e do agente em `docs/resumo-de-bolso.md`.
- Página **Resumos de Bolso** (`#bolso`, `src/bolso.mjs`), no menu lateral abaixo de "Minha apostila" (no celular, em "Mais"): os resumos como ícones de aplicativo com o nome e um botão de baixar embaixo; clicar abre uma janela com o PDF (no celular, a capa e o botão de abrir) e o botão Baixar; no canto superior esquerdo, "Baixar todos (.zip)". O gerador grava `resumos/index.json` e `resumos/resumos-de-bolso.zip`.
- Modo foco: o topo da aula (trilha, título, descrição e progresso) virou uma região própria que pode ser iluminada; o cabeçalho iluminado ficou mais baixo.
- Acessibilidade (conferida com axe-core 4.14, WCAG 2.2 AA): o botão "Mostrar tudo em tela cheia" do resumo de palavras-chave ficou mais alto, e as palavras escondidas pelo recorte não recebem mais foco do teclado nem são lidas pelo leitor de tela; chips de conceito com alvo de toque maior no celular.
- Tutoriais no celular: o cabeçalho não passa mais da largura da tela (o título encolhe com "…" e some em telas muito estreitas, os botões de leitura ficam inteiros).
- **Laboratório de QA** (`#laboratorio`, `src/lab.mjs`), aberto pelo botão "Laboratório de QA" em "Sobre o aplicativo": primeira versão, com o **pacote de agentes para download** (`laboratorio/agentes-guia-qe.zip`). São 31 agentes para o Antigravity, na mesma árvore do workspace da Aula 07 (`agente.md`, `instrucoes.md`, `skills/`, `rodadas/`), com o comando único `/criar-guia`: descobre se o site existe (cria do zero a partir de um molde sem aulas) e qual aula falta fazer; trabalha a partir da transcrição da aula (Whisper large-v3-turbo); os caminhos vêm do pedido, do `config.md` ou, na primeira vez, de perguntas no chat, salvas para as próximas. O zip é gerado por `tools/gen_pacote_agentes.py`, que confere tudo com a guarda de privacidade antes de gravar.
- Resumos de Bolso: a página mostra um aviso quando ainda não há resumos.
- **Aulas 01 a 05 revisadas pelas regras de qualidade atuais** (o portão `validar_aula.py` do pacote de agentes): V ou F entre 45% e 55% de verdadeiras, com pelo menos 20 itens difíceis; 6 ou mais objetivas difíceis; 4 difíceis na Aula 02; 14 objetivas novas na Aula 01; nenhuma resposta certa como a mais longa; flashcards da frente em forma de pergunta (Aulas 02 a 04); palavras da Forca com 5 letras ou mais. Questões existentes mantêm o mesmo código (o progresso não se perde). Na Aula 08, a questão aq300 também foi ajustada. As 8 aulas passam no validador.
- Citações do CTFL v4.0.1 conferidas no sumário oficial (istqb.org): duas páginas corrigidas (6.2 na Aula 04; 4.2.2 na Aula 06).
- **README-relatório** (`RELATORIO.md`): para cada aula, o que ensinou, onde está no site e como o próprio site aplica a técnica (aplicado ou planejado), com histórico por versão.
- `docs/resumo-de-bolso.md`: checklist com catálogo, zip, página `#bolso`, textos fixos e quem faz o quê entre os agentes.

## [0.9.3] - 2026-12-17

### Added
- Aula 08 da Academia QE (17/12/2026), abertura do módulo de automação com Playwright + Cucumber (`playwright-bdd`) em JavaScript: regras de uso da IA na codificação e consulta à documentação oficial, teste manual × automatizado (validade dos testes, MFA e feature toggle para CAPTCHA), pirâmide de testes e fluxo em cinco etapas (Feature → `bddgen` → Steps → `playwright test` → Relatório), instalação do ambiente do zero (Node.js LTS, VS Code, Git e extensões), JavaScript essencial (`const`/`let`, template strings, objetos, arrow functions, `async`/`await` e módulos), criação e configuração completa do projeto (`package.json`, `playwright.config.js` + Plano C, `support/bdd.js`, `.gitignore`, `.vscode` com `chat.disableAIFeatures: true`), Checkpoint 1 (`1.66.0`), primeira feature em português (`# language: pt`), `npx bddgen`, depuração em grupo de 7 erros comuns, Codegen (`Pick Locator`), primeiro teste verde (`npm test`) e orientações do desafio final (sem resolução). São 13 seções (157 min), 40 conceitos inéditos (relação honesta com o CTFL v4.0.1: nenhuma ou indireta), 46 perguntas, 16 exemplos, 10 ferramentas, 6 exercícios e 10 competências.
- Mock interativo de IDE (estilo VS Code) no caderno da Academia QE (`src/lesson.mjs`, `assets/components.css` e `data/aula-08-projeto.json`) com coluna esquerda de pastas/arquivos e editor de código à direita, botão para copiar arquivo por arquivo e botão para baixar o projeto inteiro (`academia-playwright.zip`) offline.
- 34 questões objetivas (`aq271` a `aq300`, sendo 7 de dificuldade 3, e as difíceis `xq34` a `xq37`), 120 afirmações de verdadeiro ou falso (`vf940` a `vf1059`, equilibradas em 51,7% V / 48,3% F com 23 de dificuldade 3) e 30 flashcards da Aula 08 (`a08-f-*`, todos com perguntas ativas na frente) em `data/review.json`, com posição do gabarito balanceada e a certa nunca como a alternativa mais longa sozinha.
- 50 palavras inéditas da Aula 08 na Forca (`f351` a `f400`, todas com 5 letras ou mais e dicas sem entregar a palavra) em `data/minigames.json`, fechando as 10 fases da trilha do Dia 8 sem repetir palavras das Aulas 01–07.
- Glossário (`id` 165 a 172): Playwright, playwright-bdd, bddgen, async / await, package.json, playwright.config.js, Playwright Codegen e Worker (Playwright).
- Aula 09 (18/12/2026, Playwright: seletores, login e Gherkin) registrada como próxima aula.

## [0.9.2] - 2026-12-16

### Added
- Aula 07 da Academia QE (16/12/2026), encerramento do módulo de IA aplicada a QE: diferença entre chat e agente de IA, as cinco peças de um agente (modelo, instruções, skills, ferramentas e memória), laço pensar → agir → observar e critério de parada (incluindo self-healing com limite de retentativas), ferramentas e regra de aprovação (leitura × escrita), MCP (Model Context Protocol, cliente × servidor e permissões), memória na janela × externa (risco de base desatualizada), skills carregadas sob demanda (e diferença entre skill e ferramenta), escala prompt único × workflow × agente, autonomia e orquestração de modelos, gabarito da atividade prática ao vivo (6 tarefas), engenharia de agentes (ficha, instruções em Markdown, contexto certo, formato de saída com rastreabilidade, guardrails testados, humano no circuito, avaliação com checklist em múltiplas execuções e boas práticas × vibecoding), demonstração ao vivo de agente analista de testes no Antigravity (geração + revisão cruzada), Kahoot de revisão e orientações de entrega do desafio de IA (sem resolução). São 13 seções (154 min), 35 conceitos inéditos (relação honesta com o CTFL v4.0.1: nenhuma ou indireta), 45 perguntas, 15 exemplos, 7 ferramentas, 6 exercícios e 10 competências.
- 34 questões objetivas (`aq241` a `aq270`, sendo 7 de dificuldade 3, e as difíceis `xq30` a `xq33`), 120 afirmações de verdadeiro ou falso (`vf820` a `vf939`, equilibradas em 51,7% V / 48,3% F com 28 de dificuldade 3) e 30 flashcards da Aula 07 (`a07-f-*`, todos com perguntas ativas na frente) em `data/review.json`, com posição do gabarito balanceada e a certa nunca como a alternativa mais longa sozinha.
- 50 palavras inéditas da Aula 07 na Forca (`f301` a `f350`, todas com 5 letras ou mais e dicas sem entregar a palavra) em `data/minigames.json`, fechando as 10 fases da trilha do Dia 7 sem repetir palavras das Aulas 01–06.
- Glossário (`id` 157 a 164): AI Agent, MCP (Model Context Protocol), Skill (AI Agent), Workflow (AI), Guardrails (AI), Human-in-the-loop, Stopping Criteria (Agent) e Agent Trace.
- Aula 08 (17/12/2026, Automação web com Playwright) registrada como próxima aula.

### Changed
- Objetivas das Aulas 05, 06 e 07 (`aq181`–`aq270`, `xq22`–`xq33`): alternativas reescritas para que a certa deixe de ser sempre a mais curta (antes, escolher a menor acertava 34 de 34 em cada aula); distratores absurdos trocados por erros plausíveis.
- Verdadeiro ou falso das Aulas 06 e 07: 57 afirmações falsas reescritas sem palavras absolutas (“sempre”, “garante”, “apenas”…) que entregavam a resposta.
- Aula 05: verdadeiro ou falso reequilibrado (52% verdadeiras; 20 afirmações viraram falsas com erros conceituais reais), 21 afirmações e 6 objetivas com dificuldade 3, 12 falsas sem palavras absolutas e 7 palavras curtas da Forca trocadas por termos de 5 letras ou mais.
- Aula 07: exercício 6 trocado (o anterior trazia o esqueleto da entrega do desafio de IA) e removida a árvore de pastas do workspace da demonstração; ajustes de fidelidade à transcrição (papel do modelo orquestrador, descrição do plano gerado, e-book do desafio); 10 palavras da Forca trocadas (analogias e quase repetições de outros dias) e dicas que dependiam do slide reescritas; termos 157, 159, 160, 161, 163 e 164 do glossário padronizados em português, como na Aula 06.
- Forca: as 5 palavras repetidas entre as Aulas 01–05 (Evidência, Gherkin, Cenário, Refinamento e Swagger) foram trocadas nas Aulas 03 e 05; uma dica da Aula 05 que continha a palavra foi reescrita.

### Fixed
- `tools/build.py`: no Windows, a lista de arquivos do cache saía com barra invertida, o `data/build-info.json` entrava duas vezes e o service worker não instalava (`Cache.addAll`: duplicate requests), deixando o app sem modo offline e preso na versão antiga. Os caminhos agora usam `as_posix()`.

## [0.9.1] - 2026-12-16

### Added
- Aula 06 da Academia QE (15/12/2026), primeira do módulo de IA aplicada a QE: IA generativa e LLMs (previsão do próximo token, etapas de treino × uso), quatro interfaces de uso (chat, editor, API, agente) e famílias de modelos, tokens e contagem (inglês, português, IDs, JSON e logs), janela de contexto, ausência de memória entre chamadas, efeito perdido no meio, curadoria de contexto e RAG, temperatura × esforço de raciocínio, não determinismo e validação por critério, os cinco limites do LLM (alucinação, data de corte, não determinismo, contexto e conta/lógica), engenharia de prompt (seis peças, instrução de sistema, delimitadores, zero/one/few-shot, saída estruturada, encadeamento, refinamento iterativo e versionamento), privacidade e uso responsável (LGPD, dado sintético, segredos mesmo em HML, ferramenta aprovada, prompt injection, humano no comando e transparência), gabarito da atividade "pode ou não pode colar?" e preparação para o Google AI Studio. São 13 seções, 42 conceitos inéditos (relação honesta com o CTFL v4.0.1: nenhuma ou indireta), 54 perguntas, 17 exemplos, 6 ferramentas, 6 exercícios e 10 competências.
- 34 questões objetivas (`aq211` a `aq240`, sendo 7 de dificuldade 3, e as difíceis `xq26` a `xq29`), 120 afirmações de verdadeiro ou falso (`vf700` a `vf819`, reequilibradas em 51,7% V / 48,3% F com 25 de dificuldade 3) e 30 flashcards da Aula 06 (`a06-f-*`, com perguntas ativas na frente) em `data/review.json`, com posição do gabarito balanceada e a certa nunca como a alternativa mais longa sozinha.
- 50 palavras inéditas da Aula 06 na Forca (`f251` a `f300`, todas com 5 letras ou mais e dicas sem entregar a palavra) em `data/minigames.json`, fechando as 10 fases da trilha do Dia 6 sem repetir palavras das Aulas 01–05.
- Glossário (`id` 149 a 156): LLM (Large Language Model), Token (IA), Janela de contexto, Temperatura (LLM), Alucinação (IA), RAG (Retrieval-Augmented Generation), Few-shot e Prompt Injection.
- Aula 07 (16/12/2026, IA aplicada a QE, parte 2) registrada como próxima aula.

### Changed
- Flashcards da Aula 05 (`a05-f-*`): frente dos 30 cartões reescrita em formato de pergunta ativa, alinhando ao padrão das Aulas 01, 02, 04 e 06.

## [0.9.0] - 2026-12-15

### Added
- Trilhas nos minigames: cada dia de aula é uma trilha com 10 fases, escolhida num mapa dentro do próprio jogo (KaRoop, Tepow Ran e Forca). Fases de 10 perguntas no KaRoop, 10 portas no Tepow Ran e 5 palavras na Forca; passa com 80% de acerto, ganha de 1 a 3 estrelas e libera a fase seguinte.
- Zerar e platinar: zerar é passar nas 10 fases de um dia; as fases extras (o resto do conteúdo do dia) liberam depois disso, e passar em todas platina o dia. Selos 🏆 e 💎 no mapa e na central de minigames.
- Maratona: o formato clássico de cada jogo, com todas as aulas misturadas; é o único modo que conta para recorde e ranking da turma.
- Tepow Ran em fase: 3 vidas; porta errada ou caixa tiram uma vida, e a fase termina na 10ª porta. A porta pulada com a mola volta para o fim da fila.
- Supergame: tabuleiro de 40 casas com dado e 10 desafios (fases dos três minigames, do Dia 1 até a Release final, que mistura todos os dias), com casas de café, pipeline verde, deploy na sexta, code review, bug em produção e hotfix. Progresso salvo no aparelho.
- Forca: 146 palavras novas (50 por dia), tiradas dos conceitos e das seções de cada aula, com três dicas cada.
- Tutorial do Bruno (testando APIs com a GoRest, 15 capítulos) no topo da Academia QE, disponível offline, com a collection pronta para baixar.

### Changed
- O filtro de aula do KaRoop deu lugar ao mapa de trilhas.

## [0.8.2] - 2026-12-15

### Added
- Aula 05 da Academia QE (14/12/2026), segunda do módulo de testes de API: documentação com Swagger (o que tem e o que não tem), o que testar numa API (contrato, funcionalidade, integração, segurança e performance), contrato × teste integrado, pré-requisitos do teste manual, massa de dados (válida, para erro, quem cria), token como pré-condição, as cinco verificações do corpo da resposta, o Bruno por dentro (collection, abas da requisição, escopos de variável, collection × environment, Network, Generate Code e importação de cURL, Runner, Git e exportação), a prática com o GoRest (token, v2 × v3 com UUID, criação, 409, diagnóstico de 401, PATCH, GET, DELETE e o 404 de confirmação), o quiz e as orientações de entrega do desafio final de API (sem a resolução). São 14 seções, 37 conceitos com conexão ao CTFL v4.0.1 (seção e página), 49 perguntas, 17 exemplos, 8 ferramentas, 6 exercícios e 10 competências.
- 34 questões objetivas (`aq181` a `aq210` e as difíceis `xq22` a `xq25`), 123 afirmações de verdadeiro ou falso (`vf577` a `vf699`) e 30 flashcards da Aula 05 em `data/review.json`, com a posição da resposta certa variada e a certa nunca como a alternativa mais longa.
- 15 palavras da Aula 05 na Forca (`f90` a `f104`): Swagger, contrato, massa de dados, collection, environment, Runner, cURL, Bearer e outras.
- Glossário: Collection, Environment, cURL, Bearer Token, Collection Runner, Post-response Script e Rate Limit.
- Aula 06 (15/12/2026, IA aplicada a QE) registrada como próxima aula.

## [0.8.1] - 2026-12-12

### Added
- Aula 04 da Academia QE (11/12/2026), primeira do módulo de testes de API: o que é uma API, síncronas e assíncronas, por que as APIs importam, onde ficam na arquitetura, tipos (públicas, privadas, de parceiros e compostas), REST × SOAP, partes do endpoint, métodos HTTP, request e response, códigos de status, tipos de autenticação, os dois quizzes de revisão e a preparação para a prática com o Bruno. São 13 seções, 42 conceitos com conexão ao CTFL v4.0.1 (seção e página), 48 perguntas, 18 exemplos, 10 ferramentas, 6 exercícios e 10 competências.
- 34 questões objetivas (`aq151` a `aq180` e as difíceis `xq18` a `xq21`), 120 afirmações de verdadeiro ou falso (`vf457` a `vf576`) e 30 flashcards da Aula 04 em `data/review.json`, com a posição da resposta certa variada e a certa nunca como a alternativa mais longa.
- 15 palavras da Aula 04 na Forca (`f75` a `f89`): endpoint, payload, cabeçalho, token, Swagger, síncrona, assíncrona, status code e outras.
- Glossário: SOAP, JSON, XML, HTTP status code, Header, Token de acesso, API key, Swagger / OpenAPI e UUID.
- Aula 05 (14/12/2026, testes de API: documentação, prática e desafio) registrada como próxima aula.
- Tamanho do texto: nova lupa na barra do alto, ao lado do alto-falante (e em "Mais", no celular). Ela abre A menor, a porcentagem e A maior, de 80% a 200%, de 10 em 10; um toque na porcentagem volta a 100%. Aumenta só o texto do conteúdo (parágrafos, listas, tabelas e código); os títulos crescem pouco (um quarto do aumento) e menus, abas e botões da barra ficam do mesmo tamanho. A escolha fica salva no aparelho e não afeta os PDFs.

### Changed
- Leitura em voz alta: no computador, o botão flutuante fica à direita do bloco de texto, com a setinha apontando para ele, e não mais no canto da tela (vai para o canto só quando falta espaço). No celular, continua no canto.
- O botão flutuante entra com uma animação de mola quando a leitura é ligada na barra e sai com outra quando é desligada (sem animação para quem pede movimento reduzido).

### Changed
- Tepow Ran: a porta só se decide quando o corredor encosta nela (antes ela abria um pouco antes, e dava para ver e trocar de faixa). Na certa, ele bate e a porta gira na dobradiça, com um passo de mola; na errada, ele bate de cara, a porta treme e ele cai para trás.
- Tepow Ran: mais moedas douradas, agora com perguntas de alternativas de todas as aulas (antes eram só as difíceis), em média uma a cada 3 portas. A moeda fica mais baixa: para evitá-la, pule por cima ou troque de faixa.
- Tepow Ran: acertar a moeda deixa escolher entre correr +100 m (com os pontos) ou ganhar uma mola (até 3). A mola fica no canto de baixo, à esquerda (tecla E ou ↓ no PC): a plataforma amarela surge 2 m à frente, o corredor pula nela, a mola amassa e o lança para o céu; uns 2 s depois ele cai e segue correndo. Perto da porta, ele passa por cima sem responder (não pontua nem quebra a sequência); longe, só pula e a mola é gasta à toa. Na primeira mola aparece um tutorial com uma cena animada.

### Fixed
- Tepow Ran: a porta voltava a demorar demais. O tempo até a porta era calculado a partir da afirmação mais curta do banco, e as afirmações curtas novas (3 palavras) deixaram todas as portas quase 70% mais lentas (12 palavras levavam 24 s). Agora o tempo é fixo, de 1,2 s por palavra, com mínimo de 6 s (5 palavras = 6 s; 12 = 14,4 s; 18 = 21,6 s), como na 0.7.7, e não muda quando entram questões novas.

## [0.8.0] - 2026-12-11

### Added
- Leitura em voz alta, com a voz do próprio aparelho (sem servidor, funciona offline). O alto-falante na barra do alto (e em "Mais", no celular) liga um botão flutuante:
  - Um toque lê a página a partir do texto que está na tela, só com a frase da vez em destaque.
  - Arrastar o botão marca um trecho com marca-texto: uma régua tracejada sai da ponta do botão; parar meio segundo sobre uma palavra fixa o início e arrastar para cima ou para baixo define o fim. Perto das bordas a página rola sozinha. Um toque lê o trecho marcado.
  - Também lê um texto selecionado do jeito normal (alternativa ao arraste, para teclado e mouse).
  - Durante a leitura: pausar e continuar no próprio botão, velocidade (0,75× a 1,5×, lembrada no aparelho) e parar (botão × ou Esc). A tela acompanha a frase lida.
  - A marcação some com um toque fora, uma tecla, troca de página ou 10 s sem mexer; rolar a página não apaga.
  - Blocos de código são anunciados como "bloco de código"; tabelas são lidas linha por linha, com o nome de cada coluna; selos, botões, menus e respostas escondidas ficam de fora.
  - O recurso só aparece onde o navegador tem voz em português. Nos navegadores sem a API de destaque de texto, o marca-texto é desenhado por cima do texto.
- Ajuda: como ouvir o texto em voz alta.

## [0.7.8] - 2026-12-11

### Added
- Aula 03 da Academia QE (10/12/2026): abertura de bugs e evidências, bug × melhoria, ferramentas de gestão (Jira, Azure DevOps, ALM Octane, Trello, ClickUp/Asana), transparência, rastreabilidade, status report e dashboard, BDD e suas quatro fases (descoberta, definição, formalização e entrega), BDD × Gherkin × Cucumber, escrita de cenários em Gherkin, quiz de revisão, prática guiada e o desafio de BDD da semana. São 13 seções, 37 conceitos com conexão ao CTFL v4.0.1 (seção e página), 43 perguntas, 17 exemplos, 13 ferramentas, 6 exercícios e 10 competências.
- 34 questões objetivas (`aq121` a `aq150` e as difíceis `xq14` a `xq17`), 107 afirmações de verdadeiro ou falso (`vf350` a `vf456`) e 30 flashcards da Aula 03 em `data/review.json`, com a posição da resposta certa variada e a certa nunca como a alternativa mais longa.
- 15 palavras da Aula 03 na Forca (`f60` a `f74`): Gherkin, Cucumber, as quatro fases do BDD, Kanban, rastreabilidade e outras.
- Glossário: Cucumber, Kanban, Dashboard, KPI e Curva S.
- Aula 04 (11/12/2026, testes de API) registrada como próxima aula.

## [0.7.7] - 2026-12-10

### Changed
- Tepow Ran: mais tempo para ler. A afirmação mais curta do banco (5 palavras) leva 6 s até a porta (20% a mais que antes) e as outras, proporcional ao número de palavras (1,2 s por palavra: 12 palavras, 14,4 s; 18 palavras, 21,6 s).
- Minigames com tela fixa: a área do jogo não rola mais, em tela cheia ou não. Cada tela (introdução, pergunta, resultado, pausa, pergunta bônus) é reduzida o necessário para caber no espaço disponível e se ajusta quando a janela muda. Só volta a rolar em espaços atípicos, como tela dividida, quando precisaria encolher abaixo de 55%.
- Celular deitado: introdução e resultado dos jogos em duas colunas. Em telas baixas, depois de responder no KaRoop, ficam só a alternativa certa e a escolhida, para a explicação caber.
- Acervo dos alunos: o material mais recente (a última linha da planilha) fica no topo; o mais antigo, no fim.

## [0.7.6] - 2026-12-10

### Changed
- Acervo dos alunos: o tipo de cada material vem da nova coluna da planilha (entre "Conteúdo" e "Descrição"). A coluna é achada pelo cabeçalho ("Tipo", "Categoria" ou "Formato") ou, com o cabeçalho vazio, pelos valores. Sem tipo preenchido, vale o que o endereço do link indica.
- Novos tipos: Doc (azul-petróleo #0E7490) e Spotify (verde #1A7F37). Drive passa a cinza-azulado (#4F5D75); um tipo desconhecido aparece com o próprio nome em cinza (#6B6B7B).
- Leitura da planilha pede explicitamente uma linha de cabeçalho (`headers=1`), para a primeira linha nunca ser confundida com material.

## [0.7.5] - 2026-12-10

### Changed
- Acervo dos alunos: a tag e a faixa de "Site" passam a ser amarelo-dourado (#E3A008, texto escuro); no tema escuro, a faixa é #F2C14E.

## [0.7.4] - 2026-12-10

### Added
- Início: terceira linha no painel de progresso, "Acervo dos alunos", com o material mais recente da planilha (a última linha preenchida), a tag do tipo, quem compartilhou e o total de materiais. Mostra "Novo" até a pessoa abrir o Acervo. A planilha é conferida em segundo plano, no máximo a cada 10 minutos.

## [0.7.3] - 2026-12-10

### Changed
- Acervo dos alunos: o filtro passa a ser por tipo (YouTube, PDF, Quizlet, Notion, Drive, Site), com a quantidade de cada um; a busca também encontra pelo nome do tipo.

## [0.7.2] - 2026-12-10

### Added
- Acervo dos alunos: cada material mostra a tag do tipo (Site, PDF, YouTube, Quizlet, Notion ou Drive), descoberta pelo endereço do link, e a faixa do cartão ganha a cor dessa tag. "Abrir material" também diz o tipo para o leitor de tela.

## [0.7.1] - 2026-12-10

### Added
- Minigames: opção "Sem tempo (treino)" no KaRoop e na Forca, para jogar no próprio ritmo. A partida não conta para recorde nem ranking.
- Acervo dos alunos: cada material ganha uma faixa de cor no alto do cartão (oito tons em ciclo).

### Fixed
- Acessibilidade (revisão WCAG 2.2 com axe-core e checagens manuais):
  - Flashcards: o leitor de tela lê a pergunta (antes ouvia só "Virar cartão"); a resposta fica fora da leitura até o cartão virar e é anunciada ao virar.
  - Abas da aula, do Guia e da prática: viraram navegação por links (ou botões de alternar), com a parte ativa marcada; antes se anunciavam como abas sem funcionar como abas.
  - Busca, marca e barras de progresso do início: o nome lido em voz alta começa pelo texto que aparece na tela (quem usa comando de voz consegue acionar); a busca anuncia o atalho Ctrl+K.
  - Títulos sem pular nível (h1 → h2) nas perguntas da aula, na prática, na Ajuda e nos 15 módulos do Guia. Nos módulos, só a tela muda; o PDF da apostila continua igual.
  - Título da página nos minigames (antes ficava "Início") e com a parte da aula ou do Guia ("Caderno · Aula…", "Trilhas · Guia QA…").
  - Regiões com nome: menu lateral, índice do módulo, cada tabela e cada bloco de código.
  - "Concluído" nos módulos do Guia com um único rótulo (havia um rótulo dentro do outro).
  - Ao trocar de parte na mesma aula ou no Guia, o foco do teclado fica na barra de partes.
  - Acervo: "Abrir material" diz qual material é e que abre em nova aba.
  - Linhas dos flashcards (0.7.0) agora são uma lista válida.
- Celular: barra do alto voltou a ter 10 px nas laterais (a 0.7.0 tinha aumentado para 18 px).

## [0.7.0] - 2026-12-10

### Added
- Atualização automática: o app confere se há versão nova ao abrir, ao voltar para a aba, ao reconectar e a cada 15 minutos, e aplica sozinho num momento seguro (logo ao abrir, na troca de tela ou com a aba em segundo plano). Nunca durante um minigame, um diálogo aberto ou um texto sendo digitado.
- "Forçar atualização": no menu lateral ("Atualizar"), no menu "Mais" do celular, em "Sobre o aplicativo" e em Meu estudo › arquivos offline. Busca a versão publicada direto do servidor e mantém progresso, favoritos e anotações.
- Início: aviso "Aula NN disponível!" com a aula mais recente, barras de progresso da Academia QE e do Guia QA e uma barra dividida Revisão | Minigames com o resumo de cada lado.
- Tabelas de 3 ou mais colunas viram cartões em telas de até 480 px, com o nome da coluna antes de cada valor.
- `docs/DESIGN.md`: regras de cor, tipografia, componentes, layout, movimento e proibições.

### Changed
- Paleta menos saturada e com mais contraste: Academia #6E45C2, Guia #2F5FD0, Acervo #1D6F68. Um roxo só no app.
- Sombras neutras no lugar dos brilhos coloridos (botão principal, quadrados de ambiente, botão de minigames).
- Botão de minigames sem gradiente animado em loop: o movimento acontece só ao passar o mouse.
- Leitura: corpo de 16 px em todas as telas; parágrafos de abertura e descrições das aulas com no máximo 62 caracteres por linha; textos longos em cinza escuro (cinza claro só em datas e contagens); cabeçalhos de tabela em 13,5 px, sem caixa alta.
- Algarismos vêm da Bricolage Grotesque: a Atkinson desenha o zero cortado, que em datas lia como "Ø".
- Início: os três passos de boas-vindas viraram lista numerada; "Para hoje" ficou com pontos para reforçar e próxima aula.
- Flashcards: as três formas de estudar viraram linhas de uma lista com ícone.
- Celular: o menu de baixo some ao rolar para baixo, como a barra do alto; rótulos do menu em 12 px; busca mostra "Buscar" abaixo de 430 px; o chip de ambiente sai da barra do alto; aba "Exemplos e ferramentas" passa a "Exemplos".
- CSS organizado em camadas (`@layer base, tokens, components, games, mobile, print`), com tokens de espaço (4 a 64 px) e três raios de borda (10, 14 e 22 px).

### Fixed
- Tema escuro: o cartão do início ficava cinza médio com texto branco (contraste 3,6:1).
- Caderno da aula no celular: o botão "Seções do caderno" ficava 60 px abaixo das abas quando a barra do alto sumia, cobrindo linhas do texto.
- Trilha de seções do início com 14 links de 18 × 12 px: virou só indicador; no topo da aula, no celular, também.
- iPhone deitado com o app instalado: conteúdo sob o recorte da câmera (áreas seguras laterais).

## [0.6.3] - 2026-12-10

### Changed
- Início: os três ambientes viraram botões quadrados no alto da tela, antes da saudação, cada um com sua cor e ícone. A descrição aparece ao passar o mouse; no toque, o primeiro toque mostra a descrição e o segundo abre o ambiente.
- "Material dos alunos" passa a se chamar "Acervo dos alunos".
- Flashcards: além da revisão do dia, dá para sortear todos os cartões em ordem aleatória como exercício e ver a lista completa por aula, com filtro, "Mostrar todas as respostas" e "Sortear estes". No sorteio, "Errei" devolve o cartão para o fim da fila.
- Tepow Ran: os obstáculos agora são caixas de madeira com volume, e o bônus raro é uma moeda dourada girando com "?" amarelo.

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
