# Relatório da versão 0.5.0 — reestruturação do Guia Academia QE

Data: 09/12/2026. Base: commit `5900812` (publicado como 7.0.0). Trabalho feito no ramo `reestruturacao`, sem commit nem push; a revisão final fica com o autor.

## 1. Uso das três skills

| Skill pedida | Skill usada | Onde foi aplicada |
|---|---|---|
| Instructional Design | `instructional-design` | Desvios nas questões (posição e tamanho da certa), estrutura do módulo 05 (contexto → definição → relações → exemplos → ferramentas → erros comuns → exercícios → resumo), exercícios de classificação e agrupamento, modalidades "resumo" e "caderno" do PDF, guia de novas aulas (objetivos com verbo de Bloom) |
| Information Architecture | `ux-strategy:information-architecture` (não existe skill com o nome exato; esta é a equivalente instalada) | Inventário, taxonomia em 7 grupos + ferramentas, níveis, pré-requisitos, trilhas, mapa do site com no máximo 3 níveis, wayfinding (ambiente, breadcrumbs, índice da página, anterior/próximo), referências cruzadas Aula ↔ Guia, glossário compartilhado, busca |
| Frontend Design | `frontend-design` | Tokens por ambiente sobre o sistema visual existente (sem template novo), coluna de leitura de 72ch, índice lateral, bottom sheet no celular, template editorial de impressão, conferência por capturas de tela |

Revisão integrada ao final: as três foram reaplicadas na conferência das capturas (desktop, tablet, celular, escuro) e dos PDFs. Resultado: 7 ajustes de layout, de rolagem horizontal no celular e de leitura no PDF.

## 2. Diagnóstico inicial (resumo)

Detalhado no doc do Projeto `claude/diagnostico-fase1.md`. Nota ponderada antes: **5,7**. Principais problemas encontrados:
- Guia QA fora do app (`legacy.html`, outro visual).
- Conteúdo duplicado entre `legacy.html` e `catalog.json`.
- `sw.js` editado à mão.
- Três números de versão diferentes.
- Vícios nas questões objetivas.
- Data de aula escrita no código.
- Arquivos órfãos.

## 3. Inventário de conteúdo (depois)

| Conteúdo | Quantidade | Fonte |
|---|---|---|
| Aulas | 1 (Aula 01: 12 seções, 39 conceitos, 46 perguntas, 18 exemplos, 7 exercícios) | `data/aula-01.json` |
| Módulos do Guia no app | 15 | `data/guia/*.json` |
| Ferramentas do Guia | 6 (glossário no app; 5 no Guia clássico) | `classico.html`, `#glossario` |
| Termos do glossário | 128 (+ Test Procedure; Test Suite revisado) | `data/glossary.json` |
| Questões objetivas | 36 (33 reequilibradas + 3 novas de Test Suite) | `data/review.json` |
| Flashcards | 43 (39 + 4 novos de Test Suite) | `data/review.json` |
| Material dos alunos | 0 (estrutura e regras prontas) | `content-index.json` |

## 4. Proposta pedagógica aplicada

- **Progressão:** níveis e pré-requisitos por módulo e trilhas sem bloqueio. A ordem segue do conceito (01) para técnica (04), artefato (05), gestão (06) e aplicação (12).
- **Prática de recuperação e revisão espaçada:** os flashcards novos entram na revisão espaçada existente. As questões deixaram de ter padrão previsível: a alternativa certa aparece 7 vezes em cada posição, e nunca é a única mais longa (antes, era a B em 64% das questões e a mais longa em 71%).
- **Exemplos resolvidos e aprendizagem por problema:** projeto Pix completo (plano, cenários, casos, RTM e suítes), case integrado e simuladores (valor-limite, risco, API).
- **Rastreabilidade do que foi ministrado:** os selos Aula, Complemento e ISTQB continuam valendo. O módulo 05 separa o que a Aula 01 apresentou do complemento (definição do CTFL).
- **Não aplicado de propósito:** gamificação nova. Os mecanismos de revisão que já existiam bastam.

## 5. Inclusão de Test Suite

