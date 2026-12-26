# Design System: Guia Academia QE

Referência para criar ou mudar telas (por pessoa, por IA ou no Google Stitch). Valores em `assets/app.css` (base), `assets/tokens.css` (cor por ambiente) e `docs/design-system.md` (tabela de contraste).

## 1. Atmosfera
Um caderno de estudo calmo e bem iluminado. Fundo neutro, texto escuro, um destaque de cor por tela, movimento só em resposta a ações.
Densidade 4 (equilibrada), variância 3 (previsível, feita para ler), movimento 3 (CSS discreto).

## 2. Cores e papéis
- Fundo Papel (#F7F7FA): fundo de todas as telas
- Superfície (#FFFFFF): cartões, campos, menus
- Superfície 2 (#F1F0F6): faixas, cabeçalho de tabela, hover
- Tinta (#242331): títulos e texto principal (14,4:1)
- Tinta 2 (#4A4959): parágrafos longos e descrições (8,2:1)
- Cinza Nota (#6A6979): só datas, contagens e rótulos (5,0:1)
- Linha (#E8E8EF): divisórias de 1 px
- Destaque por ambiente (um por tela, saturação abaixo de 65%):
  - Ameixa Academia (#6E45C2), suave #F3EEFB
  - Azul Guia (#2F5FD0), suave #EFF6FF
  - Petróleo Acervo (#1D6F68), suave #F0FDFA
  - Ardósia neutra (#475569) no início, Revisar e Meu estudo
- Funcionais: ok #1F7A55, aviso #8A5A00, erro #B42335, info #245C9E
- Escuro: fundo #14141C, superfície #1E1E29, tinta #ECECF3, barra de destaque #1E1B2E

## 3. Tipografia
- Títulos: Bricolage Grotesque, 600 a 650, tracking -0,02em, h1 38px (31px no celular)
- Texto: Atkinson Hyperlegible Next, 16 px no celular e no computador, entrelinha 1,6
- Algarismos: Bricolage Grotesque (fonte "QE Algarismos"), porque a Atkinson desenha o zero cortado
- Linhas de leitura: 60 a 72 caracteres; aberturas até 62ch
- Metadado: 13,5 px em Cinza Nota, números tabulares
- Mono: ui-monospace só para código e atalhos de teclado
- Nunca abaixo de 12 px, nem em menus

## 4. Componentes
- Botões: raio 10 px, altura 44 px no toque e 42 px no mouse; primário com o destaque e texto branco; secundário com borda Linha; ao pressionar, scale(.97); sem brilho colorido
- Cartões: raio 14 px, borda Linha, sombra neutra; só quando a elevação mostra hierarquia; listas usam divisórias
- Blocos de destaque (ambientes, aviso da aula): raio 22 px; só um bloco saturado por tela
- Campos: rótulo acima, 16 px, foco com anel de 4 px no destaque a 18%
- Tabelas: cabeçalho 13,5 px em Superfície 2; com 3 ou mais colunas, abaixo de 480 px cada linha vira cartão
- Carregamento: esqueletos no formato do conteúdo, nunca spinner
- Vazio: ícone, frase do que fazer e um botão

## 5. Layout
- Espaços de 4 em 4 px: --s-1 4, --s-2 8, --s-3 12, --s-4 16, --s-5 24, --s-6 32, --s-7 40, --s-8 64
- Raios: --radius-sm 10, --radius 14, --radius-lg 22
- 40 px entre seções, 24 px dentro delas
- Conteúdo até 1080 px; texto corrido até 72ch
- Celular: uma coluna, menu de baixo com 5 itens, áreas seguras nos quatro lados
- Fixos no celular: barra do alto e menu de baixo somem ao rolar para baixo

## 6. Movimento
- Curva padrão cubic-bezier(.16,1,.3,1); sem quique nem elástico
- Retorno de toque 140 ms, mudança de estado 180 ms, painel 260 ms, barra de progresso 480 ms; a saída é mais rápida que a entrada
- Só transform e opacity; nada muda de tamanho ao passar o mouse
- Troca de tela: só esmaecer (o menu e a barra do alto não se mexem)
- Caderno: Avançar entra pela direita, Anterior pela esquerda (`.nb-sec.vai` e `.volta`)
- Cascata só em itens de uma mesma lista, 20 ms por item, no máximo 5
- Nada em loop fora dos minigames
- As animações ficam ligadas mesmo com "reduzir movimento" no aparelho (decisão do projeto, `reduced()` em `src/ui.mjs`)

## 7. CSS
- Camadas: `@layer base, tokens, components, games, mobile, print`. Uma camada posterior vence a anterior qualquer que seja a especificidade: regra de celular em `mobile.css` sobrepõe a base sem precisar de seletor mais forte.
- Cor só por token; nenhuma cor de ambiente fixa em componente (exceção: o aviso da aula no início, que é sempre da Academia).

## 8. Proibido
- Gradiente animado ou arco-íris fora dos minigames
- Sombra ou brilho da cor do destaque
- Preto puro ou quase preto em bloco grande no tema claro
- Mais de um bloco saturado por tela (seção 9)
- Texto corrido em Cinza Nota
- Linhas acima de 75 caracteres
- Texto abaixo de 12 px
- Emojis na interface
- Inter ou serifas genéricas
- Alvos de toque abaixo de 24 × 24 px (44 px em botões)

## 9. Uma coisa acesa por tela (0.12.0)
Para quem tem dificuldade de manter o foco em página longa. Substitui as faixas da 0.11.0: com tudo em faixa, nada se destacava. Estilos em `assets/setores.css`, que fica fora de `@layer` de propósito.
- Só um bloco cheio de cor por tela (`.aceso`), e ele é sempre a próxima ação. Botão branco dentro dele
- Tela sem próxima ação clara não tem bloco aceso
- Títulos de tela e de setor em texto, sem fundo. Hierarquia por tamanho (38, 25, 22, 20) e espaço: mais espaço acima do título do que abaixo
- Nada de rotulinho acima do título; data, número e contagem vêm abaixo
- Lista de itens iguais: uma superfície com divisórias, não um cartão por item
- Texto corrido até cerca de 80 caracteres por linha; resumo longo mostra três linhas e um botão para abrir
- Fora da Visão geral, o cabeçalho da aula usa `.curto`: o conteúdo da aba precisa aparecer na primeira tela
- Aulas agrupadas por fase em `FASES` (`src/lesson.mjs`); a cor da fase (`--fase-t`) vai só no título
