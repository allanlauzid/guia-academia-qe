# Medição de acessos e painel #admin

O guia mede, de forma anônima, como a turma usa o site, e mostra os números numa tela secreta (`#admin`). Nada disso muda o que as pessoas veem. Enquanto o Supabase não estiver configurado, nada é medido nem enviado.

## Como ligar (uma vez, uns 10 minutos)

1. Crie um projeto gratuito em [supabase.com](https://supabase.com) (região mais próxima, por exemplo São Paulo).
2. **SQL Editor > New query**: cole o conteúdo de `supabase/setup.sql` e clique em **Run**. Pode rodar de novo sem perder dados.
3. **Project Settings > API**: copie a *Project URL* e a chave *anon public*.
4. Cole os dois valores em `src/analytics-config.mjs` (`SUPABASE_URL` e `SUPABASE_KEY`). A chave anon é pública por natureza: ela só consegue **inserir** eventos.
5. `python3 tools/build.py`, commit e push. Pronto.

## Como abrir o painel

1. Abra `https://allanlauzid.github.io/guia-academia-qe/#admin`. A tela fica em branco.
2. **Segure** o dedo (celular) ou o botão do mouse (computador) por cerca de meio segundo. O campo invisível é habilitado e o teclado normal abre no celular.
3. Digite `000000`. Ao completar, o painel abre sozinho, sem Enter.

Ao recarregar a página, o painel volta a ficar em branco.

### Trocar o código

No SQL Editor: `select public.analytics_set_code('novo codigo');`. Ele devolve um hash. Gere o mesmo hash para o site com `printf 'guia-qe-adm:novo codigo' | sha256sum` e cole em `ADMIN_HASH` (`src/analytics-config.mjs`). O código do site só esconde a tela; quem decide se os dados saem é o servidor, que confere o código. Por isso as duas pontas precisam concordar. Com seis dígitos, o código afasta curiosos, não atacantes determinados.

## O que o painel mostra

- **Destaque:** hoje (com comparação com ontem e com o mesmo dia da semana passada, e gráfico por hora), últimos 7 dias e últimos 30 dias (com os 30 dias anteriores tracejados). Cada gráfico tem botão "Ver tabela".
- **Histórico completo:** totais desde o primeiro acesso e visitas por mês.
- **Quando acessam:** mapa de calor de dia da semana × hora.
- **Conteúdo:** páginas mais vistas (visitas, pessoas, tempo ativo, rolagem), mapa de cliques por página, buscas mais feitas e buscas sem resultado.
- **Progresso da turma:** média de seções, conceitos e acertos por aula, de quem começou.
- **Quem acessa:** origem, aparelho, sistema, navegador, tela, tema, app instalado, conexão, idioma, fuso, país, versão.
- **Retorno, ações, cliques que travam, qualidade (Web Vitals, erros, 404, offline), pessoas com link próprio e tentativas no #admin.**

## O que é coletado

| Quando | O quê |
|---|---|
| Ao abrir (por sessão) | aparelho, sistema, navegador, tela, idioma, fuso, tema, conexão, origem (referrer), versão do app, se já visitou antes |
| A cada página | rota e título, de onde veio, tempo ativo, tempo em segundo plano, tempo parado, rolagem máxima, cliques |
| Interações | cliques (posição relativa e nome do botão), links externos, downloads, cópias e seleções (só o tamanho), impressão, buscas e o resultado aberto |
| Progresso | contagens por aula (seções, conceitos, respostas, acertos). Nunca o texto de anotações. |
| Qualidade | LCP, FCP, CLS, INP, TTFB, erros de JavaScript, endereços inexistentes, quedas de conexão |
| Servidor | hora do recebimento e país (do cabeçalho da rede) |

**Não é coletado:** IP, impressão digital do navegador (canvas, fontes, áudio), conteúdo de anotações, texto copiado, localização, e-mail, nome. O "visitante" é um número sorteado e guardado no navegador; quem limpa os dados do navegador vira outro visitante.

### Privacidade e regras

- Respeita **Não rastrear (DNT)** e **Global Privacy Control**: com qualquer um ligado, nada é enviado.
- O navegador de quem digitou o código do admin é **ignorado** (para não inflar os números). O botão no rodapé do painel desfaz isso.
- Links com `?u=nome` identificam a pessoa pelo nome escolhido por você. Use só com quem sabe disso. O rodapé do guia e a página de ajuda dizem que os acessos são medidos.
- Em `localhost` nada é enviado, a menos que haja a chave `guia-qa-analytics-dev` no localStorage (usada nos testes).

## Para desenvolvedores

- `src/analytics.mjs`: coletor, carregado com `requestIdleCallback` depois da primeira tela (fora do caminho crítico). Fila local com reenvio, `fetch` com `keepalive` ao sair da página, erros engolidos.
- `src/admin.mjs`: porta secreta e painel; só é baixado quando o endereço `#admin` é aberto.
- `supabase/setup.sql`: tabela só-inserção com RLS, gatilho que grava hora e país no servidor, `analytics_dashboard` e `analytics_clicks` (conferem o código antes de devolver qualquer dado).
- Dados: cada linha de `analytics_events` tem `vid`, `sid`, `ev`, `path`, `who`, `country` e `p` (jsonb). Eventos: `session`, `pv`, `hb`, `leave`, `sec`, `click`, `rage`, `dead`, `out`, `dl`, `copy`, `sel`, `print`, `search`, `spick`, `progress`, `err`, `vitals`, `nf`, `net`, `pref`, `pwa`, `view`, `adm_open`, `adm_fail`.
- Volume: cerca de 300 bytes por evento. O plano gratuito (500 MB) guarda mais de um milhão de eventos.
- Apagar o histórico de um período: `delete from analytics_events where created_at < '2027-01-01';`
