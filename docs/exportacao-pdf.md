# Exportação em PDF e "Minha apostila"

## Tecnologia escolhida: CSS de impressão + `window.print()`

| Opção | Avaliação |
|---|---|
| CSS Print / Paged Media + `window.print()` | **Escolhida.** Zero dependências, offline, texto selecionável e pesquisável, links preservados, mesma fonte de conteúdo da tela. O Chrome e o Edge suportam cabeçalho/rodapé e numeração via `@page` (margin boxes). |
| Paged.js | Daria sumário com número de página e notas de rodapé, mas acrescenta cerca de 300 KB e um passo de paginação lento em celular. Fica como evolução. |
| jsPDF / pdfmake | Geram arquivo para download direto, mas exigem reimplementar o layout em código e perdem a fidelidade das tabelas e diagramas. |

Por isso o botão se chama **"Imprimir / Salvar PDF"**: o PDF sai do diálogo de impressão do navegador, e o nome sugerido do arquivo vem do título do documento.

## Arquitetura (`src/export.mjs` + `assets/print.css`)

- `resolveItem({kind, id})` resolve o conteúdo atual. Qualquer módulo em `data/guia/index.json` e qualquer aula em `content-index.json` já ficam elegíveis.
- `chapter()` monta o capítulo a partir dos mesmos JSON da tela. Abas viram seções, `<details>` são expandidos, simuladores viram texto com link, exercícios ganham linhas para resposta no caderno, gabarito é opcional e blocos de código são preservados.
- `printDoc()` monta capa e sumário (apostila), aplica `@page` (A4 ou Carta, rodapé com título e "Página X de Y") e chama `window.print()`.
- Os metadados de cada capítulo incluem ambiente, número, versão do app, versão do conteúdo, data de atualização, horário de geração (America/Recife e UTC) e URL de origem.
- Nomes dos arquivos: `guia-qa-cap05-artefatos-de-teste-test-scenario-v0.5.0.pdf`, `academia-qe-aula01-fundamentos-de-testes-v0.5.0.pdf` e `apostila-<título>-v0.5.0.pdf`.

## Modalidades e opções

| Modalidade | Conteúdo |
|---|---|
| Capítulo completo | Tudo, incluindo diagramas, tabelas, exercícios e referências |
| Resumo para revisão | Só o resumo editorial (`summary` do módulo; para aulas, mapa da aula e conceitos essenciais). Não aparece para módulos sem resumo editorial |
| Caderno de estudos | Conteúdo, exercícios com linhas para resposta, questões de revisão, espaços para anotação; gabarito opcional |

Opções: exercícios, gabarito, referências, espaços para anotações, impressão econômica, A4 ou Carta (A4 por padrão). As anotações pessoais do estudante não são exportadas.

## Minha apostila (`#apostila`)

Seleção múltipla com filtro, seleção por categoria, reordenação (subir/descer), título, modalidade e opções. A seleção fica salva no `localStorage` e é reaproveitada na próxima visita. Usa os mesmos `resolveItem`, `chapter` e `printDoc`. Cada capítulo leva a cor do seu ambiente.

## Limitações conhecidas

- O sumário da apostila não traz número de página; precisaria de Paged.js.
- Firefox e Safari não implementam margin boxes do `@page`: o PDF sai sem rodapé e sem "Página X de Y". O conteúdo fica completo.
- Não houve teste em iOS e Android reais. No iOS, "Salvar PDF" fica em Compartilhar › Imprimir.

## Como testar

`python3 tools/smoke.py` gera PDFs de capítulo curto (módulo 00), médio (05, nas três modalidades), extenso (02), da Aula 01 e de uma apostila com três capítulos. Depois confere texto pesquisável, numeração, ausência da interface do app e conteúdos esperados, e salva miniaturas das primeiras páginas para inspeção visual.
