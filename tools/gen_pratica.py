#!/usr/bin/env python3
"""Gera o campo `pratica` (aba "Prática": Wizard em tela cheia) nas aulas 03, 05, 07, 08 e 09.

Editar este script e rodar `python3 tools/gen_pratica.py` (ele regrava o campo nos JSONs, como gen_quiz.py).
Regras (iguais às do resto do Guia): só dados fictícios, sem nomes de pessoas, sem token/senha,
nada do desafio avaliado. O Wizard vai até onde foi visto em aula; passos com extra=True ficam
depois do aviso "a partir daqui não foi visto em aula" (fundo de outra cor).
Painéis: k="copy" (botão copiar) ou k="view" (só leitura). Mais de um painel = abas dentro do terminal.
"""
import json
from pathlib import Path

D = Path(__file__).resolve().parent.parent / 'data'


def C(label, text):
    return {'k': 'copy', 'label': label, 'text': text.strip('\n')}


def V(label, text):
    return {'k': 'view', 'label': label, 'text': text.strip('\n')}


def S(id, ic, t, do, res, panels, tip=None, extra=False):
    s = {'id': id, 'ic': ic, 't': t, 'do': do, 'res': res, 'panels': panels}
    if tip:
        s['tip'] = tip
    if extra:
        s['extra'] = True
    return s


P = {}

# ---------------------------------------------------------------- Aula 03: Gherkin (escrita, sem executar)
P['03'] = {
    'title': 'Prática da aula 3: escrever cenários em Gherkin',
    'intro': 'Você vai escrever, à mão, os cenários da prática guiada da aula: criar uma conta e falar com o atendimento. Nada é executado; o foco é a estrutura. Tente escrever antes de abrir cada modelo.',
    'steps': [
        S('p1', '📝', 'Abrir um arquivo para escrever',
          ['Abra um editor de texto (Bloco de Notas ou VS Code).', 'Crie o arquivo cadastro.feature.', 'Cole a primeira linha, que define o idioma.', 'Salve. Todas as palavras do Gherkin ficam em português.'],
          'Um arquivo cadastro.feature com a linha de idioma.',
          [C('cadastro.feature', '# language: pt\nFuncionalidade: Criação de conta na loja online\n')],
          tip='Sem a linha # language: pt, o Gherkin espera as palavras em inglês.'),
        S('p2', '🧭', 'Entender a história e a funcionalidade do momento',
          ['Leia a história macro: "Como usuário, quero comprar roupas online para ter mais tempo para outras atividades".', 'A funcionalidade do momento é criar uma conta, para poder comprar.', 'Você escreve cenários só para essa parte, não para a jornada inteira.'],
          'Você sabe o que vai cobrir: o cadastro.',
          [V('o que cobrir agora', 'História macro (dá o contexto):\n  comprar roupas online\n\nFuncionalidade do momento (é o que você testa):\n  criar uma conta\n\nDepois vem outra:\n  registrar uma mensagem no atendimento')],
          tip='Na vida real você recebe a história completa e escreve cenários para a parte que está em teste.'),
        S('p3', '😀', 'Escrever o caminho feliz',
          ['Copie o esqueleto do terminal e cole abaixo da Funcionalidade.', 'Troque cada ... por uma frase sua.', 'Use um Dado, um Quando e um Então. Para mais passos, use E.', 'Escreva em terceira pessoa: a visitante, o cliente.'],
          'Um cenário feliz completo, com a mensagem de sucesso e o redirecionamento.',
          [C('esqueleto do cenário feliz', '  Cenário: Criar conta com dados válidos\n    Dado que ...\n    Quando ...\n    E ...\n    Então ...\n    E ...\n')],
          tip='Valide a mensagem de sucesso quando o site mostra uma. Depois, o redirecionamento.'),
        S('p4', '✅', 'Conferir as regras que mais derrubam iniciante',
          ['Passe cada item da lista no seu cenário.', 'Corrija o que faltar.'],
          'O cenário tem Dado, Quando e Então, sem repetição.',
          [V('lista de conferência', '[ ] Tem Dado, Quando e Então (as três)\n[ ] Dado, Quando e Então não se repetem: use E\n[ ] Só existe um Então principal\n[ ] Terceira pessoa (não "eu estou na página")\n[ ] Detalhe suficiente para quem não conhece o sistema\n[ ] Todas as palavras no mesmo idioma\n[ ] Nenhum "e" dentro da frase que pareça um novo passo')],
          tip='Um cenário só com Dado e Então ficou sem a ação. Falta o Quando.'),
        S('p5', '🔀', 'Escrever um caminho alternativo',
          ['Pense: e se o nome de usuário já existir?', 'Copie o esqueleto e complete.', 'Não esqueça o que o sistema deve mostrar e onde o usuário fica.'],
          'Um segundo cenário, negativo.',
          [C('esqueleto do caminho alternativo', '  Cenário: Tentar criar conta com nome de usuário já existente\n    Dado que ...\n    E ...\n    Quando ...\n    E ...\n    Então ...\n    E ...\n')],
          tip='Gherkin não é só caminho feliz. O cenário negativo é tão válido quanto o de sucesso.'),
        S('p6', '🔎', 'Comparar com o modelo do cadastro',
          ['Só agora abra o modelo.', 'Compare a estrutura, não as palavras. Não precisa ficar igual.', 'Anote o que você deixou de fora.'],
          'Você comparou o seu cadastro com o modelo.',
          [C('modelo: cadastro', '# language: pt\nFuncionalidade: Criação de conta na loja online\n\n  Cenário: Criar conta com dados válidos\n    Dado que a visitante está na página de criação de conta\n    Quando preenche o formulário com nome de usuário, senha e e-mail válidos\n    E aciona a opção "Criar conta"\n    Então deve ver uma mensagem de conta criada com sucesso\n    E deve ser direcionada para a página de confirmação da conta\n\n  Cenário: Tentar criar conta com nome de usuário já existente\n    Dado que já existe uma conta com o nome de usuário informado\n    E a visitante está na página de criação de conta\n    Quando preenche o formulário com esse nome de usuário e os demais dados válidos\n    E aciona a opção "Criar conta"\n    Então deve permanecer na página de criação de conta\n    E deve ver uma mensagem informando que o nome de usuário já está em uso')],
          tip='Redirecionar para outra página ou mostrar um pop-up são formas corretas. Depende de como o site se comporta.'),
        S('p7', '💬', 'Escrever o atendimento ao cliente',
          ['Crie o arquivo atendimento.feature, com a linha de idioma.', 'Escreva dois cenários: enviar a mensagem com sucesso e enviar sem a descrição.', 'Lembre do campo opcional que carrega informação importante: o anexo com a foto do produto.'],
          'Dois cenários do atendimento, um feliz e um com campo obrigatório em branco.',
          [C('esqueleto do atendimento', '# language: pt\nFuncionalidade: Atendimento ao cliente\n\n  Cenário: Enviar mensagem com sucesso\n    Dado que ...\n    Quando ...\n    E ...\n    Então ...\n\n  Cenário: Enviar mensagem sem preencher a descrição\n    Dado que ...\n    Quando ...\n    Então ...\n    E ...\n')],
          tip='Na dúvida, prefira pecar pelo excesso a deixar passar algo para produção. Teste exaustivo é impossível, então escolha pelo risco.'),
        S('p8', '🔎', 'Comparar com o modelo do atendimento',
          ['Abra o modelo e compare.', 'Procure: o Quando está presente? A confirmação traz o protocolo? O aviso de campo obrigatório aparece?'],
          'Você comparou o atendimento com o modelo.',
          [C('modelo: atendimento', '# language: pt\nFuncionalidade: Atendimento ao cliente\n\n  Cenário: Enviar mensagem com sucesso\n    Dado que o cliente está na página de atendimento\n    Quando preenche os campos obrigatórios com a descrição da dúvida\n    E anexa uma foto do produto\n    E aciona a opção "Enviar"\n    Então deve ver a confirmação de envio com o número do protocolo\n\n  Cenário: Enviar mensagem sem preencher a descrição\n    Dado que o cliente está na página de atendimento\n    Quando aciona a opção "Enviar" com a descrição em branco\n    Então a mensagem não deve ser enviada\n    E deve ver um aviso de que a descrição é obrigatória')]),
        S('p9', '🏁', 'Fechar: quem valida os cenários',
          ['Antes de executar, os cenários passam pela aprovação do PO (ou do usuário-chave).', 'Depois ele aprova de novo, com as evidências.', 'Hoje uma IA pode gerar os cenários. O seu trabalho vira revisar se estão certos e cobrem a demanda.'],
          'Você escreveu e revisou cenários nos dois formatos: feliz e negativo.',
          [V('o que você praticou', '[x] arquivo .feature com # language: pt\n[x] Funcionalidade e Cenário\n[x] Dado, Quando, Então, E\n[x] terceira pessoa\n[x] caminho feliz e caminho negativo\n[x] revisão contra a lista de erros comuns\n\nO desafio da semana usa a mesma estrutura.\nA solução é sua: aqui não tem gabarito dele.')],
          tip='O desafio da semana é avaliado. Este Wizard guia só a prática feita em aula.'),
        S('p10', '🧪', 'Extra: o mesmo Gherkin vira teste automático',
          ['Os cenários que você escreveu podem ser ligados a código, passo a passo.', 'Nas aulas 8 e 9 você vai ver exatamente isso, com o Playwright.', 'Por isso a estrutura importa: cada frase vira uma função.'],
          'Você sabe para onde o Gherkin vai.',
          [V('Gherkin hoje, automação depois', 'Gherkin (aula 3)        Playwright (aulas 8 e 9)\n-------------------    ------------------------------\nDado que acesso ...     Given(\'que acesso ...\', fn)\nQuando faço login ...   When(\'faço login ...\', fn)\nEntão vejo ...          Then(\'vejo ...\', fn)')],
          extra=True),
    ],
}

