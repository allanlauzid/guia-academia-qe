# Resumo de Bolso: guia do gerador (e do futuro agente)

Um PDF por aula, **inspirado no formato dos resumos de MC que a turma aprovou** (os originais ficam no Acervo).
Gerado por `python3 tools/gen_resumo_bolso.py NN` a partir de `data/aula-NN.json`. Nunca editar o PDF à mão.

## O que MC analisa (DNA de conteúdo, lido nos 6 originais)

1. **Organiza por assunto, não por minuto da aula.** Junta o que foi falado em momentos diferentes no mesmo tópico (ex.: "Tipos de testes" reúne tudo sobre tipos).
2. **Define antes de explicar.** Cada tópico abre com "**termo:** o que é, em uma frase", na linguagem de quem acabou de aprender.
3. **Separa o que se confunde.** Sempre que há par parecido, vira tabela ou caixa: carga × estresse, 401 × 403, URI × URL × URN, erro × defeito × falha, cascata × ágil, síncrona × assíncrona.
4. **Guarda os exemplos e analogias da aula** ("exemplo da aula:", "sua analogia: bolo"), porque são o que a turma lembra.
5. **Marca a pegadinha e a fala do professor** em caixa amarela ("Observação do professor", "Dica", "Para o QA", "Erro típico").
6. **Pensa em prova e desafio:** tabela "Termo | Resposta direta", "Para revisar rápido" e, quando dá, quiz com gabarito explicado.
7. **Traz o gabarito dos exercícios feitos em aula** numa linha só.
8. **Corta tudo que não ajuda a revisar:** nada de história, referência externa ou parágrafo de contexto. Frases curtas, presente do indicativo, segunda pessoa.
9. **Tamanho fixo pelo uso:** cerca de 3 páginas de conteúdo; quando a aula é grande, faz uma "versão curta".

## Pedido provável (prompt deduzido)

> Faça um resumo em PDF da aula de hoje a partir das minhas anotações e dos slides. Organize em tópicos numerados por assunto. Em cada tópico, use tópicos curtos com o termo em negrito e a definição direta. Use tabelas para comparar o que se confunde (X × Y) e uma tabela "termo / resposta direta" para revisar. Destaque em caixa as pegadinhas e o que o professor reforçou, e mantenha os exemplos e analogias da aula. No fim, "Para revisar rápido" com uns 7 pontos e um quiz de múltipla escolha com gabarito explicado. Linguagem simples, sem enrolação, no máximo umas 3 páginas de conteúdo. A4, títulos roxos, cabeçalho de tabela lilás, caixas amarelas.

O Guia usa esse mesmo pedido, trocando "minhas anotações e os slides" por **o caderno da aula no site** (nunca slides nem material privado), e escreve o conteúdo à mão em `resumos/conteudo/aula-NN.json`. O gerador só monta o PDF.

## Formato do conteúdo curado (`resumos/conteudo/aula-NN.json`)

`titulo`, `ideia` (1 a 2 frases), `blocos` e, no fim, `revisar` (6 a 7 frases) e `frase` ("Em uma frase").
Cada bloco é um destes: `{"h": título do tópico}`, `{"s": subtítulo}`, `{"b": [tópicos]}`, `{"p": frase}`,
`{"t": {"head": [...], "rows": [[...]], "w": [larguras em cm]}}`, `{"x": {"t": título, "x": texto}}` (caixa amarela),
`{"c": {"t": título, "x": código}}`, `{"f": "pyramid" | "bars:sNN", "cap": legenda}` (figuras desenhadas pelo gerador).
Sem o arquivo curado, o gerador cai no modo automático (mais fraco; usar só como rascunho).

## O "DNA" do formato (o que copiar do estilo, não do conteúdo)

- A4 retrato, Helvetica (Courier para código), margens de 2 cm.
- Título "Resumo da Aula N (dd/mm): tema" e um subtítulo curto de uma linha.
- Seções numeradas **em sequência** (1, 2, 3...), na ordem em que a aula aconteceu.
- Listas "**termo:** definição curta"; frases curtas, em segunda pessoa, sem enrolação.
- Tabelas com cabeçalho lilás para comparar (X × Y, termo/resposta, código/significado, etapa/o que acontece).
- Caixas amarelas para o que o QA precisa guardar ("Para o QA", "Ideia central", "Erro típico").
- Fechamento: "Conceitos-chave em uma tela", "Para revisar rápido", quiz com alternativas A a D e gabarito explicado.
- Rodapé com fio, nome do material e "Página N".

## O que é diferente dos originais (de propósito)

- **Cores próprias do Guia** (roxo `#6E45C2`), não o roxo de marca usado nos originais.
- **Nenhum slide**: toda figura é desenhada pelo gerador (pirâmide, barras de custo). Nunca usar imagem, logo, rodapé ou template da Accenture, nem descrever o slide em texto no lugar da figura.
- **Nenhum nome de pessoa** (instrutor, monitor, colega), nenhum e-mail, link interno, PIN, prazo de desafio ou anotação pessoal.
- Origem visível: blocos de complemento levam "(complemento)" ou "Complemento ·"; no quiz, **\*** vermelho marca o que não apareceu em aula.
- Rodapé diz "material independente de estudo, sem vínculo oficial".

