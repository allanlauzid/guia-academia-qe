# Arte dos minigames

## Situação (0.6.1)

| Peça | Hoje | Destino |
| --- | --- | --- |
| Corredor do Tepow Ran | Desenhado em código (`drawPlayer` em `src/games/tepow.mjs`): contorno escuro, faixa dourada, 2 poses de corrida | Folhas P1 a P3 (corrida de 8 quadros, pulo, pouso, batida, comemoração) |
| Portas V/F, caixa de madeira, moeda "?" | Desenhados em código, com placa ✓/✗ sobre a porta | Folha P4 |
| Objetos de cenário (22 temas) | Desenhados em código (`drawProp`) | Folhas P5 e P6 |
| Cartões da central | Ícones em CSS | P7 (Tepow Ran) e P8 (KaRoop); a Forca usa o mascote em SVG |
| Mascote da Forca | SVG do projeto Sala de Estudo, recolorido em roxo (`src/games/forca-poses.mjs`) | Fica como está |

Tudo o que está "desenhado em código" é provisório: funciona e foi revisado, mas não é a arte final.

## Como a arte é feita

- Pedidos para o ChatGPT: `tools/out/arte-tepow-prompts.md` (fora do site; a pasta `tools/out` não é publicada).
- Estilo único para todas as folhas: vetor plano de jogo casual, contorno azul-marinho grosso, uma sombra chapada por cor.
- O corredor é roxo, então as folhas dele usam fundo verde #00FF00 (o fundo magenta padrão apagaria o roxo). As demais usam magenta #FF00FF.
- Recorte: converter o fundo verde para magenta e passar pelo `cut_sheet.py` da skill game-asset-pipeline, com âncora nos pés.
- Formato final: WebP com transparência, qualidade 84 a 90; meta de até 512 KiB por imagem e cerca de 1 MiB no total.

## Registro (preencher quando a arte chegar)

| Arquivo | Origem e tamanho | Final e tamanho | Conferido em |
| --- | --- | --- | --- |