# ---------------------------------------------------------------- Aula 05: Bruno + GoRest
P['05'] = {
    'title': 'Prática da aula 5: Bruno e GoRest, o ciclo criar, buscar, atualizar e apagar',
    'intro': 'Você vai montar no Bruno a collection de usuários do GoRest, na ordem da aula: criar, buscar, atualizar, apagar e confirmar o 404. O modelo de apoio foi montado a partir da aula e não foi executado contra a API: confira cada resposta com a documentação do GoRest.',
    'steps': [
        S('p1', '📦', 'Criar a collection no Bruno',
          ['Abra o Bruno.', 'Crie uma collection nova chamada gorest-usuarios, numa pasta sua.', 'Dentro dela, crie uma pasta (folder) chamada usuarios.'],
          'Collection vazia, com a pasta usuarios.',
          [V('como deve ficar', 'gorest-usuarios/\n  usuarios/\n    (vazia)')],
          tip='Não use a collection do desafio de API. Esta é só de estudo.'),
        S('p2', '🔑', 'Criar o token no GoRest',
          ['Entre no GoRest (dá para usar a conta Google): Account, My tokens, New token.', 'Dê um nome (label), só para lembrar para que serve.', 'Deixe o limite em 300 chamadas por minuto (padrão) e a validade curta.', 'Marque leitura e escrita só nos recursos que vai usar.', 'Copie o token: ele aparece uma vez só.'],
          'Um token guardado só com você.',
          [V('regras do token', 'Trate como senha.\nNunca cole em chat, print ou vídeo.\nNunca escreva dentro de um arquivo da collection.\nGuarde só no environment do Bruno, como secret.')],
          tip='A própria tela recomenda deixar desligados os recursos que mexem na conta (gerenciar tokens e resetar dados).'),
        S('p3', '🌐', 'Criar o environment "local"',
          ['No Bruno, abra Environments e crie um chamado local.', 'Crie as variáveis da tabela do terminal.', 'Marque token como Secret e cole o seu token só aí.', 'Selecione o environment local no canto superior.'],
          'baseUrl preenchida, token secret e id_usuario vazio.',
          [C('baseUrl (valor)', 'https://gorest.co.in/public/v3'),
           V('variáveis do environment', 'baseUrl      = https://gorest.co.in/public/v3\ntoken        = (secret) o seu token\nid_usuario   = (vazio por enquanto)')],
          tip='A API passou da v2 para a v3: o id do usuário virou UUID. Quando a API muda, a documentação manda.'),
        S('p4', '🛡️', 'Configurar a autenticação',
          ['Abra as configurações da collection e a aba Auth.', 'Escolha Bearer Token.', 'No campo do token, escreva a variável do terminal.'],
          'Todas as requisições passam a mandar Authorization: Bearer com o seu token.',
          [C('campo Token', '{{token}}')],
          tip='Bearer significa que quem porta o token tem acesso. Prefira a aba Auth ao header: errar a digitação no header foi a causa do 401 que não ia embora.'),
        S('p5', '➕', 'Criar o usuário (POST)',
          ['Na pasta usuarios, crie uma requisição POST chamada Criar usuário.', 'Cole a URL e o body (aba Body, tipo JSON).', 'Troque o e-mail por um só seu: e-mail repetido dá 409.', 'Envie. Esperado: 201 Created, com o id no corpo.'],
          'Usuário criado, com status 201 e um id em formato UUID.',
          [C('URL', '{{baseUrl}}/users'),
           C('Body (JSON)', '{\n  "name": "Ana Teste",\n  "email": "ana.teste.123@example.com",\n  "status": "active"\n}'),
           V('o que conferir na resposta', '1. As regras de negócio foram atendidas?\n2. A tipagem segue o Swagger?\n3. O método fez o que deveria?\n4. A estrutura da resposta segue o Swagger?\n5. O código de status está certo?')],
          tip='Dados sempre fictícios. Cada aluno usa um e-mail diferente, senão o 409 aparece.'),
        S('p6', '📌', 'Guardar o id do usuário',
          ['Na requisição Criar usuário, abra Script e a parte Post Response.', 'Cole o código e envie de novo (com outro e-mail).', 'Veja o environment: id_usuario deve ter ficado preenchido.'],
          'id_usuario preenchido sozinho depois de cada criação.',
          [C('Script, Post Response', '// guarda o id do usuário criado para as próximas requisições\nif (res.body.id) {\n  bru.setEnvVar("id_usuario", res.body.id, { persist: true });\n} else {\n  console.log("Usuário não retornado:", res.body);\n}')],
          tip='Na tela da aula o script testava um campo que a resposta não tem e caía sempre no else. Confira o nome do campo na resposta real. O id vem em res.body.id.'),
        S('p7', '🔍', 'Buscar o usuário por id (GET)',
          ['Crie uma requisição GET chamada Buscar usuário por id.', 'Cole a URL.', 'Envie. Esperado: 200 OK, com o mesmo id e e-mail.'],
          '200 OK com os dados do usuário criado.',
          [C('URL', '{{baseUrl}}/users/{{id_usuario}}')],
          tip='Buscar na v2 um id da v3 dá 404. Id em formato errado dá 400: precisa ser UUID.'),
        S('p8', '✏️', 'Atualizar só o nome (PATCH)',
          ['Crie uma requisição PATCH chamada Atualizar usuário (parcial).', 'Use a mesma URL do GET e o body com só um campo.', 'Envie. Esperado: 200, nome novo e e-mail igual.'],
          '200 OK; só o nome mudou e o updated_at foi atualizado.',
          [C('URL', '{{baseUrl}}/users/{{id_usuario}}'),
           C('Body (JSON)', '{"name": "Ana Teste Atualizada"}')],
          tip='O PATCH manda só o que muda. Um PUT, nas APIs que seguem o padrão, substitui o recurso inteiro. Confira na documentação qual a API aceita.'),
        S('p9', '🗑️', 'Apagar o usuário (DELETE)',
          ['Crie uma requisição DELETE chamada Apagar usuário por id.', 'Opcional: cole um cURL de "apagar usuário" da documentação (Import) e troque o id pelo seu.', 'Envie. A documentação prevê 204, sem corpo.'],
          'Usuário apagado, sem corpo na resposta.',
          [C('URL', '{{baseUrl}}/users/{{id_usuario}}'),
           C('cURL (troque SEU_TOKEN e ID)', 'curl -X DELETE "https://gorest.co.in/public/v3/users/ID_DO_USUARIO" \\\n  -H "Authorization: Bearer SEU_TOKEN"')],
          tip='Nunca cole o seu token real num lugar que não seja o environment do Bruno.'),
        S('p10', '🎯', 'Confirmar que sumiu: o 404',
          ['Envie de novo o GET Buscar usuário por id.', 'Esperado: 404 Not Found.', 'Esse 404 é a prova de que o DELETE funcionou.'],
          'O GET depois do DELETE devolve 404.',
          [V('a ordem importa', 'criar  ->  atualizar  ->  consultar  ->  apagar  ->  consultar (404)\n\nO id criado no primeiro passo alimenta todos os outros,\npor variável preenchida em script pós-resposta.')]),
        S('p11', '💥', 'Provocar erros de propósito',
          ['Teste um erro de cada vez.', 'Para o 401, tire um caractere do token do environment e envie qualquer requisição. Depois desfaça.', 'Para o 409, crie de novo com o mesmo e-mail.', 'Anote o que cada erro significa.'],
          'Você viu 401, 409, 404 e 400 e sabe lê-los.',
          [V('respostas que apareceram em aula', 'Criar com dados novos ........ 201 Created\nCriar com o mesmo e-mail ........ 409 Conflict\nToken alterado .................. 401 Unauthorized\nBuscar com id de outra versão ... 404 Not Found\nBuscar com id em formato errado . 400 Bad Request')],
          tip='Se der 401 com o token certo: compare o header Authorization no Network, procure espaço a mais, veja se há dois headers de autorização e se o token não venceu.'),
        S('p12', '🏃', 'Rodar tudo no Runner',
          ['Clique com o botão direito na collection ou na pasta usuarios e escolha Run.', 'Confira que a ordem é: criar, buscar, atualizar, apagar, buscar.', 'Veja o resultado de cada requisição.'],
          'O ciclo inteiro rodou na ordem certa.',
          [V('ordem do Runner', '1 Criar usuário         201\n2 Buscar por id         200\n3 Atualizar (parcial)   200\n4 Apagar por id         204\n5 Confirmar que sumiu   404')],
          tip='A ordem do Runner é a ordem das requisições. Se mudar a ordem, o ciclo quebra.'),
        S('p13', '✅', 'Extra: testes automáticos na própria requisição',
          ['Na requisição Criar usuário, abra a aba Tests.', 'Cole o teste e envie.', 'Veja o resultado do teste ao lado da resposta.'],
          'A resposta passa a ser conferida sozinha.',
          [C('Tests, Criar usuário', 'test("criou o usuário", function () {\n  expect(res.getStatus()).to.be.oneOf([200, 201]);\n  expect(res.body.name).to.equal("Ana Teste");\n});')],
          tip='Este passo foi acrescentado para fechar o raciocínio. Não foi mostrado em aula.', extra=True),
        S('p14', '⏱️', 'Extra: e se o token expirar no meio?',
          ['Imagine 40 cenários em sequência e um token que dura 10 minutos.', 'A solução comum: tratar a geração do token como um teste à parte, executado antes.', 'Um script pós-resposta no login guarda o token em variável de runtime.'],
          'Você sabe por que um token que expira pode quebrar a regressão.',
          [C('Script, Post Response do login (ideia)', '// o nome do campo depende da API: confira na documentação\nif (res.status === 200 && res.body.token) {\n  bru.setVar("token", res.body.token);\n}')],
          tip='Aula: a pergunta foi feita; este script é um complemento e não foi mostrado ao vivo.', extra=True),
    ],
}

# ---------------------------------------------------------------- Aula 07: agente no Antigravity
US = '''# LOJA-201 · Recuperar senha por e-mail

> **Material de treinamento: tudo aqui é fictício.** A "Loja Exemplo" (loja-exemplo.test), as contas, os e-mails e o ID LOJA-201 foram criados para a Academia de QE.

| Campo | Valor |
|---|---|
| Tipo | História de usuário |
| ID | LOJA-201 (fictício) |
| Épico | Conta do cliente |
| Status | Pronta para refinamento |
| Prioridade | Alta |
| Componentes | Front-end de login · serviço de autenticação (`auth-service`) · envio de e-mail (`notifica-service`) |
| Ambiente de homologação | https://hml.loja-exemplo.test |

---

## Contexto

Hoje, quem esquece a senha precisa ligar para o atendimento, que redefine a senha manualmente. São cerca de 300 chamados por semana. O objetivo é o próprio cliente recuperar o acesso por um link enviado ao e-mail cadastrado, sem revelar se um e-mail existe ou não na base.

## História

**Como** cliente da Loja Exemplo que esqueceu a senha,
**quero** receber um link no meu e-mail para criar uma senha nova,
**para** voltar a acessar a minha conta sem ligar para o atendimento.

## Critérios de aceite

- **CA1**: Na tela de login, o link "Esqueci minha senha" leva para a tela "Recuperar senha".
- **CA2**: Ao informar um e-mail cadastrado e clicar em **Enviar link**, o sistema envia o link de redefinição e exibe "Se o e-mail estiver cadastrado, você receberá um link em instantes".
- **CA3**: Ao informar um e-mail **não** cadastrado, a tela exibe a **mesma** mensagem do CA2 e nenhum e-mail é enviado.
- **CA4**: E-mail em formato inválido exibe "Informe um e-mail válido" e nada é enviado.
- **CA5**: O link vale por **30 minutos**. Depois disso, ao abrir o link, a tela exibe "Link expirado. Solicite um novo".
- **CA6**: A nova senha deve ter de **8 a 20 caracteres**, com pelo menos **uma letra e um número**. Fora disso: "A senha não atende aos requisitos".
- **CA7**: O link é de **uso único**. Depois de redefinir a senha, abrir o mesmo link exibe "Link já utilizado".

## Regras de negócio

- **RN1**: Ao pedir um novo link, o link anterior deixa de valer.
- **RN2**: O cliente pode pedir no máximo **3 links por hora** para o mesmo e-mail.
- **RN3**: A nova senha não pode ser igual às senhas anteriores.
- **RN4**: Depois de redefinir a senha, o cliente é levado à tela de login com a mensagem "Senha alterada. Entre com a nova senha".
- **RN5**: Os campos "Nova senha" e "Confirmar nova senha" precisam ser iguais. Se não forem: "As senhas não conferem".

### Contas de HML (fictícias)

| E-mail | Situação da conta |
|---|---|
| cliente.ativo@exemplo.test | ativa |
| cliente.novo@exemplo.test | ativa, criada hoje |
| cliente.bloqueado@exemplo.test | bloqueada pelo atendimento |

## Fora de escopo

- Recuperação por SMS ou por aplicativo.
- Alteração de senha pelo cliente logado (tela "Minha conta").
- Login social.

## Telas e mensagens

**Telas:** Login › "Recuperar senha" › e-mail com o link › "Criar nova senha".

| Situação | Mensagem exibida |
|---|---|
| Link solicitado (e-mail cadastrado ou não) | "Se o e-mail estiver cadastrado, você receberá um link em instantes" |
| E-mail em formato inválido | "Informe um e-mail válido" |
| Link com mais de 30 minutos | "Link expirado. Solicite um novo" |
| Link usado de novo | "Link já utilizado" |
| Senha fora das regras | "A senha não atende aos requisitos" |
| Confirmação diferente | "As senhas não conferem" |
| Senha redefinida | "Senha alterada. Entre com a nova senha" |

## Exemplo

Senhas para conferir o CA6: `abc12345` (8 caracteres, aceita) · `abc1234` (7, recusa) · `abcdefgh` (sem número, recusa) · `12345678` (sem letra, recusa).'''

