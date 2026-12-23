# Minigames (KaRoop, Tepow Ran, Forca e Supergame)

Ficam em `#minigames`, com o botão colorido "Minigames" no topo do Revisar. Todos usam as perguntas do Quiz e do Revisar, gravam as tentativas no progresso de estudo (os erros entram em "Meus erros") e terminam numa tela de pontuação com compartilhamento e ranking da turma (ver `docs/ranking-minigames.md`).

| Jogo | Regras | Pontuação |
|---|---|---|
| **KaRoop** | Maratona: 5 perguntas (múltipla escolha e V/F), 30 s cada; no máximo 2 difíceis e 3 médias por rodada; explicação depois de cada resposta | Acerto: de 1.000 (instantâneo) a 500 (no limite), mais bônus de sequência de 100 por acerto seguido (até 300). Erro ou tempo esgotado: 0 |
| **Tepow Ran** | Corrida com portas V e F decididas no contato (a certa gira na dobradiça; na errada o corredor bate e cai para trás); caixas de madeira para pular; moedas douradas com “?” (em ciclos alternados, em média uma a cada 3 portas) com pergunta de alternativas, que podem ser pegas no chão ou evitadas pulando ou trocando de faixa. Acertou a moeda: escolhe +100 m ou uma mola (até 3). A mola (canto de baixo, à esquerda, ou tecla E/↓) lança o corredor por cima da próxima porta se usada perto dela; longe, é gasta à toa. Tutorial na primeira mola | 10 por metro, 250 por porta certa + 50 por acerto seguido. Moeda: +100 m e +1.000 ou uma mola; errou, −100 m e −1.000 (nunca abaixo de zero). Porta pulada com a mola não pontua nem quebra a sequência. Errar a porta encerra a corrida, mostrando a explicação |
| **Forca** | 5 palavras das aulas, 3 dicas, 6 erros por palavra; 45 s por tentativa (tempo esgotado = erro); uma ajuda por palavra | Cada palavra começa com 1.000: −120 por erro, −2 por segundo, −50 por dica extra, −50 por letra eliminada, −100 pela ajuda. Perder a palavra vale 0 |

## Trilhas, fases e Maratona (0.9.0)

Cada jogo abre num **mapa de trilhas** (`src/games/trails.mjs`), não mais numa tela de regras. Há uma trilha por dia de aula (Dia 1, Dia 2…, a partir de `S.lessons`) e a **Maratona**.

| | KaRoop | Tepow Ran | Forca |
|---|---|---|---|
| Itens por fase | 10 perguntas (até 5 alternativas, V/F incluído) | 10 portas (afirmações V/F) | 5 palavras |
| Para passar | 8 de 10 | 8 de 10, com 3 vidas | 4 de 5 |
| Fonte | `review.json` do dia | `review.json` do dia (`kind` V/F); moedas com perguntas de alternativas do mesmo dia, fora da contagem | `minigames.json` do dia (50 por dia) |

- **Fases fixas:** os itens do dia são embaralhados com semente (jogo + dia) e cortados em fases; uma sobra menor que meia fase entra na fase anterior. As 10 primeiras são as principais; o resto vira fases extras. Dentro de cada grupo, as fases ficam da mais leve para a mais pesada (média do campo `difficulty`). Se o banco de um dia mudar, a divisão muda junto.
- **Liberação e estrelas:** passar libera a fase seguinte; 3 estrelas com 100%, 2 com um erro, 1 no mínimo para passar.
- **Zerar e platinar:** zerar é passar nas 10 principais, o que libera as extras; platinar é passar em todas as fases do dia (todo o conteúdo do dia naquele jogo).
- **Tepow Ran em fase:** porta errada ou caixa tiram uma vida e o corredor recua; sem vidas, a fase acaba. A porta pulada com a mola volta para o fim da fila.
- **Maratona:** o formato clássico (KaRoop com 5 perguntas, Tepow Ran sem fim, Forca com 5 palavras), com todas as aulas. Só ela grava recorde e envia ao ranking.
- **Progresso:** `localStorage` `guia-qa-mg-trilhas` = `{jogo: {lesson_id: {fase: {s: estrelas, b: melhor}}}}`; última trilha aberta em `guia-qa-mg-trilha-atual`.