## Comparação do piloto (Aula 1) com os originais: o que foi corrigido

| Problema encontrado no 1º piloto | Correção no gerador |
|---|---|
| 10 páginas; os originais de aula parecida têm cerca de 6 | Texto corrido cortado em frases inteiras até ~260 caracteres; definições até ~180 |
| Caixas amarelas em excesso (até 5 por seção) | No máximo 2 por seção, priorizando as de origem "aula"; caixas ISTQB ficam fora |
| Títulos soltos no pé da página | `keepWithNext` nos títulos de seção e subtítulos |
| Numeração começava em 2 (a abertura foi pulada) | Numeração sequencial só das seções impressas |
| Pirâmide cortava o texto da direita | Rótulos com até 60 caracteres e "..." |
| Seção "Revisão ativa" repetia o quiz | Seções de revisão ativa saem; o quiz fica no fim |
| "Conceitos-chave" com 39 linhas (1,5 página) | Até 2 conceitos por seção (~16 a 20 linhas) |
| Faltava o fechamento "Para revisar rápido" | Vem da seção "Síntese" da aula |
| A guarda de privacidade barrou o próprio gerador | Padrões sensíveis escritos sem o texto literal |

## Medida de tamanho (comparação direta com os originais de MC)

| Resumo | Páginas | Palavras de conteúdo (sem o quiz) |
|---|---|---|
| MC Aula 2 | 3 (+3 de quiz) | 1.253 |
| MC Aula 4 | 4 | 1.465 |
| MC Aula 5 | 3 | 645 |
| MC Aula 7 (versão curta) | 3 | 854 |
| Piloto 1 do Guia, Aula 1 | 7 (+2 de quiz) | 3.478 (reprovado: 2,5 a 5 vezes maior) |
| Piloto 2 do Guia, Aula 1 (corte automático) | 3 (+2 de quiz) | 1.106 |
| **Piloto 3 do Guia, Aula 1 (conteúdo curado)** | **3 (+2 de quiz)** | **1.023** |
| **Piloto 3 do Guia, Aula 2 (conteúdo curado)** | **3 (+1 de quiz)** | **1.014** |

**Regra do modo bolso:** cada seção leva **uma** coisa principal (uma tabela curta, uma figura ou até 4 tópicos de uma frase), no máximo um trecho de código de 9 linhas e uma caixa amarela de 1 a 2 frases (até 4 caixas no PDF inteiro). Nada de parágrafo corrido. Meta: **650 a 1.300 palavras de conteúdo, até 3 páginas**, mais o quiz.

Para medir: `pdftotext -layout arquivo.pdf - ` e contar as palavras antes de "Quiz:".

## Checklist do agente (antes de publicar cada PDF)

1. Rodar o gerador e abrir **todas** as páginas renderizadas (ex.: `pdftoppm -r 62`).
2. Medir as palavras de conteúdo e comparar com um original do Acervo: **nunca maior nem mais detalhado que os de MC** (meta de 650 a 1.300 palavras, até 3 páginas, mais o quiz).
3. Conferir: numeração sequencial, nenhum título no pé da página, nenhuma figura cortada, nenhum caractere "?" trocado.
4. Conferir que nada veio de slide (figuras só desenhadas) e que nenhum nome, e-mail ou link interno entrou.
5. Conferir o quiz: uma resposta certa por pergunta, gabarito batendo com a aba Quiz, **\*** onde houver complemento.
6. Rodar `python3 tools/build.py` (valida que o PDF e a capa existem e roda a guarda de privacidade).
7. Abrir a aba "Resumo de Bolso" no desktop (PDF embutido) e no celular (capa + botões).
8. Conferir a entrega: `resumos/index.json` com a aula, o `.zip` com todos os PDFs, a capa e o ícone na página "Resumos de Bolso" (`#bolso`).
9. Conferir os textos fixos: subtítulo "Inspirado no formato dos resumos de MC que a turma aprovou" e rodapé "material independente de estudo, sem vínculo oficial".
10. Os originais do Acervo servem só para medir tamanho e estilo: nunca copiar uma frase.

**Quem faz o quê (pacote de agentes do Laboratório de QA):** o nº 15 escreve o conteúdo e gera o PDF; o nº 14 define o desenho de uma figura nova e o nº 15 implementa a função no gerador; o nº 10 (Quiz) avisa o nº 15 sempre que o quiz de uma aula mudar, para o resumo ser gerado de novo.

## Ideias para próximas versões

- Mais figuras desenhadas por tipo de bloco (fluxo de etapas, comparação lado a lado como diagrama).
- Destacar no texto os termos que caíram no quiz da aula.