P1 = '''Vamos criar o agente.md de um agente sênior de testes (QE/QA), com a capacidade de gerar planos de testes a partir de User Stories (US).

Defina o papel, o objetivo, os passos, as regras e a forma de saída.

Crie estes arquivos:
1. agente.md
2. instrucoes.md - com regras inegociáveis (guardrails), por exemplo: zero invenção silenciosa (nunca assumir; registrar como dúvida) e rastreabilidade total (todo cenário aponta para o critério ou a regra que cobre).
3. skills/gerar-plano-de-testes/SKILL.md
4. skills/revisar-plano-de-testes/SKILL.md - para revisar o plano gerado.

Crie só a estrutura. Ainda não gere nenhum plano.'''

P['07'] = {
    'title': 'Prática da aula 7: seu agente de testes no Antigravity',
    'intro': 'Você vai refazer a prática ao vivo da aula: pedir a estrutura de um agente, revisar, dar uma US fictícia, achar uma falha real, corrigir a skill e ler o plano e a revisão. Use sempre dados fictícios.',
    'steps': [
        S('p1', '📁', 'Preparar o workspace',
          ['Abra o Antigravity.', 'Crie uma pasta nova, por exemplo meu-agente-qa (na aula foi academia-qe-agent).', 'Abra essa pasta como workspace.', 'Comece uma conversa nova.'],
          'Uma pasta vazia aberta no Antigravity, com conversa nova.',
          [V('como deve estar', 'meu-agente-qa/     <- workspace aberto\n  (vazia)')],
          tip='Trabalhe só com dados fictícios. Nada de dados reais de trabalho.'),
        S('p2', '✍️', 'Pedir o agente em um prompt só',
          ['Copie o prompt do terminal e cole na conversa.', 'Envie e acompanhe o checklist do agente (criar agente, instruções, duas skills).', 'Não peça nenhum plano ainda. Primeiro, só a estrutura.'],
          'O agente cria 4 arquivos: agente.md, instrucoes.md e 2 skills.',
          [C('prompt 1: cole na conversa do Antigravity', P1)],
          tip='Na aula, o instrutor avisou: um primeiro pedido nunca sai perfeito. Por isso o próximo passo é revisar.'),
        S('p3', '🔍', 'Revisar o que foi criado',
          ['Abra o painel de arquivos (Files) para ver o workspace.', 'agente.md: tem papel, objetivo, passos, regras e formato de saída?', 'instrucoes.md: tem os guardrails (zero invenção silenciosa, nunca assumir, rastreabilidade total)?', 'Cada SKILL.md: tem os passos e um checklist de validação?'],
          'Você leu cada arquivo e achou o papel, os guardrails e os passos.',
          [V('estrutura esperada', 'meu-agente-qa/\n  agente.md\n  instrucoes.md\n  skills/\n    gerar-plano-de-testes/\n      SKILL.md\n    revisar-plano-de-testes/\n      SKILL.md')],
          tip='Nomes e pastas podem variar um pouco no seu. O que importa é ter as 4 peças.'),
        S('p4', '📄', 'Dar a entrada: a US fictícia',
          ['Crie o arquivo LOJA-201-recuperar-senha.md na pasta do workspace.', 'Copie o texto do terminal e cole dentro dele.', 'Salve. É a entrada controlada do agente.'],
          'O arquivo LOJA-201-recuperar-senha.md salvo na raiz da pasta.',
          [C('LOJA-201-recuperar-senha.md: cole dentro do arquivo', US)],
          tip='É a US fictícia da aula (LOJA-201, do pacote de USs do instrutor). Use sempre e-mails @exemplo.test.'),
        S('p5', '🎚️', 'Escolher o modelo e o esforço',
          ['Na caixa da conversa, abra o seletor de modelo.', 'Deixe o esforço em Medium.', 'Lembre: Low, Medium e High são esforço de raciocínio, não temperatura.'],
          'Seletor em Medium, para não gastar a cota do plano gratuito.',
          [V('o que conferir', 'Modelo ........ o que sua conta oferecer\nEsforço ....... Medium\n\nMais esforço = raciocina mais.\nNão é temperatura (sorteio de palavras).\nDemorar mais nem sempre significa mais tokens.')]),
        S('p6', '▶️', 'Primeira execução',
          ['Copie o prompt e cole na conversa. O @ chama o arquivo.', 'Leia a resposta: destaques, dúvidas e cobertura.', 'Confira a pasta: existe um .md dentro de planos/?'],
          'O agente responde no chat, mas talvez não salve o plano em arquivo.',
          [C('prompt 2: conversa do Antigravity', '@LOJA-201-recuperar-senha.md gerar o plano de testes')],
          tip='Na aula, NÃO existia: o agente disse que gerou, mas não gravou. Se no seu já gravou, pule para o passo 8.'),
        S('p7', '🔧', 'Corrigir a skill',
          ['Copie o prompt e cole na conversa.', 'Abra skills/gerar-plano-de-testes/SKILL.md e ache o novo passo de gravação do arquivo.', 'Lição: o agente erra de forma ambígua. Só revisando você percebe.'],
          'A skill de gerar plano passa a exigir gravação em planos/.',
          [C('prompt 3: conversa do Antigravity', 'Ajuste a skill gerar-plano-de-testes: o plano deve ser gerado em arquivo .md dentro da pasta planos/, com o nome <ID-da-US>-plano-de-testes.md. Depois de gravar, informe o caminho do arquivo. A tarefa só termina quando o arquivo existir.')]),
        S('p8', '🔁', 'Segunda execução',
          ['Copie o prompt e cole na conversa.', 'Aguarde. Na aula levou cerca de 1 minuto.', 'Abra planos/ e ache os dois arquivos: o plano e a revisão.'],
          'A pasta planos/ com o plano e o relatório de revisão.',
          [C('prompt 4: conversa do Antigravity', '@LOJA-201-recuperar-senha.md gerar o plano e revisar o plano')]),
        S('p9', '📋', 'Ler o plano',
          ['Abra o arquivo do plano em planos/.', 'Veja as partes: objetivo, escopo, pré-requisitos, massa de dados.', 'Na matriz de rastreabilidade, marque cada item da lista ao lado.', 'Olhe os cenários: felizes, alternativos e negativos, com prioridade e tipo.'],
          'Você conferiu se cada critério e regra tem cenário.',
          [V('todo item abaixo tem cenário?', '[ ] CA1  link Esqueci minha senha\n[ ] CA2  e-mail cadastrado + mensagem neutra\n[ ] CA3  e-mail não cadastrado\n[ ] CA4  e-mail em formato inválido\n[ ] CA5  link vale 30 minutos\n[ ] CA6  regras da nova senha (8 a 20, letra e número)\n[ ] CA7  link de uso único\n[ ] RN1  novo link invalida o anterior\n[ ] RN2  máximo de 3 pedidos por hora\n[ ] RN3  senha diferente das anteriores\n[ ] RN4  volta ao login com a mensagem\n[ ] RN5  nova senha e confirmação iguais')],
          tip='O número de cenários muda a cada execução. Compare com a US, não com o de ninguém.'),
        S('p10', '🧐', 'Ler a revisão',
          ['Abra o relatório de revisão em planos/.', 'Veja o parecer (na aula: aprovado com ressalvas).', 'Leia os achados: lacunas na US que o plano já corrigiu.', 'A decisão final é sua. O agente não aprova nada por você.'],
          'Você entendeu o parecer e os achados, e decidiu o que vale.',
          [V('tipos de achado vistos em aula', '1. Burlar o limite de pedidos trocando\n   maiúsculas e minúsculas no e-mail.\n\n2. Link que expira entre abrir a tela e\n   enviar o formulário. Na aula: aberto aos 29 min e enviado\n   aos 31 min (o link vale 30, CA5).\n\n3. Duplo clique no botão de envio gastando\n   a cota de pedidos por hora.\n\nOs seus achados podem ser outros.')]),
        S('p11', '🏁', 'Fechar a aula',
          ['É uma versão zero: sem ferramentas, scripts nem MCP.', 'Sem pedir Gherkin, o formato veio passo a passo.', 'Agora o QA revisa tudo e decide: executar na mão, automatizar ou pedir ajuste.'],
          'Uma versão zero de agente, que você sabe revisar.',
          [V('o que você montou', '[x] agente.md (papel, objetivo, passos, saída)\n[x] instrucoes.md (guardrails)\n[x] skill: gerar plano de testes\n[x] skill: revisar plano de testes\n[x] entrada fictícia: LOJA-201\n[x] 1 erro real achado e corrigido\n[x] plano + revisão salvos em planos/\n\nNão é um agente pronto para o projeto.\nÉ a anatomia de um agente.')]),
        S('p12', '🧪', 'Extra 1: por que veio sem Gherkin?',
          ['O agente usou passo a passo porque o prompt não pediu formato.', 'Copie o prompt e cole na conversa para pedir Gherkin.', 'Compare os dois arquivos: o conteúdo é o mesmo, muda a escrita.'],
          'Você viu que o formato sai como você pedir.',
          [C('prompt 5: conversa do Antigravity', '@LOJA-201-recuperar-senha.md gerar o plano de testes com os cenários em Gherkin (Dado, Quando, Então) e salvar em planos/LOJA-201-gherkin.md')],
          tip='Este passo foi acrescentado para fechar o raciocínio. Não foi feito em aula.', extra=True),
        S('p13', '🧭', 'Extra 2: e depois?',
          ['Guardrail: teste de verdade. Peça algo proibido, por exemplo inventar um critério, e veja se ele recusa.', 'Repita a execução mais de uma vez e compare com um checklist.', 'Ferramentas e MCP: o instrutor deixou para uma etapa avançada.', 'Mantenha sempre a revisão humana contra a US.'],
          'Você sabe o que faltaria para confiar no agente.',
          [V('próximos passos (não vistos em aula)', '1. Forçar um pedido proibido.\n2. Rodar de novo e comparar.\n3. Conferir contra a US, sempre.\n4. Só depois pensar em ferramentas e MCP.')],
          tip='Também não foi visto na prática da aula. A teoria sim.', extra=True),
    ],
}

# ---------------------------------------------------------------- Playwright: arquivos do projeto (Dia 1 e Dia 2)
BDD_JS = '''import { createBdd } from 'playwright-bdd';

// Cria as palavras Given, When e Then que usamos nos arquivos de steps
export const { Given, When, Then } = createBdd();'''

GITIGNORE = '''node_modules/
.env
.features-gen/
test-results/
playwright-report/'''

EXT_JSON = '''{
  "recommendations": [
    "ms-playwright.playwright",
    "alexkrechik.cucumberautocomplete"
  ]
}'''