## Supergame (0.9.0)

`#minigames/supergame` (`src/games/supergame.mjs`). Tabuleiro de 40 casas em serpentina (8 × 5), um dado e 10 desafios nas casas 4, 8, …, 36 e 39. Os desafios alternam KaRoop, Forca e Tepow Ran e seguem os dias em ordem; o 10º (Release) é um KaRoop com perguntas de todos os dias. Desafio é parada obrigatória: o peão para nele mesmo que o dado dê mais, e ninguém volta para antes de um desafio vencido.

Casas especiais: café (joga de novo sem gastar jogada), pipeline verde (+2), deploy na sexta (−3), code review (guarda uma "segunda opinião" para jogar o dado de novo, até 3), bug em produção (pergunta: +1 ou −2) e hotfix (pergunta difícil: vai direto ao próximo desafio).

Como o desafio usa o jogo de verdade: o tabuleiro grava o desafio pendente em `guia-qa-supergame` (`pending: {i, game, lesson, ids}`) e abre `#minigames/<jogo>/supergame`. O jogo lê o pendente, pula o mapa, joga aqueles itens e grava o resultado (`pending.result`); o botão "Voltar ao tabuleiro" devolve para o Supergame, que aplica o resultado. Perdeu, tenta de novo com outros itens. Recorde (menos jogadas) em `guia-qa-supergame-recorde`.

## Acabamento (0.6.1)

- **Visual de jogo comum aos três:** botões com degrau que afundam ao toque, placar dourado, pergunta em cartão branco, fundo com padrão em movimento lento (`assets/games.css`, seção "Kit visual de jogo").
- **Resposta a cada ação** (`src/games/juice.mjs`): pontos que voam até o placar, placar que rola, faíscas no acerto, tremor do palco no erro (o HUD nunca treme). O tremor pode ser desligado em "Tremor da tela" na tela inicial de cada jogo e some com "reduzir movimento".
- **Resultado com 0 a 3 estrelas:** KaRoop e Forca pela fração de acertos (5 de 5 = 3, 3 ou 4 = 2, 1 ou 2 = 1); Tepow Ran pelas portas certas (12 ou mais = 3, 8 a 11 = 2, 3 a 7 = 1).
- **KaRoop no celular em pé:** pergunta no meio e alternativas embaixo, perto do polegar; cronômetro em anel.
- **Tepow Ran:** distância e pontos na barra do alto; a dica de controle some depois que a pessoa troca de pista e pula; poeira, inclinação na troca de pista e amortecimento no pouso.
- **Forca:** letras em peças que viram ao serem reveladas; o mascote pula no acerto e se assusta no erro; cada pose começa pela peça que segura na forca.
- **Sons:** ver `docs/AUDIO.md`. **Arte:** ver `docs/ART.md`.

## Conteúdo

- `data/review.json`: todas as questões. Campo `difficulty` (1 fácil, 2 média, 3 difícil) e `kind: "vf"` para as afirmações de verdadeiro ou falso (aparecem também no Quiz, no modo "Verdadeiro ou falso").
- `data/minigames.json`: palavras da forca (`palavra`, `tema`, três `dicas` em ordem crescente) e `ranking_endpoint`.
- O boneco da forca é o mascote do projeto Sala de Estudo (mesmo autor), recolorido em roxo; poses em `src/games/forca-poses.mjs`.
- `assets/vendor/gsap.min.js`: GSAP 3.13 (licença gratuita da GreenSock), guardada no site para funcionar offline.

## Celular

- Os jogos ocupam a tela inteira e escondem a navegação do site; há botão de tela cheia (Android e PC; no iPhone, instalar o site na tela inicial abre sem barras).
- A Forca pede o celular na horizontal (no Android, a tela cheia tenta travar a orientação).
- Tepow Ran: deslizar para os lados troca de porta e para cima pula; tocar em cada metade da tela também troca de lado.
- Som desligado por padrão; as animações funcionam sempre, mesmo com "reduzir movimento" ligado no aparelho.