- **Título:** "05 · Artefatos de teste: Test Scenario, Test Case, Test Suite e Test Plan". Sem a observação do instrutor nem o nome dele, por decisão do autor.
- **Definição de referência:** ISTQB CTFL v4.0.1 em inglês (§1.4.1: casos → procedimentos → suítes; §5.1.5: suítes no cronograma de execução). Tradução "suíte de testes", com a nota de que o syllabus em português (BSTQB) usa "conjunto de testes". Antes, o módulo usava os dois nomes sem explicar a diferença.
- **Conteúdo:**
  - finalidade;
  - mapa de relações (com o aviso de que não é uma hierarquia universal);
  - relação com Plan, Scenario, Case, Script e regressão;
  - critérios de agrupamento (funcionalidade, objetivo, tipo, risco, prioridade);
  - exemplos functional, smoke, regression, API e automated;
  - ferramentas: Azure Test Plans, TestRail, Xray, Zephyr, JUnit 5, TestNG, Selenium e Postman, mais um exemplo de `testng.xml`;
  - manutenção, acompanhamento e erros comuns.
- **Recursos:** tabela comparativa, diagrama de relações, exemplo de suíte, exercício de classificação, exercício de agrupamento, 3 questões, 4 flashcards, resumo para revisão e referências.
- **Propagação:**
  - **Feito:** Guia (título, tabela, mapa integrado), glossário (Test Suite revisado, Test Procedure novo), busca, revisão (questões e cartões), PDFs e apostila, link para o conceito da Aula 01.
  - **Mantido:** a definição da Aula 01, porque é o registro do que foi ministrado.

## 6. Arquivos criados e modificados

- **Criados:**
  - `assets/tokens.css`, `assets/components.css`, `assets/print.css`
  - `src/guide.mjs`, `src/export.mjs`, `src/about.mjs`
  - `data/guia/` (16 arquivos), `data/glossary.json`, `data/build-info.json`, `data/changelog.json`
  - `legacy.html` (redirecionamento)
  - `tools/build.py`, `tools/smoke.py`, `tools/contrast.py`, `tools/sw.template.js`, `tools/migrate_legacy.py`
  - `README.md`, `CHANGELOG.md`, `docs/` (7 arquivos), `.nojekyll`, `.gitignore`
- **Modificados:**
  - `index.html`
  - `src/app.mjs`, `src/lesson.mjs`, `src/store.mjs`, `src/pwa.mjs`, `src/ui.mjs`
  - `data/catalog.json` (agora gerado), `data/content-index.json`, `data/release.json`, `data/review.json`
  - `sw.js` (agora gerado)
- **Renomeado:** `legacy.html` → `classico.html`, só com as ferramentas.
- **Removidos:** `data/qa-report.json`, `src/academy.mjs`, `src/acervo.mjs`, `src/adaptive-ui.mjs`, `src/integration.mjs`.

## 7. Testes executados (`tools/smoke.py`, Chrome via Playwright)

**57 de 57 testes passaram**, cobrindo:
- **Telas:** 15 rotas em desktop, tablet (820×1180), celular (390×844) e celular deitado (844×390), nos modos claro e escuro (o escuro em desktop e celular). Em cada uma: título, ambiente correto e ausência de rolagem horizontal.
- **Console:** nenhum erro.
- **Acessibilidade (axe-core 4, WCAG 2.0/2.1/2.2 A e AA):** zero violações em todas as rotas no modo claro, e no módulo 05 e na Aula 01 no escuro.
- **Módulo 05:** título, definição, exemplos, ferramentas, ausência de atribuição ao instrutor, tradução consistente e índice da página.
- **Navegação:** glossário, Sobre (versão igual à do build-info, data de concepção), busca global e redirecionamentos do `legacy.html`.
- **Guia clássico:** abre sem erros de script.
- **Offline:** cache do build atual; módulo, glossário, aula e case abrem sem rede.
- **PDFs:**
  - módulo 05 completo (10 páginas), resumo (2) e caderno (11);
  - Aula 01 (25), módulo 00 curto (1) e módulo 02 extenso (8);
  - apostila com 3 capítulos (37).
  - Em todos: texto pesquisável, "Página X de Y", nenhum elemento da interface do app e conteúdos esperados.
  - Inspeção visual das primeiras páginas.