SETTINGS_JSON = '''{
  // Liga cada frase da .feature ao step correspondente (Ctrl+clique)
  "cucumberautocomplete.steps": ["steps/**/*.js"],
  "cucumberautocomplete.strictGherkinCompletion": false,
  "cucumberautocomplete.strictGherkinValidation": false,

  // Academia: recursos de IA do VS Code desligados (IA é proibida no desafio)
  "chat.disableAIFeatures": true
}'''

PACKAGE_JSON = '''{
  "name": "academia-playwright",
  "version": "1.0.0",
  "description": "Projeto da Academia de Automação: Playwright + Cucumber",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "bddgen && playwright test",
    "test:headed": "bddgen && playwright test --headed",
    "test:ui": "bddgen && playwright test --ui",
    "report": "playwright show-report"
  },
  "devDependencies": {
    "@playwright/test": "1.66.0",
    "playwright-bdd": "9.2.1"
  }
}'''

CONFIG_JS = '''import { defineConfig } from '@playwright/test';
import { defineBddConfig } from 'playwright-bdd';

// Lê o arquivo .env (se ele existir) e coloca os valores em process.env
try {
  process.loadEnvFile();
} catch {
  // Sem .env: tudo bem, os testes que não precisam de login rodam normalmente
}

// Onde estão as features (Gherkin) e os steps (JavaScript)
const testDir = defineBddConfig({
  features: 'features/**/*.feature',
  steps: ['steps/**/*.js', 'support/**/*.js'],
  language: 'pt',
});

export default defineConfig({
  testDir,
  workers: 2,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  // noCopyPrompt: tira do relatório o botão que copia o erro para colar numa IA
  reporter: [['list'], ['html', { open: 'never', noCopyPrompt: true }]],
  use: {
    baseURL: 'https://projeto-front-automacao.vercel.app',
    actionTimeout: 20_000, // clicar, preencher e chamar a API: espera até 20 s
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
});'''

ACESSO_FEATURE = '''# language: pt
@acesso
Funcionalidade: Acesso à plataforma Testa aí QA
  Como aluno da academia
  Quero abrir a plataforma
  Para começar a praticar automação

  Cenário: Abrir a tela de login
    Dado que acesso a plataforma
    Então vejo o título "Testa aí QA - Plataforma de Teste"
    E vejo o botão "Entrar"'''

ACESSO_STEPS_D1 = '''import { expect } from '@playwright/test';
import { Given, Then } from '../support/bdd.js';

Given('que acesso a plataforma', async ({ page }) => {
  await page.goto('/');
});

Then('vejo o título {string}', async ({ page }, titulo) => {
  await expect(page.getByRole('heading', { name: titulo })).toBeVisible();
});

Then('vejo o botão {string}', async ({ page }, nome) => {
  await expect(page.getByRole('button', { name: nome })).toBeVisible();
});'''

CODEGEN = 'npx playwright codegen https://projeto-front-automacao.vercel.app'

P['08'] = {
    'title': 'Prática da aula 8: Playwright, ambiente e primeiro teste BDD',
    'intro': 'Você vai montar do zero o projeto academia-playwright e rodar o primeiro teste verde, na ordem da aula. Digite ou cole você mesmo: sem IA para gerar código nesta prática. Reserve de 40 a 60 minutos e cerca de 600 MB de disco.',
    'steps': [
        S('p1', '🧰', 'Instalar o básico',
          ['Instale o Node.js (a versão LTS mais recente) pelo site oficial. Não marque o Chocolatey.', 'Instale o Visual Studio Code. No instalador, marque "Abrir com Code".', 'Instale o Git com a instalação padrão.', 'Feche e reabra o PowerShell e rode os comandos do terminal.'],
          'Os quatro comandos mostram uma versão, sem erro.',
          [C('PowerShell', 'node -v\nnpm -v\ngit --version\ncode -v')],
          tip='A aula disse Node 20 ou superior. A documentação do Playwright de 18/12/2026 lista Node 22, 24 ou 26. Na dúvida, use o LTS mais novo.'),
        S('p2', '📁', 'Criar a pasta do projeto',
          ['Crie a pasta academia-playwright.', 'No VS Code: File, Open Folder, e escolha essa pasta.', 'Ligue File, Auto Save. Evita rodar comandos em arquivo não salvo.', 'Abra o terminal do VS Code (Terminal, New Terminal).'],
          'Pasta vazia aberta no VS Code, com Auto Save ligado.',
          [V('como deve estar', 'academia-playwright/     <- aberta no VS Code\n  (vazia)')],
          tip='Rodar npm install ou npx bddgen sem salvar o arquivo foi um dos erros mais comuns da turma.'),
        S('p3', '📦', 'Criar o package.json',
          ['Crie o arquivo package.json na raiz.', 'Cole o conteúdo do terminal e salve.', 'Repare no type module, nos scripts e nas versões fixas, sem ^ nem ~.'],
          'package.json salvo na raiz.',
          [C('package.json', PACKAGE_JSON)],
          tip='Versões fixas fazem a turma toda rodar exatamente a mesma coisa.'),
        S('p4', '⬇️', 'Instalar as dependências e o navegador',
          ['No terminal do VS Code, rode os comandos.', 'Espere terminar: o download do navegador pode demorar.', 'Apareceram a pasta node_modules e o arquivo package-lock.json.'],
          'Dependências e Chromium instalados.',
          [C('terminal do VS Code', 'npm install\nnpx playwright install chromium\n\n# Plano B (se o download do Chromium travar):\nnpx playwright install --force chromium')],
          tip='npm instala o que está no package.json. npx executa um programa direto, sem instalar no computador inteiro.'),
        S('p5', '⚙️', 'Configurar o Playwright',
          ['Crie playwright.config.js na raiz. É .js, não .json: ele precisa executar lógica.', 'Cole, salve e leia os comentários.', 'Entenda os tempos: 60 s por teste, 10 s por verificação e 20 s por ação.'],
          'playwright.config.js salvo.',
          [C('playwright.config.js', CONFIG_JS)],
          tip='Plano C: se o Chromium nunca baixar, acrescente channel: \'msedge\' dentro de use, logo abaixo de baseURL (no Mac, channel: \'chrome\').'),
        S('p6', '🧱', 'Criar os arquivos de apoio',
          ['Crie support/bdd.js: ele cria Given, When e Then uma vez só.', 'Crie .gitignore na raiz.', 'Crie a pasta .vscode com extensions.json e settings.json.', 'Use as abas do terminal para copiar cada arquivo.'],
          'Quatro arquivos de apoio criados.',
          [C('support/bdd.js', BDD_JS), C('.gitignore', GITIGNORE), C('.vscode/extensions.json', EXT_JSON), C('.vscode/settings.json', SETTINGS_JSON)],
          tip='Em settings.json, chat.disableAIFeatures precisa ser true. A turma achou um false copiado errado ao vivo.'),
        S('p7', '🚦', 'Checkpoint 1: confirmar a instalação',
          ['Rode o comando no terminal do VS Code.', 'Compare com a saída esperada.'],
          'Version 1.66.0 no terminal.',
          [C('terminal do VS Code', 'npx playwright --version\n# Saída esperada: Version 1.66.0')],
          tip='Se aparecer "Playwright requires Node.js 20+", atualize o Node e reabra o terminal.'),
        S('p8', '🥒', 'Escrever a primeira feature',
          ['Crie a pasta features na raiz do projeto (não dentro de .vscode).', 'Crie features/acesso.feature e cole o texto.', 'Confira a primeira linha: # language: pt, com # e espaço.', 'Salve.'],
          'Feature salva em features/.',
          [C('features/acesso.feature', ACESSO_FEATURE)],
          tip='O Gherkin diferencia maiúsculas e acentos: Funcionalidade e Cenário, não funcionalidade e Cenario.'),
        S('p9', '🔄', 'Rodar o bddgen',
          ['Rode o comando.', 'Leia a saída: Missing step definitions: 3.', 'Isso não é erro de instalação. O Gherkin foi lido e faltam os steps.', 'Se não apareceu nada, salve o arquivo e rode de novo.'],
          'O bddgen lista 3 steps que faltam e mostra o esqueleto.',
          [C('terminal do VS Code', 'npx bddgen\n# Saída esperada: Missing step definitions: 3')]),
        S('p10', '🧩', 'Escrever o primeiro step',
          ['Crie a pasta steps e o arquivo steps/acesso.steps.js.', 'Cole o código. Cada frase da feature vira uma função.', 'A frase tem que ser idêntica à da feature, até o acento.', 'O texto entre aspas vira o parâmetro {string}.'],
          'Os 3 steps escritos.',
          [C('steps/acesso.steps.js', ACESSO_STEPS_D1)],
          tip='Na tela da aula, os steps usaram getByTestId. A versão final do instrutor usa getByRole com os parâmetros, que é esta.'),
        S('p11', '🔦', 'Descobrir os elementos com o Codegen',
          ['Rode o comando. Abre o navegador e o Playwright Inspector.', 'Desligue o botão Record.', 'Clique em Pick Locator e aponte para o título e para o botão Entrar.', 'Veja o locator que o Playwright sugere e feche o navegador.'],
          'Você viu como o Playwright identifica os elementos da tela.',
          [C('terminal do VS Code', CODEGEN)],
          tip='O Codegen não é IA. É uma ferramenta do Playwright que lê o HTML da página.'),
        S('p12', '🩺', 'Quando der erro: os 7 erros da turma',
          ['Leia esta lista só se algo falhar.', 'Salve todos os arquivos antes de rodar de novo.', 'Reabra o terminal depois de instalar qualquer programa.'],
          'Você sabe onde olhar antes de pedir ajuda.',
          [V('sintoma, causa e correção', 'bddgen não imprime nada\n  -> arquivo não salvo. Salve e ligue o Auto Save.\n\nbdd is not defined\n  -> o nome do arquivo foi colado na linha 1. Comece no import.\n\nErro de sintaxe ou extensão\n  -> arquivo salvo com extensão errada. Confira package.json,\n     settings.json e playwright.config.js.\n\nArquivo não encontrado na raiz\n  -> features/ dentro de .vscode, ou "suport" com 1 p.\n\nErro na feature\n  -> falta # ou espaço em "# language: pt", ou espaço antes de ":".\n\nPalavras sem cor\n  -> minúscula em Funcionalidade ou falta de acento em Cenário.\n\nPlaywright requires Node.js 20+\n  -> Node antigo. Atualize para o LTS e reabra o terminal.')]),
        S('p13', '🟢', 'Primeiro teste verde',
          ['Rode o comando.', 'Ele roda o bddgen e depois o playwright test.', 'Espere a linha 1 passed.'],
          '1 passed no terminal.',
          [C('terminal do VS Code', 'npm test\n# Saída esperada: 1 passed')],
          tip='Fim do Dia 1: ambiente, projeto, uma feature, um arquivo de steps e um teste verde.'),
        S('p14', '🔁', 'Extra 1: o ciclo que você acabou de fazer',
          ['Olhe os 4 passos que você repetiu.', 'Esse mesmo ciclo vale para qualquer teste novo.'],
          'Você sabe o ciclo de memória.',
          [V('o ciclo do BDD com Playwright', '1. Feature    escreva o cenário em Gherkin\n2. bddgen     converte e mostra os steps que faltam\n3. Steps      cada frase vira uma função JavaScript\n4. npm test   roda tudo e gera o relatório')],
          tip='Este passo foi acrescentado para fechar o raciocínio. O ciclo foi retomado na aula seguinte.', extra=True),
        S('p15', '👀', 'Extra 2: ver o teste acontecendo',
          ['Rode a versão com o navegador visível.', 'Depois, o modo visual, que deixa andar passo a passo.', 'Por fim, abra o relatório HTML.'],
          'Você viu o teste rodar e abriu o relatório.',
          [C('terminal do VS Code', 'npm run test:headed\nnpm run test:ui\nnpm run report')],
          tip='Estes scripts já existem no seu package.json, mas não foram usados na prática da aula.', extra=True),
    ],
}

