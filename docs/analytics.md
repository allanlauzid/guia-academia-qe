# Medição de acessos e painel #admin

O guia mede, de forma anônima, como a turma usa o site, e mostra os números numa tela secreta (`#admin`). Nada disso muda o que as pessoas veem. Enquanto `ANALYTICS_URL` estiver vazio, nada é medido nem enviado.

## Como ligar (uma vez, uns 10 minutos)

Os eventos ficam no **Google Planilhas**, pelo mesmo Apps Script do ranking dos minigames. Por que não gravar direto na aba pública: a planilha da turma é editável por quem tem o link, então qualquer colega poderia ler, apagar ou falsificar os números. Por isso:

- os eventos brutos vão para uma **planilha privada** que o próprio script cria no Drive do dono;
- a aba **Analytics** da planilha da turma recebe só o **resumo por dia** (visitas, visitantes, sessões, tempo ativo), sem nomes, páginas ou buscas.

Passo a passo:

1. Abra a planilha da turma > **Extensões > Apps Script**. Se ainda não tiver o ranking instalado, siga antes [ranking-minigames.md](ranking-minigames.md).
2. Substitua o conteúdo de `ranking.gs` pelo de `tools/apps-script/ranking.gs` deste repositório (ele ganhou 1 linha que encaminha a medição). Crie um arquivo novo chamado `analytics` (botão **+ > Script**) e cole `tools/apps-script/analytics.gs`. **Salvar**.
3. Escolha a função **configurarAnalytics** e clique em **Executar**. Autorize se o Google pedir. Ela cria a planilha privada, preenche a aba **Analytics** e liga um gatilho de 1 hora que mantém o resumo em dia. O link da planilha privada aparece no registro de execução.
4. **Implantar > Gerenciar implantações > editar > Nova versão** (ou **Nova implantação > App da Web**, executar como **Eu**, acesso **Qualquer pessoa**) e copie a URL que termina em `/exec`.
5. Cole a URL em `ANALYTICS_URL` (`src/analytics-config.mjs`). `python3 tools/build.py`, commit e push. Pronto.

Para testar, abra o site, navegue um pouco e, em seguida, abra o `#admin`. Na planilha privada, a aba `eventos` ganha uma linha por evento.

## Como abrir o painel

1. Abra `https://allanlauzid.github.io/guia-academia-qe/#admin`. A tela fica em branco.
2. **Segure** o dedo (celular) ou o botão do mouse (computador) por cerca de meio segundo. O campo invisível é habilitado e o teclado normal abre no celular.
3. Digite `000000`. Ao completar, o painel abre sozinho, sem Enter.

Ao recarregar a página, o painel volta a ficar em branco.

### Trocar o código

No editor do Apps Script, execute `trocarCodigo('novo codigo')`. O registro mostra um hash. Cole-o em `ADMIN_HASH` (`src/analytics-config.mjs`). O hash do site só esconde a tela; quem decide se os dados saem é o script, que confere o código. Por segurança, depois de 10 códigos errados em 10 minutos o script para de responder ao painel por um tempo.

## O que o painel mostra

- **Destaque:** hoje (com comparação com ontem e com o mesmo dia da semana passada, e gráfico por hora), últimos 7 dias e últimos 30 dias (com os 30 dias anteriores tracejados). Cada gráfico tem botão "Ver tabela".
- **Histórico completo:** totais desde o primeiro acesso e visitas por mês.
- **Quando acessam:** mapa de calor de dia da semana × hora.
- **Conteúdo:** páginas mais vistas (visitas, pessoas, tempo ativo, rolagem), mapa de cliques por página, buscas mais feitas e buscas sem resultado.
- **Progresso da turma:** média de seções, conceitos e acertos por aula, de quem começou.
- **Quem acessa:** origem, aparelho, sistema, navegador, tela, tema, app instalado, conexão, idioma, fuso, versão. (O país não é medido: o Apps Script não recebe essa informação, e o IP nunca é guardado.)
- **Retorno, ações, cliques que travam, qualidade (Web Vitals, erros, 404, offline), pessoas com link próprio e tentativas no #admin.**

## O que é coletado

| Quando | O quê |
|---|---|
| Ao abrir (por sessão) | aparelho, sistema, navegador, tela, idioma, fuso, tema, conexão, origem (referrer), versão do app, se já visitou antes |
| A cada página | rota e título, de onde veio, tempo ativo, tempo em segundo plano, tempo parado, rolagem máxima, cliques |
| Interações | cliques (posição relativa e nome do botão), links externos, downloads, cópias e seleções (só o tamanho), impressão, buscas e o resultado aberto |
| Progresso | contagens por aula (seções, conceitos, respostas, acertos). Nunca o texto de anotações. |
| Qualidade | LCP, FCP, CLS, INP, TTFB, erros de JavaScript, endereços inexistentes, quedas de conexão |
| Servidor | hora do recebimento, quando o horário do aparelho não é plausível |

**Não é coletado:** IP, impressão digital do navegador (canvas, fontes, áudio), conteúdo de anotações, texto copiado, localização, e-mail, nome. O "visitante" é um número sorteado e guardado no navegador; quem limpa os dados do navegador vira outro visitante.

### Privacidade e regras

- Respeita **Não rastrear (DNT)** e **Global Privacy Control**: com qualquer um ligado, nada é enviado.
- O navegador de quem digitou o código do admin é **ignorado** (para não inflar os números). O botão no rodapé do painel desfaz isso.
- Links com `?u=nome` identificam a pessoa pelo nome escolhido por você. Use só com quem sabe disso. O rodapé do guia e a página de ajuda dizem que os acessos são medidos.
- Em `localhost` nada é enviado, a menos que haja a chave `guia-qa-analytics-dev` no localStorage, com `{"url": "..."}` (usada nos testes).

## Para desenvolvedores

- `src/analytics.mjs`: coletor, carregado com `requestIdleCallback` depois da primeira tela (fora do caminho crítico). Fila local com reenvio, `fetch` com `keepalive` ao sair da página, erros engolidos. Envia `text/plain`, para o navegador não fazer a checagem prévia (preflight), que o Apps Script não responde.
- `src/admin.mjs`: porta secreta e painel; só é baixado quando o endereço `#admin` é aberto.
- `src/analytics-agg.mjs`: soma e agrupa os eventos (função pura). O painel baixa os eventos e calcula no navegador; o resultado foi conferido contra a versão em SQL com os mesmos dados.
- `tools/apps-script/analytics.gs`: grava os lotes na planilha privada, confere o código (SHA-256) antes de devolver os eventos e escreve o resumo diário na aba Analytics.
- Colunas da aba `eventos` (privada): `t` (milissegundos), `vid`, `sid`, `ev`, `path`, `who`, `p` (JSON). Eventos: `session`, `pv`, `hb`, `leave`, `sec`, `click`, `rage`, `dead`, `out`, `dl`, `copy`, `sel`, `print`, `search`, `spick`, `progress`, `err`, `vitals`, `nf`, `net`, `pref`, `pwa`, `view`, `adm_open`, `adm_fail`.
- Limites: o Planilhas aceita 10 milhões de células (7 por evento, ou seja, uns 1,4 milhão de eventos). O painel lê as últimas 150 mil linhas; com a turma atual isso cobre muitos meses. Se passar disso, arquive a aba `eventos` em outra planilha e deixe a atual vazia.
- Apagar o histórico de um período: apague as linhas antigas na planilha privada.
