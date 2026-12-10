# Arquitetura da informação e do código (0.5.0)

## Mapa do site

```
Início (#home)                         ambiente neutro
├── Academia QE (#academy)             roxo · cronológico
│   └── Aula NN (#academy/<aula>)      Visão geral · Caderno · Conceitos · Perguntas · Praticar · Exemplos
├── Guia QA (#guia)                    azul · por tema e nível
│   ├── Por tema / Trilhas / Ferramentas (#guia, #guia-trilhas, #guia-ferramentas)
│   ├── Módulo (#guia/<id>[/<subtítulo>])
│   └── Glossário (#glossario[/<n>])
├── Material dos alunos (#acervo)      verde-petróleo · por aula e categoria
├── Revisar (#review)                  flashcards e quizzes de todos os ambientes
│   └── Minigames (#minigames[/karoop|tepow|forca])  jogos com as perguntas das aulas (docs/minigames.md)
├── Meu estudo (#study) → Minha apostila (#apostila)
├── Ajuda (#help) · Histórico de versões (#changelog) · Sobre o aplicativo (diálogo global)
└── Guia clássico (classico.html)      ferramentas do v0.5 ainda não migradas
```

Profundidade máxima: 3 níveis (ambiente → item → seção). Todo módulo e aula mostra trilha de navegação, nome e ícone do ambiente no cabeçalho, e o próximo passo (pager, próxima seção ou pré-requisito).

## Taxonomia do Guia QA (`data/guia/index.json`)

| Grupo | Módulos |
|---|---|
| Comece aqui | 00 Como estudar |
| Fundamentos | 01 Fundamentos · 02 Ciclo de vida, níveis e tipos · 03 Testes estáticos |
| Técnicas e artefatos | 04 Técnicas de design · 05 Artefatos de teste (inclui Test Suite) · 07 Defeitos |
| Gestão e processos | 06 Gerenciamento, riscos e métricas · 08 Agile, Scrum e BDD |
| API, automação e não funcionais | 09 API e SQL · 10 Automação e CI/CD · 11 Não funcionais e IA |
| Aplicação e revisão | 12 Case integrado · 14 Revisão de última hora |
| Referências | 20 Referências e escopo |
| Ferramentas | 13 Simulado · 15 Oficina · 16 Flashcards · 17 Glossário (no app) · 18 Banco de questões · 19 Caderno |

Níveis: Fundamentos, Iniciante, Intermediário, Aplicação profissional, Revisão, Referência. Pré-requisitos ficam em `modules.<id>.prereq` e aparecem como links no topo do módulo; nada é bloqueado.

## Trilhas

| Trilha | Sequência |
|---|---|
| Quality Engineering (completa) | 00 → 01 → 02 → 03 → 04 → 05 → 07 → 06 → 08 → 09 → 10 → 11 → 12 → 14 |
| Apoio ao ISTQB CTFL | 01 → 02 → 03 → 04 → 06 → 07 |
| Gestão de testes | 05 → 06 → 07 → 12 |
| Prática profissional | 04 → 05 → 09 → 10 → 12 |

## Modelo de conteúdo

- **Aula** (`data/aula-NN.json`): seções com blocos tipados (text, callout, list, steps, defs, compare, code, table, principles, pyramid), conceitos com `guide_section` (liga ao módulo do Guia), perguntas, exemplos, exercícios, competências e origem de cada item (`aula`, `complemento`, `istqb`).
- **Módulo do Guia** (`data/guia/<id>.json`): `html` (conteúdo editorial), `summary` (resumo editorial, usado no PDF "Resumo"), `references`, `updated_at` e `asides` (apartes explicativos).
- **Glossário** (`data/glossary.json`): termo em inglês, tradução, definição e exemplo; os módulos apontam para ele com `a.gloss-term[data-term]`.
- **Questões e flashcards** (`data/review.json`): ligados a `module`, `concept_id` e, se vierem de uma aula, `lesson`.

## Referências cruzadas

- Aula → Guia: cada conceito tem `guide_section`; o módulo mostra "Visto na Academia QE" com links para os conceitos.
- Guia → Aula: o módulo 05 cita como a Aula 01 apresentou a suíte e liga ao conceito.
- Busca global (Ctrl+K): seções, conceitos e perguntas das aulas; módulos, ferramentas e termos do Guia; material dos alunos.

## Código

| Arquivo | Responsabilidade |
|---|---|
| `src/app.mjs` | shell, rotas, ambiente ativo, busca, início, revisar, meu estudo, ajuda |
| `src/lesson.mjs` | Academia e páginas de aula; exporta `block()` (usado pelo PDF) |
| `src/guide.mjs` | Guia QA, módulos, glossário, ferramentas embutidas |
| `src/export.mjs` | exportação PDF (modalidades, opções) e Minha apostila |
| `src/about.mjs` | Sobre o aplicativo e histórico de versões |
| `src/games/*.mjs` | Minigames: central, peças comuns (tela cheia, resultado, compartilhar, ranking), KaRoop, Tepow Ran e Forca |
| `src/pwa.mjs` | instalação, offline, atualização do Service Worker |
| `src/store.mjs`, `study.mjs`, `storage.mjs` | estado e persistência local (IndexedDB) |

## Carregamento rápido na primeira visita (0.6.2)

- `index.html` pede antes (`preload` e `modulepreload`) as fontes, os arquivos de dados e todos os módulos importados de forma estática a partir de `src/app.mjs`. O `tools/build.py` confere essa lista e acusa erro se um módulo novo ficar de fora.
- As linhas de pré-carga das aulas ficam entre os marcadores `<!-- aulas:inicio -->` e `<!-- aulas:fim -->` e são reescritas pelo `tools/build.py` a partir de `data/content-index.json`. Não edite esse trecho à mão.
- O código dos minigames (`src/games/`) só é baixado quando a central é aberta.