# ---------------------------------------------------------------- Aula 09
ENV_EXAMPLE = '''# Copie este arquivo para ".env" e coloque o SEU usuário do site
USUARIO_EMAIL=seu.email@example.com
USUARIO_SENHA=sua_senha'''

LOGIN_FEATURE_MEIO = '''# language: pt
@login
Funcionalidade: Login na plataforma Testa aí QA
  Como aluno da academia
  Quero entrar na plataforma com o meu usuário
  Para praticar automação de testes

  Cenário: Login com sucesso
    Dado que acesso a plataforma
    Quando faço login com o meu usuário do arquivo .env
    Então vejo a página inicial da plataforma'''

LOGIN_STEPS_MEIO = '''import { expect } from '@playwright/test';
import { When, Then } from '../support/bdd.js';

When('faço login com o meu usuário do arquivo .env', async ({ page }) => {
  await page.getByLabel('E-mail').fill(process.env.USUARIO_EMAIL);
  await page.getByLabel('Senha').fill(process.env.USUARIO_SENHA);
  await page.getByRole('button', { name: 'Entrar' }).click();
});

Then('vejo a página inicial da plataforma', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Bem-vindo ao Testa aí QA' })).toBeVisible();
});'''

LOGIN_FEATURE_FIM = '''# language: pt
@login
Funcionalidade: Login na plataforma Testa aí QA
  Como aluno da academia
  Quero entrar na plataforma com o meu usuário
  Para praticar automação de testes

  Contexto:
    Dado que acesso a plataforma

  Cenário: Login com sucesso
    Quando faço login com o meu usuário do arquivo .env
    Então vejo a página inicial da plataforma

  Esquema do Cenário: Login inválido: <situacao>
    Quando faço login com o e-mail "<email>" e a senha "<senha>"
    Então vejo a mensagem "<mensagem>"

    Exemplos:
      | situacao     | email                      | senha     | mensagem                    |
      | senha errada | academia.aluno@example.com | Errada123 | Usuário ou senha inválidos. |
      | e-mail vazio |                            | Senha123  | E-mail é obrigatório.       |
      | senha vazia  | academia.aluno@example.com |           | Senha é obrigatório.        |'''

# Versão de transição (antes do POM): derivada da versão final, trocando as chamadas à LoginPage pelos locators diretos.
LOGIN_STEPS_ESQUEMA = '''import { expect } from '@playwright/test';
import { When, Then } from '../support/bdd.js';

When('faço login com o meu usuário do arquivo .env', async ({ page }) => {
  await page.getByLabel('E-mail').fill(process.env.USUARIO_EMAIL);
  await page.getByLabel('Senha').fill(process.env.USUARIO_SENHA);
  await page.getByRole('button', { name: 'Entrar' }).click();
});

When('faço login com o e-mail {string} e a senha {string}', async ({ page }, email, senha) => {
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha').fill(senha);
  await page.getByRole('button', { name: 'Entrar' }).click();
});

Then('vejo a página inicial da plataforma', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Bem-vindo ao Testa aí QA' })).toBeVisible();
});'''

COMUM_STEPS = '''import { expect } from '@playwright/test';
import { Then } from '../support/bdd.js';

// Steps que servem para várias features

Then('vejo a mensagem {string}', async ({ page }, mensagem) => {
  await expect(page.getByText(mensagem)).toBeVisible();
});'''

LOGIN_PAGE = '''export class LoginPage {
  constructor(page) {
    this.page = page;
    this.campoEmail = page.getByLabel('E-mail');
    this.campoSenha = page.getByLabel('Senha');
    this.botaoEntrar = page.getByRole('button', { name: 'Entrar' });
  }

  async acessar() {
    await this.page.goto('/');
  }

  async fazerLogin(email, senha) {
    await this.campoEmail.fill(email);
    await this.campoSenha.fill(senha);
    await this.botaoEntrar.click();
  }
}'''

HOME_PAGE = '''export class HomePage {
  constructor(page) {
    this.page = page;
    this.titulo = page.getByRole('heading', { name: 'Bem-vindo ao Testa aí QA' });
  }
}'''

ACESSO_STEPS_D2 = '''import { expect } from '@playwright/test';
import { Given, Then } from '../support/bdd.js';
import { LoginPage } from '../pages/LoginPage.js';

Given('que acesso a plataforma', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.acessar();
});

Then('vejo o título {string}', async ({ page }, titulo) => {
  await expect(page.getByRole('heading', { name: titulo })).toBeVisible();
});

Then('vejo o botão {string}', async ({ page }, nome) => {
  await expect(page.getByRole('button', { name: nome })).toBeVisible();
});'''

LOGIN_STEPS_FIM = '''import { expect } from '@playwright/test';
import { When, Then } from '../support/bdd.js';
import { LoginPage } from '../pages/LoginPage.js';
import { HomePage } from '../pages/HomePage.js';

When('faço login com o meu usuário do arquivo .env', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.fazerLogin(process.env.USUARIO_EMAIL, process.env.USUARIO_SENHA);
});

When('faço login com o e-mail {string} e a senha {string}', async ({ page }, email, senha) => {
  const loginPage = new LoginPage(page);
  await loginPage.fazerLogin(email, senha);
});

Then('vejo a página inicial da plataforma', async ({ page }) => {
  const homePage = new HomePage(page);
  await expect(homePage.titulo).toBeVisible();
});'''

CLASSE_PESSOA = '''class Pessoa {
  constructor(nome) {
    this.nome = nome;
  }

  apresentar() {
    console.log('Oi, eu sou ' + this.nome);
  }
}

const ana = new Pessoa('Ana');
const bia = new Pessoa('Bia');
ana.apresentar(); // Oi, eu sou Ana'''

P['09'] = {
    'title': 'Prática da aula 9: Playwright, login com .env, Gherkin e Page Object Model',
    'intro': 'Você parte do projeto academia-playwright do Dia 1 e chega aos 5 testes verdes com Page Object Model, na ordem da aula. Sem IA para gerar código. Se vier de um .zip, rode npm install e npx playwright install chromium, e recrie o .env.',
    'steps': [
        S('p1', '🏁', 'Conferir o ponto de partida',
          ['Abra o projeto academia-playwright do Dia 1.', 'Abra steps/acesso.steps.js.', 'Confirme que os textos vêm dos parâmetros titulo e nome, e não estão escritos fixos.', 'Rode npm test: o teste do Dia 1 passa.'],
          'O teste de acesso passa (1 passed).',
          [C('steps/acesso.steps.js', ACESSO_STEPS_D1), C('terminal do VS Code', 'npm test')],
          tip='Quem passa o valor é a feature, tudo que vai entre aspas. O mesmo step vale para Entrar, Login ou Cadastro, sem JavaScript novo.'),
        S('p2', '🐞', 'Rodar uma tag em modo debug',
          ['Rode o comando só para a tag @acesso, com o debug ligado.', 'No Inspector, ande passo a passo.', 'Se o terminal travar, aperte Ctrl+C ou feche o navegador.'],
          'Você viu o teste andar um passo de cada vez.',
          [C('terminal do VS Code', 'npm test -- -g "@acesso" --debug')],
          tip='Digite na aba Terminal, não na aba Problemas. E um acento diferente entre feature e step (titulo × título) quebra o teste.'),
        S('p3', '🔬', 'Inspecionar a página no DevTools',
          ['Abra a plataforma no navegador e aperte F12.', 'Clique na seta do DevTools e aponte para o campo E-mail e para o botão Entrar.', 'Leia as tags e os atributos: label, input, placeholder, name e data-testid.', 'Na aba Accessibility, veja o role do botão: button.'],
          'Você sabe achar o papel e o texto de um elemento.',
          [V('ordem de preferência dos locators', '1  getByRole    page.getByRole(\'button\', { name: \'Entrar\' })\n2  getByLabel   page.getByLabel(\'E-mail\')\n3  getByText    page.getByText(mensagem)\n4  getByTestId  page.getByTestId(\'header-user-name\')\n5  locator      page.locator(\'#id\')   (último recurso)\n\nQuanto mais parecido com o que o usuário vê, melhor.\nStrict mode: se achar 3 botões, o teste falha de propósito.')],
          tip='Um bom locator identifica exatamente um elemento e não depende de detalhes frágeis, como estilo.'),
        S('p4', '🔦', 'Testar locators no Codegen',
          ['Rode o comando para abrir o Codegen.', 'Desligue o Record: ele grava cliques demais.', 'Digite cada locator na caixa Locator e veja o elemento piscar.', 'Anote as duas ações do login: fill() digita e click() clica.'],
          'Você confirmou que cada locator acha um elemento só.',
          [C('terminal do VS Code', CODEGEN), C('locators para testar', "getByLabel('E-mail')\ngetByLabel('Senha')\ngetByRole('button', { name: 'Entrar' })")],
          tip='O Codegen é a lupa. O código final quem escreve é você.'),
        S('p5', '🪪', 'Criar a conta de treino (dados fictícios)',
          ['Na plataforma, abra a aba Cadastro.', 'Invente tudo: e-mail @example.com, CPF de 11 dígitos inventado e senha simples só de treino.', 'Guarde e-mail e senha para o próximo passo.', 'Nunca use dado real: o banco é compartilhado pela turma.'],
          'Uma conta de treino criada.',
          [V('regra dos dados', 'e-mail ..... nome.academia@example.com (inventado)\nCPF ........ 11 dígitos inventados\nsenha ...... só de treino, que você não usa em mais lugar nenhum\n\nBanco compartilhado = tudo fictício. LGPD vale no treino também.')]),
        S('p6', '🔐', 'Criar o .env.example e o .env',
          ['Crie .env.example na raiz, só com valores de exemplo.', 'Copie para .env, com esse nome exato. Cuidado: o Windows pode criar .env.txt.', 'Troque pelos dados da sua conta de treino.', 'Confira se .env está no .gitignore.'],
          '.env com a sua conta de treino e .gitignore protegendo.',
          [C('.env.example', ENV_EXAMPLE), C('.gitignore (conferir)', GITIGNORE)],
          tip='Se aparecer erro 429, espere 1 minuto. A API limita cerca de 8 tentativas de login em menos de 1 minuto.'),
        S('p7', '🥒', 'Escrever o primeiro cenário de login',
          ['Primeiro a feature, depois os steps.', 'Crie features/login.feature e cole.', 'Rode o bddgen: aparecem só 2 steps novos. O "Dado que acesso a plataforma" já existe e é reaproveitado.'],
          'bddgen mostra 2 steps faltando.',
          [C('features/login.feature', LOGIN_FEATURE_MEIO), C('terminal do VS Code', 'npx bddgen')]),
        S('p8', '🧩', 'Escrever os steps do login e o Checkpoint 1',
          ['Crie steps/login.steps.js e cole.', 'Os valores vêm de process.env. Os nomes das variáveis precisam ser idênticos aos do .env.', 'Rode npm test: Abrir a tela de login e Login com sucesso passam.'],
          '2 passed no terminal. É o Checkpoint 1 (dia2-meio).',
          [C('steps/login.steps.js', LOGIN_STEPS_MEIO), C('terminal do VS Code', 'npm test\n# Saída esperada: 2 passed')],
          tip='Erro "expected string, got undefined": o .env não está na raiz, virou .env.txt ou tem nome de variável diferente.'),
        S('p9', '🗂️', 'Contexto e Esquema do Cenário',
          ['Troque o conteúdo de features/login.feature pela versão final.', 'Contexto: roda o Dado antes de cada cenário, inclusive de cada linha dos Exemplos.', 'Esquema do Cenário: uma estrutura mais uma tabela vira vários testes.', 'A coluna situacao só dá nome ao teste no terminal e no relatório.', 'Rode npx bddgen: faltam 2 steps novos.'],
          'Feature final salva; o bddgen pede os steps do login inválido.',
          [C('features/login.feature (versão final)', LOGIN_FEATURE_FIM), C('terminal do VS Code', 'npx bddgen')],
          tip='# comenta; @tag permite filtrar: npm test -- -g "@login".'),
        S('p10', '♻️', 'Steps do esquema e step compartilhado',
          ['Atualize steps/login.steps.js com o novo step de e-mail e senha.', 'Crie steps/comum.steps.js: a mensagem na tela serve para várias features.', 'Se aparecer "Multiple step definitions", apague a definição duplicada.', 'Rode npm test: 5 testes, e os 3 negativos passam verdes.'],
          '5 passed, com os testes negativos verdes.',
          [C('steps/login.steps.js', LOGIN_STEPS_ESQUEMA), C('steps/comum.steps.js', COMUM_STEPS), C('terminal do VS Code', 'npm test')],
          tip='Teste negativo passa quando o sistema bloqueia e mostra a mensagem certa. A versão do login.steps.js deste passo foi montada a partir da final, com os locators diretos, como antes do Page Object.'),
        S('p11', '🏗️', 'Entender classes e o Page Object Model',
          ['Leia o exemplo da classe Pessoa: molde e objetos.', 'O problema: os mesmos locators repetidos em vários steps. Se o rótulo mudar, é preciso corrigir em todos.', 'A solução: cada página vira uma classe, com locators e ações.', 'Locator não leva await no constructor: é uma receita, a busca só acontece na ação.'],
          'Você entendeu por que cada página vira uma classe.',
          [C('classe de exemplo', CLASSE_PESSOA), V('três camadas', 'features/   o que testar, em Gherkin\nsteps/      liga cada frase aos métodos das páginas\npages/      locators e ações de cada tela')]),
        S('p12', '📄', 'Criar a LoginPage e a HomePage',
          ['Crie a pasta pages na raiz.', 'Crie pages/LoginPage.js e pages/HomePage.js.', 'Dentro dos métodos use sempre this.page, this.campoEmail e this.botaoEntrar.'],
          'Duas páginas criadas, ainda sem uso.',
          [C('pages/LoginPage.js', LOGIN_PAGE), C('pages/HomePage.js', HOME_PAGE)],
          tip='Esquecer o this. dá "ReferenceError: page is not defined".'),
        S('p13', '🔧', 'Refatorar os steps para usar as páginas',
          ['Atualize steps/acesso.steps.js e steps/login.steps.js.', 'Os steps passam a chamar os métodos das páginas, sem locators.', 'Nenhuma funcionalidade nova: é só reorganizar. comum.steps.js continua igual.'],
          'Steps delegando às páginas.',
          [C('steps/acesso.steps.js', ACESSO_STEPS_D2), C('steps/login.steps.js', LOGIN_STEPS_FIM)]),
        S('p14', '🟢', 'Rodar tudo: Checkpoint 2',
          ['Rode npm test sem filtro.', 'Conte os testes: 1 de acesso, 1 de login com sucesso e 3 do esquema.', 'Se algo quebrar, volte um arquivo por vez.'],
          '5 passed. É o Checkpoint 2 (dia2-fim).',
          [C('terminal do VS Code', 'npm test\n# Saída esperada: 5 passed')],
          tip='Refatorar é mudar a organização mantendo todos os testes verdes.'),
        S('p15', '📝', 'Exercícios opcionais do fim de semana',
          ['Exercício 1: crie uma feature com a tag @exercicio-dia2, Contexto e Esquema do Cenário, testando dois casos novos.', 'Exercício 2: sem código, responda em comentários # na própria feature.', 'Antes da próxima aula, crie uma conta gratuita no GitHub.'],
          'Você sabe o que praticar sozinho.',
          [V('exercícios opcionais', 'Exercício 1: mais casos\n  tag @exercicio-dia2, Contexto e Esquema do Cenário\n  caso 1: e-mail e senha vazios\n  caso 2: usuário que não existe\n  Nenhum step novo é necessário.\n  Pronto quando: npm test -- --grep "@exercicio-dia2" mostrar 2 passed\n\nExercício 2: pense e responda (sem código)\n  Onde mora o step "vejo a mensagem {string}"?\n  O que muda no projeto com POM se o botão Entrar mudar de nome?')],
          tip='Sem IA para gerar código nas práticas e no desafio final.'),
        S('p16', '🧪', 'Extra: o que o POM te deu',
          ['Em pages/LoginPage.js, troque o nome do botão por "Entrar2" e rode npm test.', 'Veja os testes de login falharem.', 'Volte para "Entrar" em um lugar só e rode de novo: tudo verde.'],
          'Você sentiu o ganho: uma mudança, um arquivo.',
          [V('o experimento', 'Antes do POM:  trocar o rótulo = mexer em vários steps\nCom o POM:     trocar o rótulo = mexer em pages/LoginPage.js\n\nDesfaça no fim: o nome certo é "Entrar".')],
          tip='Este experimento foi acrescentado para fechar o raciocínio. Não foi feito em aula.', extra=True),
    ],
}