- **Contraste dos tokens (`tools/contrast.py`):** 48 de 48 pares passam.

**Não testado:** leitor de tela real, iOS e Android físicos, Firefox e Safari, instalação como app, e atualização entre duas versões publicadas (testada só a ativação do cache do build).

## 8. Antes e depois (0 a 10)

| Critério | Peso | Antes | Depois | Evidência |
|---|---:|---:|---:|---|
| Qualidade pedagógica | 20% | 6,5 | 7,0 | Módulo 05 completo e questões reequilibradas; os outros 14 módulos só foram migrados, sem reescrita |
| Arquitetura da informação | 12% | 5,0 | 7,5 | Guia no app, fonte única, taxonomia, níveis, pré-requisitos, trilhas, breadcrumbs, índice da página, glossário compartilhado |
| Clareza e integridade | 13% | 7,0 | 7,5 | Tradução de Test Suite resolvida; data no código removida |
| UX/UI e identidade | 10% | 6,0 | 7,5 | Um só sistema visual com cores por ambiente; identificação também por nome e ícone |
| Experiência mobile | 10% | 6,5 | 7,5 | Menu "Mais", índice recolhível, tabelas focáveis; testado em 4 tamanhos, sem aparelho real |
| Recursos interativos | 8% | 6,0 | 6,5 | Simuladores portados; organizador de suítes interativo ainda não existe |
| PDF e editorial | 8% | 2,0 | 7,0 | 3 modalidades e apostila; sem número de página no sumário; Firefox/Safari sem rodapé |
| Acessibilidade | 5% | 7,5 | 8,0 | axe sem violações; sem teste com leitor de tela |
| PWA e desempenho | 5% | 7,0 | 8,5 | Service Worker gerado, cache por build, offline testado |
| Versionamento | 4% | 3,0 | 8,5 | Fonte única, build-info, changelog, Sobre |
| Manutenibilidade | 5% | 4,0 | 7,5 | Build, testes, docs; módulos minificados antigos continuam |
| **Total ponderado** | | **5,7** | **7,4** | |

## 9. Critérios de aceite

Atendidos:
- três ambientes distintos, cada um com cor reconhecível;
- design system unificado;
- arquitetura educacional e navegação melhoradas;
- experiência mobile considerada;
- Test Suite integrada;
- versão, concepção e horário do build visíveis, com rastreabilidade;
- versão exibida sem risco de vir de cache antigo;
- exportação em todos os módulos e aulas, com texto pesquisável;
- apostila reaproveitando a exportação;
- offline preservado;
- nenhuma informação confidencial;
- funcionalidades existentes mantidas;
- novos conteúdos entram por JSON.

Parcial: **"contribuição do instrutor contextualizada"**. Por decisão do autor, a observação não aparece; Test Suite entra como artefato.

## 10. Limitações e débitos restantes

1. Cinco ferramentas do v0.5 continuam em `classico.html`: simulado, oficina de artefatos, flashcards antigos, banco de questões e caderno. O glossário antigo também segue lá, com dados próprios no `legacy-2.js`.
2. Os módulos 00–04 e 06–20 foram migrados como estavam. Falta a reescrita pedagógica com objetivos, erros comuns e resumo editorial (só o 05 tem resumo).
3. Sumário da apostila sem número de página (exigiria Paged.js).
4. Os módulos `finalize.mjs`, `release-fixes.mjs`, `storage.mjs`, `study.mjs`, `compat.mjs` e `adaptive.mjs` continuam minificados numa linha.
5. A transcrição da Aula 01 não foi reconferida contra o caderno nesta versão. A Aula 02 ainda não chegou.
6. "Material dos alunos" está sem conteúdo.

## 11. Recomendações

1. Reescrever 2 a 3 módulos por vez no padrão do 05, começando por 04 (técnicas) e 07 (defeitos), que são os mais ligados à Aula 01.
2. Migrar o simulado e o banco de questões para "Revisar", com as mesmas regras de equilíbrio das alternativas.
3. Criar o organizador interativo de suítes e o simulador de severidade × prioridade.
4. Avaliar Paged.js só para a apostila.
5. Rodar `tools/build.py --check` e `tools/smoke.py` em um GitHub Action antes de publicar.
