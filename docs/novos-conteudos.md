# Como incluir conteúdo novo

## Nova aula da Academia QE

1. Revise a transcrição fora do repositório. Remova nomes e dados de clientes, marcações de tempo e trechos brutos; nada de transcrição nem material bruto no repositório.
2. Crie `data/aula-NN.json` seguindo `aula-01.json`: seções com blocos tipados e `origin` (`aula`, `complemento`, `istqb`); conceitos com `guide_section` apontando para o módulo do Guia; perguntas, exemplos, exercícios e competências.
3. Escreva objetivos verificáveis (verbo de Bloom + condição). Evite "entender" e "conhecer".
4. Acrescente a aula em `data/content-index.json` (`lessons`). Se houver aula futura com data confirmada, use `upcoming: [{"n": 3, "date": "AAAA-MM-DD", "title": "..."}]`.
5. Questões objetivas em `data/review.json` com `lesson` e `module`. Varie a posição da alternativa certa e não deixe a certa sempre como a mais longa.
6. `python3 tools/build.py` → `python3 tools/smoke.py`. A aula aparece na Academia, na busca, nos PDFs e na apostila automaticamente.

## Novo módulo do Guia QA

1. Crie `data/guia/<id>.json` com `id`, `number`, `title`, `html`, `updated_at`, e de preferência `summary` (habilita o PDF "Resumo") e `references`.
2. No `html`, use `<h3>` para as seções (eles viram o índice da página), `<table>` com `<thead>`, `<details><summary>Ver resposta</summary>…</details>` para exercícios (vira gabarito no PDF) e `<a class="gloss-term" data-term="N" href="#glossario/N">` para termos do glossário.
3. Registre o módulo em `data/guia/index.json`: grupo, `modules.<id>.level` e `prereq`, e trilhas se fizer sentido.
4. Termo novo no glossário: acrescente ao fim de `data/glossary.json`, sem renumerar os existentes.
5. `python3 tools/build.py` valida módulos, pré-requisitos, JSON e referências, e regenera a busca e o cache offline.