# ---------------------------------------------------------------- Aula 10: Playwright Dia 3 (Cadastro, Quebra e Conserta, Git/GitHub)
P['10'] = {
    'title': 'Prática da aula 10: cadastro com ctx, quebra e conserta e Git/GitHub',
    'intro': 'Você vai evoluir o projeto do Dia 2 (5 passed) para 7 cenários verdes: criar a mochila ctx, o gerador de usuário fictício, a CadastroPage, os dois cenários de cadastro (feliz e sem aceitar termos), praticar o Ritual Quebra e Conserta no HTML Report e subir o projeto para o GitHub.',
    'steps': [
        S('p1', '🎒', 'Criar a mochila de contexto ctx em support/bdd.js',
          ['Abra support/bdd.js no projeto academia-playwright.', 'Substitua o conteúdo pelo código que estende test como base e cria a fixture ctx.', 'Confirme que a última linha chama createBdd(test) passando o test estendido.'],
          'support/bdd.js pronto para entregar ctx vazio a cada cenário.',
          [C('support/bdd.js', "import { test as base, createBdd } from 'playwright-bdd';\n\nexport const test = base.extend({\n  ctx: async ({}, use) => {\n    await use({});\n  },\n});\n\nexport const { Given, When, Then } = createBdd(test);")],
          tip='Se esquecer de passar test dentro de createBdd(test), ctx chega undefined nos steps.'),
        S('p2', '🧪', 'Criar o gerador de massa fictícia em support/dados.js',
          ['Crie o arquivo support/dados.js.', 'Cole a função gerarUsuario() que usa Date.now(), Math.random() e slice(-11).', 'Use sempre dados fictícios: o banco da plataforma é compartilhado por toda a turma (LGPD).'],
          'support/dados.js gera um e-mail e um CPF fictícios únicos a cada execução.',
          [C('support/dados.js', "export function gerarUsuario() {\n  const numero = `${Date.now()}${Math.floor(Math.random() * 100)}`;\n\n  return {\n    nome: 'Aluno',\n    sobrenome: 'Academia',\n    email: `academia.${numero}@example.com`,\n    senha: 'Senha@123',\n    cpf: numero.slice(-11),\n    dataNascimento: '2000-01-15',\n    telefone: '11000000000',\n    cep: '01001000',\n    rua: 'Rua da Academia',\n    numero: '100',\n    complemento: 'Sala 1',\n    bairro: 'Centro',\n    cidade: 'São Paulo',\n    estado: 'São Paulo',\n  };\n}")],
          tip='O e-mail foi padronizado com @example.com pela regra do guia (em aula usou-se @teste.com).'),
        S('p3', '📄', 'Criar pages/CadastroPage.js com fill, check e selectOption',
          ['Crie pages/CadastroPage.js dentro da pasta pages/ (não dentro de support/).', 'Repare no { exact: true } do campo Nome: sem ele, getByLabel("Nome") casa também com Sobrenome e dá strict mode violation.', 'Note que preencher() e aceitarTermos() ficam separados para permitir o cenário negativo depois.'],
          'Classe CadastroPage criada com os 21 locators e 5 métodos modulares.',
          [C('pages/CadastroPage.js', "export class CadastroPage {\n  constructor(page) {\n    this.page = page;\n    this.botaoAbaCadastro = page.getByRole('button', { name: 'Cadastro' });\n    this.campoNome = page.getByLabel('Nome', { exact: true });\n    this.campoSobrenome = page.getByLabel('Sobrenome');\n    this.campoCpf = page.getByLabel('CPF');\n    this.campoNascimento = page.getByLabel('Data de nascimento');\n    this.campoTelefone = page.getByLabel('Telefone');\n    this.opcaoMasculino = page.getByLabel('Masculino');\n    this.opcaoSenhor = page.getByLabel('Quero ser chamado de Sr.');\n    this.campoCep = page.getByLabel('CEP');\n    this.campoRua = page.getByLabel('Rua');\n    this.campoNumero = page.getByLabel('Número');\n    this.campoComplemento = page.getByLabel('Complemento');\n    this.campoBairro = page.getByLabel('Bairro');\n    this.campoCidade = page.getByLabel('Cidade');\n    this.seletorEstado = page.getByLabel('Estado');\n    this.caixaTermos = page.getByLabel('Aceito participar dos fluxos de teste da plataforma');\n    this.campoEmail = page.getByLabel('E-mail');\n    this.campoSenha = page.getByLabel('Senha');\n    this.botaoCriar = page.getByRole('button', { name: 'Criar usuário' });\n    this.mensagemConfirmacao = page.getByTestId('success-modal-message');\n    this.botaoEntendi = page.getByRole('button', { name: 'Entendi' });\n  }\n  async abrir() { await this.botaoAbaCadastro.click(); }\n  async preencher(u) {\n    await this.campoNome.fill(u.nome);\n    await this.campoSobrenome.fill(u.sobrenome);\n    await this.campoCpf.fill(u.cpf);\n    await this.campoNascimento.fill(u.dataNascimento);\n    await this.campoTelefone.fill(u.telefone);\n    await this.opcaoMasculino.check();\n    await this.opcaoSenhor.check();\n    await this.campoCep.fill(u.cep);\n    await this.campoRua.fill(u.rua);\n    await this.campoNumero.fill(u.numero);\n    await this.campoComplemento.fill(u.complemento);\n    await this.campoBairro.fill(u.bairro);\n    await this.campoCidade.fill(u.cidade);\n    await this.seletorEstado.selectOption(u.estado);\n    await this.campoEmail.fill(u.email);\n    await this.campoSenha.fill(u.senha);\n  }\n  async aceitarTermos() { await this.caixaTermos.check(); }\n  async enviar() { await this.botaoCriar.click(); }\n  async fecharConfirmacao() { await this.botaoEntendi.click(); }\n}")]),
        S('p4', '🏠', 'Adicionar saudacao na HomePage e step em comum.steps.js',
          ['Em pages/HomePage.js, adicione this.saudacao = page.getByTestId("header-user-name").', 'Em steps/comum.steps.js, acrescente o step Then("vejo a saudação com o meu nome", ...) lendo ctx.usuario.nome.'],
          'HomePage e comum.steps.js prontos para validar a saudação dinâmica.',
          [C('pages/HomePage.js', "export class HomePage {\n  constructor(page) {\n    this.page = page;\n    this.titulo = page.getByRole('heading', { name: 'Bem-vindo ao Testa aí QA' });\n    this.saudacao = page.getByTestId('header-user-name');\n  }\n}"), C('steps/comum.steps.js', "import { expect } from '@playwright/test';\nimport { Then } from '../support/bdd.js';\nimport { HomePage } from '../pages/HomePage.js';\n\nThen('vejo a mensagem {string}', async ({ page }, mensagem) => {\n  await expect(page.getByText(mensagem)).toBeVisible();\n});\n\nThen('vejo a saudação com o meu nome', async ({ page, ctx }) => {\n  const homePage = new HomePage(page);\n  await expect(homePage.saudacao).toHaveText(`Bem-vindo, ${ctx.usuario.nome}!`);\n});")],
          tip='Use crase (`) na string para a interpolação ${ctx.usuario.nome} funcionar.'),
        S('p5', '📝', 'Criar features/cadastro.feature e steps/cadastro.steps.js',
          ['Crie features/cadastro.feature com Contexto e o cenário Cadastro com sucesso.', 'Crie steps/cadastro.steps.js ligando abrir, preencher com ctx.usuario, aceitarTermos, enviar, conferir modal e fechar com not.toBeVisible().'],
          'Feature e steps do cadastro feliz criados.',
          [C('features/cadastro.feature', '# language: pt\n@cadastro\nFuncionalidade: Cadastro de usuário\n  Como visitante da plataforma\n  Quero criar o meu usuário\n  Para acessar os módulos de prática\n\n  Contexto:\n    Dado que acesso a plataforma\n    E abro o formulário de cadastro\n\n  Cenário: Cadastro com sucesso\n    Quando preencho o cadastro com dados válidos\n    E envio o cadastro\n    Então vejo a confirmação do cadastro com o meu nome\n    E fecho a confirmação do cadastro\n    E vejo a saudação com o meu nome'), C('steps/cadastro.steps.js', "import { expect } from '@playwright/test';\nimport { Given, When, Then } from '../support/bdd.js';\nimport { CadastroPage } from '../pages/CadastroPage.js';\nimport { gerarUsuario } from '../support/dados.js';\n\nGiven('abro o formulário de cadastro', async ({ page }) => {\n  const cadastroPage = new CadastroPage(page);\n  await cadastroPage.abrir();\n});\n\nWhen('preencho o cadastro com dados válidos', async ({ page, ctx }) => {\n  ctx.usuario = gerarUsuario();\n  const cadastroPage = new CadastroPage(page);\n  await cadastroPage.preencher(ctx.usuario);\n  await cadastroPage.aceitarTermos();\n});\n\nWhen('envio o cadastro', async ({ page }) => {\n  const cadastroPage = new CadastroPage(page);\n  await cadastroPage.enviar();\n});\n\nThen('vejo a confirmação do cadastro com o meu nome', async ({ page, ctx }) => {\n  const cadastroPage = new CadastroPage(page);\n  await expect(cadastroPage.mensagemConfirmacao).toHaveText(\n    `Usuário ${ctx.usuario.nome} ${ctx.usuario.sobrenome} criado com sucesso no banco Neon.`,\n  );\n});\n\nThen('fecho a confirmação do cadastro', async ({ page }) => {\n  const cadastroPage = new CadastroPage(page);\n  await cadastroPage.fecharConfirmacao();\n  await expect(cadastroPage.mensagemConfirmacao).not.toBeVisible();\n});")],
          tip='Se a extensão Cucumber continuar sublinhando de amarelo, rode Ctrl+Shift+P → Developer: Restart Extension Host.'),
        S('p6', '🟢', 'Rodar Checkpoint 1 (6 cenários verdes)',
          ['Rode primeiro só a tag @cadastro.', 'Depois rode npm test para conferir a suíte inteira.', 'Se quiser assistir campo a campo, rode com --debug.'],
          '1 passed no @cadastro e 6 passed no npm test.',
          [C('terminal do VS Code', 'npm test -- --grep "@cadastro"\nnpm test')]),
        S('p7', '🔧', 'Praticar o Ritual Quebra e Conserta + HTML Report',
          ['Em steps/cadastro.steps.js, troque "criado" por "criada" (uma coisa só).', 'Rode npm test -- --grep "@cadastro" e veja o vermelho.', 'Leia Expected × Received e o arquivo:linha em voz alta.', 'Rode npm run report, clique no cenário vermelho e veja o print da tela.', 'Aperte Ctrl + C no terminal para fechar o relatório, volte para "criado" e rode de novo.'],
          'Você viu a falha no relatório HTML, explicou a causa e devolveu o teste ao verde.',
          [C('terminal do VS Code', 'npm test -- --grep "@cadastro"\nnpm run report\n# Ctrl + C para fechar o servidor do relatório'), V('6 passos do ritual', '1. Quebrar uma coisa só (nunca quebre a sintaxe JS)\n2. Rodar com a tag e ver vermelho\n3. Ler o erro: step, Expected × Received, arquivo e linha\n4. Abrir npm run report e conferir detalhe + screenshot\n5. Explicar a causa com suas palavras e consertar\n6. Rodar de novo e ver verde')],
          tip='No vídeo do desafio final (até 5 min), use uma quebra diferente da demonstrada em aula.'),
        S('p8', '🚫', 'Adicionar o cenário negativo: sem aceitar os termos',
          ['Em features/cadastro.feature, adicione o cenário "Cadastro sem aceitar os termos".', 'Em steps/cadastro.steps.js, adicione o step que preenche sem chamar aceitarTermos().', 'Repare que "vejo a mensagem {string}" já vem pronto de steps/comum.steps.js.', 'Rode npm test e confirme 7 passed (cenário negativo também dá verde!).'],
          '7 passed no terminal.',
          [C('novo cenário em features/cadastro.feature', '  Cenário: Cadastro sem aceitar os termos\n    Quando preencho o cadastro sem aceitar os termos\n    E envio o cadastro\n    Então vejo a mensagem "Você precisa aceitar os termos para cadastrar."'), C('novo step em steps/cadastro.steps.js', "When('preencho o cadastro sem aceitar os termos', async ({ page, ctx }) => {\n  ctx.usuario = gerarUsuario();\n  const cadastroPage = new CadastroPage(page);\n  await cadastroPage.preencher(ctx.usuario);\n});"), C('terminal do VS Code', 'npm test')],
          tip='Sempre use npm test (que roda bddgen && playwright test) após editar uma feature.'),
        S('p9', '📖', 'Criar README.md e conferir o .gitignore',
          ['Crie o arquivo README.md na raiz do projeto (tudo maiúsculo, .md minúsculo).', 'Confira se .gitignore lista node_modules/, .env, .features-gen/, test-results/ e playwright-report/.', 'Visualize o README formatado no VS Code com Open Preview.'],
          'README.md criado e .gitignore conferido.',
          [C('README.md', '## Como rodar\n\n1. Instale as dependências: `npm install`\n2. Instale o navegador: `npx playwright install chromium`\n3. Copie o `.env.example` para `.env` e coloque o seu usuário do site\n4. Rode os testes: `npm test`\n5. Veja o relatório: `npm run report`\n\nPara ver o navegador abrindo: `npm run test:headed`\nPara rodar só uma tag: `npm test -- --grep "@login"`'), V('.gitignore', 'node_modules/\n.env\n.features-gen/\ntest-results/\nplaywright-report/')]),
        S('p10', '💾', 'Configurar o Git e fazer o primeiro commit local',
          ['Se ainda não configurou neste PC, rode git config --global com seu nome e o e-mail da conta do GitHub.', 'Inicialize o repositório com git init e confira git status.', 'Confirme que .env e node_modules/ NÃO aparecem no git status.', 'Execute git add . e git commit -m "Projeto da academia: login e cadastro".'],
          'Primeiro commit gravado localmente e sem arquivos sensíveis.',
          [C('terminal do VS Code', 'git config --global user.name "Seu Nome"\ngit config --global user.email "seu.email@example.com"\ngit init\ngit status\ngit add .\ngit commit -m "Projeto da academia: login e cadastro"')],
          tip='O vermelho no git status não é erro: apenas mostra arquivos novos ainda não adicionados.'),
        S('p11', '☁️', 'Criar repositório no GitHub e publicar (Checkpoint 2)',
          ['No GitHub, clique em Repositories → New, nomeie academia-playwright (sem README nem .gitignore prontos) e clique em Create repository.', 'Copie a URL HTTPS do repositório e rode git remote add origin, git branch -M main e git push -u origin main.', 'Autentique no navegador quando solicitado, atualize a página do GitHub (F5) e confira git log --oneline.'],
          'Checkpoint 2 concluído: código no GitHub sem .env/node_modules e 7 passed.',
          [C('terminal do VS Code', 'git remote add origin <URL_DO_SEU_REPOSITORIO>\ngit branch -M main\ngit push -u origin main\ngit log --oneline')],
          tip='No desafio final, o repositório deverá ser público e ter pelo menos 3 commits com mensagens claras.'),
        S('p12', '🧪', 'Extra: fazer um segundo commit e enviar só com git push',
          ['Adicione uma linha de resumo no topo do README.md.', 'Rode git status, git add README.md, git commit -m "Adiciona resumo no README" e apenas git push (sem -u).', 'Rode git log --oneline e veja as duas linhas do histórico.'],
          'Segundo commit publicado no GitHub usando apenas git push.',
          [C('terminal do VS Code', 'git status\ngit add README.md\ngit commit -m "Adiciona resumo no README"\ngit push\ngit log --oneline')],
          tip='Este passo extra consolida o ciclo de commits pequenos e frequentes.', extra=True),
    ],
}

