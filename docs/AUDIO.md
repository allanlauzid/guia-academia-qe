# Sons dos minigames

## Como funciona

- O som começa **desligado** (o site é usado em aula). Liga no botão de alto-falante da barra ou em "Som" na tela inicial de cada jogo.
- `src/games/common.mjs` (`sfx`) toca os arquivos listados em `data/minigames.json` → `"sons"` (`{"evento": ["assets/audio/arquivo.mp3", ...]}`), sorteando uma das variações e mudando levemente o tom a cada vez. Até 10 sons ao mesmo tempo; o mesmo evento não repete em menos de 40 ms.
- Sem arquivo para um evento, ou enquanto ele carrega, toca um som sintetizado curto (provisório).
- Os arquivos ficam em `assets/audio/`, entram no cache offline pelo `tools/build.py` e devem ter, juntos, cerca de 300 KB.

## Eventos

| Evento | Quando toca | Jogo | Hoje |
| --- | --- | --- | --- |
| click | Botões, ajustes, dicas | todos | sintetizado |
| count / go | Contagem 3-2-1 e largada | todos | sintetizado |
| ok | Acerto (sobe de tom com a sequência) | KaRoop, Forca, bônus | sintetizado |
| streak | Sequência de 2 ou mais acertos | KaRoop | sintetizado |
| err | Erro ou tempo esgotado | KaRoop, bônus | sintetizado |
| tick | Últimos 5 segundos | KaRoop, Forca | sintetizado |
| star | Cada estrela do resultado (tom crescente) | todos | sintetizado |
| win / record | Fim de partida / novo recorde | todos | sintetizado |
| lose | Rodada ou corrida perdida | Forca, Tepow Ran | sintetizado |
| whoosh | Troca de pista | Tepow Ran | sintetizado |
| jump / land | Pulo e pouso | Tepow Ran | sintetizado |
| open / door | Porta certa abrindo / atravessada | Tepow Ran | sintetizado |
| bump | Batida na porta ou no obstáculo | Tepow Ran | sintetizado |
| bonus | Estrela bônus e ajuda escolhida | Tepow Ran, Forca | sintetizado |
| flip | Letra revelada (tom crescente) | Forca | sintetizado |
| piece | Membro do boneco aparecendo | Forca | sintetizado |

## Origem dos arquivos (preencher quando os sons chegarem)

Só sons gratuitos para uso comercial e sem exigência de crédito (CC0 ou licença equivalente): Kenney, Pixabay, Freesound (só CC0), Mixkit.
Processamento: corte de silêncio abaixo de −50 dBFS, fade no fim, mono 44,1 kHz, normalização por som, MP3 64 kb/s.

| Arquivo | Site | Licença | Título e autor | Original | Final |
| --- | --- | --- | --- | --- | --- |

# Leitura em voz alta

- Código: `src/tts.mjs`, carregado só quando a pessoa liga o alto-falante da barra (`mountTTS` em `src/app.mjs`; preferência em `localStorage` → `guia-qa-tts`, velocidade em `guia-qa-tts-rate`). Estilos no fim de `assets/components.css`.
- Voz: Web Speech API (`speechSynthesis`), voz em português do aparelho (prioriza pt-BR e vozes "Natural"/"Online"/Google). O botão some onde não há voz em português.
- O que é lido: o primeiro destes que existir em `main`: `.reader` (caderno da aula), `#guide-body` (módulo do Guia), `.tab-panel`, `.page`. Ficam de fora botões, menus, abas, selos, `p.meta`, `[aria-hidden]` e o conteúdo de `<details>` fechado. `<pre>` vira "Bloco de código."; tabelas são lidas por linha com o nome da coluna.
- Fala em frases curtas (até ~180 caracteres): evita o corte de falas longas do Chrome. Pausar cancela a fala e continuar recomeça a frase (o `pause()` nativo falha no Android).
- Marca-texto: CSS Custom Highlight API (`::highlight(tts-mark)` e `::highlight(tts-now)`); sem ela, retângulos em `.tts-layer`.
- Arraste: a "agulha" fica 14 px à esquerda do botão, na altura do centro; a busca da palavra varre a coluna de texto nessa altura (`caretPositionFromPoint`/`caretRangeFromPoint`). Início do trecho: pausa de 450 ms sobre uma palavra, ou imediato quando o botão já estava fora do canto.
