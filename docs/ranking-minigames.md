# Ranking dos minigames na planilha da turma

O site funciona sem isto: sem o ranking ligado, cada aparelho guarda só os próprios recordes. Com ele, o resultado de cada partida pode ir para a planilha "Banco de Dados Academia", numa aba por jogo, e o site mostra o top 10 da turma.

## Como a planilha fica protegida

- O site nunca escreve direto na planilha: ele manda a pontuação para um **Apps Script** ligado a ela, que roda com a conta do dono.
- Cada linha recebe uma **assinatura** (coluna D, HMAC-SHA256) feita com uma chave secreta guardada nas Propriedades do script. Ninguém vê essa chave, nem pela planilha nem pelo código do site.
- Ao montar o ranking, o script recalcula a assinatura de cada linha. **Linha alterada por outra pessoa não entra no ranking e fica vermelha.**
- O script também grava tudo numa **planilha de reserva privada** (criada sozinha no Drive do dono). Se alguém apagar linhas, elas voltam na próxima consulta.
- Recomendado, como camada extra: proteger as abas dos jogos (Dados → Proteger páginas e intervalos → Restringir → Somente você). O script continua gravando, porque roda com a sua conta.
- Limite: como não há login, alguém com conhecimento técnico pode mandar uma pontuação falsa imitando o site. O script recusa o impossível (acima do máximo do jogo, partida curta demais, envios em excesso, nome inválido), mas não dá para bloquear 100%.

## Colunas de cada aba

| A | B | C | D | E | F | G | H |
|---|---|---|---|---|---|---|---|
| Data e hora (Fortaleza) | Nome | Pontuação | Assinatura | ID da partida | Acertos | Duração (s) | Versão do site |

## Instalação (uns 5 minutos, uma vez)

1. Abra a planilha da turma no Google Planilhas.
2. Menu **Extensões → Apps Script**. Apague o conteúdo do arquivo `Código.gs` que aparece.
3. Copie todo o conteúdo de `tools/apps-script/ranking.gs` (deste repositório) e cole no editor. Clique em **Salvar** (ícone de disquete).
4. Se as abas dos jogos na sua planilha tiverem nomes diferentes de `KaRoop`, `Tepow Ran` e `Forca`, ajuste os nomes na linha `const TABS = ...` (o site manda exatamente esses três nomes; se mudar no script, avise para ajustar no site também).
5. No alto do editor, escolha a função **configurar** e clique em **Executar**. O Google vai pedir autorização: escolha a sua conta → "Avançado" → "Acessar (não seguro)" → **Permitir**. (O aviso aparece porque o script é seu e não foi publicado na loja do Google.)
6. Clique em **Implantar → Nova implantação** → ícone de engrenagem → **App da Web**.
   - Descrição: `Ranking minigames`
   - Executar como: **Eu**
   - Quem pode acessar: **Qualquer pessoa**
   - Clique em **Implantar** e copie a **URL do app da Web** (termina em `/exec`).
7. Cole essa URL em `data/minigames.json`, no campo `"ranking_endpoint"`, rode `python3 tools/build.py` e publique o site.

Para testar: abra a URL `/exec?game=KaRoop` no navegador. Deve aparecer `{"ok":true,"rows":[],...}`.

## Manutenção

- Para apagar uma pontuação suspeita: apague a linha **na planilha de reserva** (o link aparece no registro da função `configurar`) e na aba pública.
- Se mudar o código do script, faça **Implantar → Gerenciar implantações → editar → Nova versão**, para a mesma URL passar a usar o código novo.
- Nunca compartilhe a planilha de reserva.