# ---------------------------------------------------------------- Aula 11: Playwright Dia 4 (Testes de API + Bearer)
P['11'] = {
    'title': 'Prática da aula 11: testes de API com Playwright e autenticação Bearer',
    'intro': 'Você vai evoluir o projeto academia-playwright (7 cenários web) acrescentando 5 cenários de API sem abrir navegador: UsuariosApi (cadastro 201, conflito 409 e login 200), ContaApi com cabeçalho Authorization Bearer (200 com saldo 5000 e 401 sem token), Quebra e Conserta na API e push para o GitHub. Nada do desafio avaliado entra aqui.',
    'steps': [
        S('p1', '🧭', 'Explorar o Swagger (/docs) da plataforma',
          ['Abra a baseURL configurada no playwright.config.js acrescentando /docs no final.', 'Observe o bloco Servers (/api): ele explica por que /users vira /api/users.', 'Clique em Try it out em POST /users para ver os nomes dos campos em inglês (firstName, lastName, complement).'],
          'Você conhece os campos exatos e os status 201, 400, 409 e 200 antes de codificar.',
          [V('status esperados no Swagger', '200 OK      -> Login realizado com sucesso.\n201 Criado  -> Usuário cadastrado com sucesso. Agora faça login.\n400 Erro    -> Campos obrigatórios ausentes (ex.: complement).\n401 Negado  -> Token ausente, inválido ou expirado.\n409 Conflito -> Já existe um usuário cadastrado com este e-mail.\n429 Limite  -> Muitas tentativas de login (8 por IP / 15 s).')]),
        S('p2', '📁', 'Criar a pasta api/ na raiz e api/UsuariosApi.js',
          ['Crie a pasta api/ na raiz do projeto (fora de pages/ e de steps/).', 'Crie api/UsuariosApi.js recebendo a fixture request no constructor(request).', 'Implemente cadastrar(usuario) traduzindo dados.js para inglês e login(email, senha) — sem nenhum expect() dentro da classe.'],
          'Classe UsuariosApi pronta para disparar POST /api/users e POST /api/login.',
          [C('api/UsuariosApi.js', "export class UsuariosApi {\n  constructor(request) {\n    this.request = request;\n  }\n\n  async cadastrar(usuario) {\n    return await this.request.post('/api/users', {\n      data: {\n        firstName: usuario.nome,\n        lastName: usuario.sobrenome,\n        email: usuario.email,\n        password: usuario.senha,\n        cpf: usuario.cpf,\n        birthDate: usuario.dataNascimento,\n        phone: usuario.telefone,\n        gender: 'masculino',\n        treatment: 'sr',\n        zipCode: usuario.cep,\n        street: usuario.rua,\n        number: usuario.numero,\n        complement: usuario.complemento,\n        neighborhood: usuario.bairro,\n        city: usuario.cidade,\n        state: 'SP',\n        acceptTerms: true,\n      },\n    });\n  }\n\n  async login(email, senha) {\n    return await this.request.post('/api/login', {\n      data: { email: email, password: senha },\n    });\n  }\n}")],
          tip='A classe de API chama; o step confere. Se a pasta api/ ficar dentro de outra pasta, o import ../api/UsuariosApi.js falhará.'),
        S('p3', '📝', 'Criar features/api.feature com os 3 primeiros cenários',
          ['Crie features/api.feature com # language: pt e a tag @api.', 'Adicione os 3 cenários: Cadastrar (201), Não cadastrar mesmo e-mail (409) e Login devolve token (200).', 'Repare que os números 201, 409 e 200 vão sem aspas (casam com {int}).'],
          'Primeira versão de features/api.feature pronta.',
          [C('features/api.feature (versão 1)', '# language: pt\n@api\nFuncionalidade: API da plataforma Testa aí QA\n  Como QA\n  Quero testar a API sem abrir navegador\n  Para validar as regras de negócio diretamente\n\n  Cenário: Cadastrar um usuário pela API\n    Quando cadastro um novo usuário pela API\n    Então a API responde com o status 201\n    E a resposta traz a mensagem "Usuário cadastrado com sucesso. Agora faça login."\n\n  Cenário: Não cadastrar o mesmo e-mail duas vezes\n    Dado que cadastrei um novo usuário pela API\n    Quando cadastro o mesmo usuário novamente pela API\n    Então a API responde com o status 409\n    E a resposta traz a mensagem "Já existe um usuário cadastrado com este e-mail."\n\n  Cenário: Login pela API devolve um token\n    Dado que cadastrei um novo usuário pela API\n    Quando faço login pela API\n    Então a API responde com o status 200\n    E a resposta traz um token de acesso')]),
        S('p4', '⚙️', 'Criar steps/api.steps.js e rodar Checkpoint 1 (3 passed)',
          ['Crie steps/api.steps.js recebendo async ({ request, ctx }).', 'Lembre do await em ctx.corpo = await ctx.resposta.json().', 'No login, salve ctx.token = ctx.corpo.accessToken e valide com toBeTruthy().', 'Rode npm test -- --grep "@api" e confira 3 passed.'],
          'Checkpoint 1 verde: 3 passed sem abrir navegador.',
          [C('steps/api.steps.js (Checkpoint 1)', "import { expect } from '@playwright/test';\nimport { Given, When, Then } from '../support/bdd.js';\nimport { UsuariosApi } from '../api/UsuariosApi.js';\nimport { gerarUsuario } from '../support/dados.js';\n\nGiven('que cadastrei um novo usuário pela API', async ({ request, ctx }) => {\n  ctx.usuario = gerarUsuario();\n  const usuariosApi = new UsuariosApi(request);\n  const resposta = await usuariosApi.cadastrar(ctx.usuario);\n  expect(resposta.status()).toBe(201);\n});\n\nWhen('cadastro um novo usuário pela API', async ({ request, ctx }) => {\n  ctx.usuario = gerarUsuario();\n  const usuariosApi = new UsuariosApi(request);\n  ctx.resposta = await usuariosApi.cadastrar(ctx.usuario);\n  ctx.corpo = await ctx.resposta.json();\n});\n\nWhen('cadastro o mesmo usuário novamente pela API', async ({ request, ctx }) => {\n  const usuariosApi = new UsuariosApi(request);\n  ctx.resposta = await usuariosApi.cadastrar(ctx.usuario);\n  ctx.corpo = await ctx.resposta.json();\n});\n\nWhen('faço login pela API', async ({ request, ctx }) => {\n  const usuariosApi = new UsuariosApi(request);\n  ctx.resposta = await usuariosApi.login(ctx.usuario.email, ctx.usuario.senha);\n  ctx.corpo = await ctx.resposta.json();\n  ctx.token = ctx.corpo.accessToken;\n});\n\nThen('a API responde com o status {int}', async ({ ctx }, status) => {\n  expect(ctx.resposta.status()).toBe(status);\n});\n\nThen('a resposta traz a mensagem {string}', async ({ ctx }, mensagem) => {\n  expect(ctx.corpo.message).toBe(mensagem);\n});\n\nThen('a resposta traz um token de acesso', async ({ ctx }) => {\n  expect(ctx.corpo.accessToken).toBeTruthy();\n});"), C('terminal do VS Code', 'npm test -- --grep "@api"\n# Resultado esperado: 3 passed')],
          tip='Se o import falhar, use Ctrl + Space no caminho para conferir se api/ está na raiz.'),
        S('p5', '🪪', 'Criar api/ContaApi.js com o crachá Authorization Bearer',
          ['Crie api/ContaApi.js dentro da pasta api/.', 'Implemente consultar(token) enviando headers: { Authorization: `Bearer ${token}` }.', 'Implemente consultarSemToken() sem cabeçalhos para testar o bloqueio 401.'],
          'Classe ContaApi criada com consulta autenticada e sem token.',
          [C('api/ContaApi.js', "export class ContaApi {\n  constructor(request) {\n    this.request = request;\n  }\n\n  async consultar(token) {\n    return await this.request.get('/api/banking/account', {\n      headers: { Authorization: `Bearer ${token}` },\n    });\n  }\n\n  async consultarSemToken() {\n    return await this.request.get('/api/banking/account');\n  }\n}")]),
        S('p6', '🏦', 'Adicionar os 2 cenários da conta e rodar npx bddgen',
          ['Acrescente "Consultar a conta com token" (200 e saldo 5000) e "Consultar a conta sem token" (401) ao fim de features/api.feature.', 'Rode npx bddgen para ver os 3 esqueletos de steps faltantes gerados automaticamente.'],
          '5 cenários em api.feature e esqueletos listados pelo bddgen.',
          [C('novos cenários em features/api.feature', '  Cenário: Consultar a conta com token\n    Dado que cadastrei um novo usuário pela API\n    E faço login pela API\n    Quando consulto a minha conta pela API\n    Então a API responde com o status 200\n    E o saldo da conta é 5000\n\n  Cenário: Consultar a conta sem token\n    Quando consulto a conta pela API sem token\n    Então a API responde com o status 401\n    E a resposta traz a mensagem "Token ausente, inválido ou expirado."'), C('terminal do VS Code', 'npx bddgen')]),
        S('p7', '🟢', 'Adicionar os 3 steps da conta e fechar Checkpoint 2 (5 passed)',
          ['Importe ContaApi no topo de steps/api.steps.js.', 'Adicione os dois When (consultar com ctx.token e sem token) e o Then validando ctx.corpo.account.balance.', 'Rode npm test -- --grep "@api" (5 passed) e npm test (12 passed).'],
          'Checkpoint 2 verde: 5 passed na API e 12 passed na suíte inteira.',
          [C('import + 3 steps em steps/api.steps.js', "import { ContaApi } from '../api/ContaApi.js';\n\nWhen('consulto a minha conta pela API', async ({ request, ctx }) => {\n  const contaApi = new ContaApi(request);\n  ctx.resposta = await contaApi.consultar(ctx.token);\n  ctx.corpo = await ctx.resposta.json();\n});\n\nWhen('consulto a conta pela API sem token', async ({ request, ctx }) => {\n  const contaApi = new ContaApi(request);\n  ctx.resposta = await contaApi.consultarSemToken();\n  ctx.corpo = await ctx.resposta.json();\n});\n\nThen('o saldo da conta é {int}', async ({ ctx }, saldo) => {\n  expect(ctx.corpo.account.balance).toBe(saldo);\n});"), C('terminal do VS Code', 'npm test -- --grep "@api"\nnpm test')]),
        S('p8', '🔧', 'Praticar Quebra e Conserta na API + Ctrl + P no stack trace',
          ['Em features/api.feature, troque 5000 por 5001 temporariamente.', 'Rode npm test -- --grep "@api" e abra npm run report.', 'Copie steps/api.steps.js:59 do erro, aperte Ctrl + P no VS Code, cole e dê Enter para pular direto à linha.', 'Volte para 5000, rode de novo e veja 5 passed.'],
          'Você diagnosticou a falha de API pelo relatório HTML e voltou ao verde.',
          [C('terminal do VS Code', 'npm test -- --grep "@api"\nnpm run report\n# Ctrl + C para fechar o servidor do relatório')]),
        S('p9', '☁️', 'Enviar os testes de API para o GitHub',
          ['Confira git status garantindo que .env e node_modules/ não aparecem.', 'Rode git add ., git commit -m "Testes de API: cadastro, login e conta" e git push.'],
          'Projeto completo do Dia 4 salvo no GitHub com histórico limpo.',
          [C('terminal do VS Code', 'git status\ngit add .\ngit commit -m "Testes de API: cadastro, login e conta"\ngit push')]),
        S('p10', '🧪', 'Extra: testar um locator encadeado sem data-testid',
          ['Abra o Pick Locator no Codegen sobre a tela inicial logada.', 'Experimente localizar um botão Acessar específico sem usar .nth(): filtre o card pai com page.locator(".module-card", { hasText: "..." }).getByRole("button", { name: "Acessar" }).'],
          'Você sabe construir locators resilientes mesmo em telas reais sem data-testid.',
          [V('padrão resiliente', "page.locator('.module-card', { hasText: 'Persistência + Neon' })\n  .getByRole('button', { name: 'Acessar' })")],
          tip='Passo extra de consolidação sobre locators sem data-testid.', extra=True),
    ],
}


def check():
    for n, p in P.items():
        ids = [s['id'] for s in p['steps']]
        assert len(set(ids)) == len(ids), n
        seen_extra = False
        for s in p['steps']:
            assert s['t'] and s['do'] and s['res'] and s['panels'], (n, s['id'])
            assert all(x['k'] in ('copy', 'view') and x['label'] and x['text'] for x in s['panels']), (n, s['id'])
            if s.get('extra'):
                seen_extra = True
            else:
                assert not seen_extra, (n, s['id'], 'passo normal depois de extra')


def main():
    check()
    for n, p in sorted(P.items()):
        f = D / ('aula-%s.json' % n)
        d = json.loads(f.read_text(encoding='utf-8'))
        d['pratica'] = p
        f.write_text(json.dumps(d, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')
        ex = sum(1 for s in p['steps'] if s.get('extra'))
        print('aula', n, len(p['steps']) - ex, 'passos +', ex, 'extras')


if __name__ == '__main__':
    main()
