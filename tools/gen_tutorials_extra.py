"""Gera os tutoriais tutorial-git, tutorial-github, tutorial-antigravity, tutorial-agentes, tutorial-gemini, tutorial-swagger e tutorial-tosca.

    python3 tools/gen_tutorials_extra.py

Mesmo molde do tutorial-playwright (CSS e JS do tutorial-bruno). Cada tutorial lista as suas fontes no último capítulo.
Os conteúdos vêm das documentações oficiais consultadas em 18/12/2026; comandos que não foram executados levam a marca "não executado". Arquivos em LF.
"""
import html
from pathlib import Path

from tutorial_docs import docs_box

ROOT = Path(__file__).resolve().parent.parent
E = html.escape
NE = '<span class="tag">não executado</span>'

def code(s): return '<pre class="code"><code>' + E(s.strip('\n')) + '</code></pre>'
def p(s): return '<p>' + s + '</p>'
def h2(s): return '<h2>' + s + '</h2>'
def ul(items): return '<ul class="clean">' + ''.join('<li>' + i + '</li>' for i in items) + '</ul>'
def steps(items): return '<ol class="steps">' + ''.join('<li><label><input type="checkbox"><span>' + i + '</span></label></li>' for i in items) + '</ol>'
def note(title, body, kind=''): return '<div class="note' + (' ' + kind if kind else '') + '"><p class="nt">' + title + '</p><p>' + body + '</p></div>'
def lead(s): return '<p class="lead">' + s + '</p>'
def table(head, rows):
    return '<div class="tw"><table><thead><tr>' + ''.join('<th>' + c + '</th>' for c in head) + '</tr></thead><tbody>' + ''.join('<tr>' + ''.join('<td>' + c + '</td>' for c in r) + '</tr>' for r in rows) + '</tbody></table></div>'
def link(url, txt): return '<a href="' + url + '" rel="noopener">' + txt + '</a>'
def fontes(items): return h2('Fontes') + '<ul class="clean">' + ''.join('<li>' + link(u, t) + '</li>' for u, t in items) + '</ul>'

def build(slug, tid, title, kicker, intro, chapters):
    out = ROOT / slug; out.mkdir(exist_ok=True)
    n = len(chapters)
    head = '<!doctype html><html lang="pt-BR" data-area="guia" data-tut="' + tid + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
    theme = "<script>try{document.documentElement.dataset.theme=localStorage.getItem('guia-qa-theme')==='dark'?'dark':'light'}catch(e){document.documentElement.dataset.theme='light'}</script>"
    assets = '<link rel="stylesheet" href="../tutorial-bruno/assets/tutorial.css"><script src="../tutorial-bruno/assets/tutorial.js" defer></script>'
    def top(): return ('<a class="skip" href="#main">Ir para o conteúdo</a>\n<header class="top"><a class="guia" href="../index.html#academy/tutoriais">← Tutoriais<span class="sr"> da Academia QE</span></a>'
        '<a class="brand" href="index.html">' + E(title) + '</a><div class="prog" role="progressbar" aria-label="Progresso" aria-valuemin="0" aria-valuemax="' + str(n) + '" aria-valuenow="0"><i></i></div></header>')
    def side(cur):
        li = ''.join('<li><a href="' + s + '.html" data-step="' + s + '"' + (' aria-current="page"' if s == cur else '') + '><span class="n">' + str(i) + '</span><span class="t">' + E(t) + '</span></a></li>' for i, (s, t, d, b) in enumerate(chapters))
        return '<nav class="side" aria-label="Capítulos"><ol>' + li + '</ol></nav>'
    def w(name, text): (out / name).write_text(text if text.endswith('\n') else text + '\n', encoding='utf-8', newline='\n')
    for i, (s, t, d, body) in enumerate(chapters):
        prev = chapters[i - 1] if i else None; nxt = chapters[i + 1] if i < n - 1 else None
        pager = ('<nav class="pager" aria-label="Navegação entre capítulos">'
            + ('<a class="btn" href="' + prev[0] + '.html" rel="prev">Anterior: ' + E(prev[1]) + '</a>' if prev else '<a class="btn" href="index.html">Início</a>')
            + ('<a class="btn primary" href="' + nxt[0] + '.html" rel="next" data-done="' + s + '">Próximo: ' + E(nxt[1]) + '</a>' if nxt else '<a class="btn primary" href="../index.html#academy/tutoriais" data-done="' + s + '">Voltar aos tutoriais</a>') + '</nav>')
        w(s + '.html', head + '\n<title>' + E(t) + ' · ' + E(title) + '</title>' + theme + assets + '</head>\n<body>' + top() + '\n<div class="layout">' + side(s) + '\n<main id="main"><p class="meta">Capítulo ' + str(i) + '</p><h1>' + E(t) + '</h1>' + body + pager + '</main></div></body></html>')
    cards = ''.join('<li><a href="' + s + '.html" data-step="' + s + '"><span class="n">' + str(i) + '</span><span><b>' + E(t) + '</b><br><span class="d">' + E(d) + '</span></span><span class="ok" aria-hidden="true"></span></a></li>' for i, (s, t, d, b) in enumerate(chapters))
    w('index.html', head + '\n<title>' + E(title) + '</title>' + theme + assets + '</head>\n<body>' + top() + '\n<main id="main" class="home"><p class="meta">' + E(kicker) + '</p><h1>' + E(title) + '</h1><p class="lead">' + intro + '</p>\n' + docs_box(slug) + '\n<ol class="chapters">' + cards + '</ol></main></body></html>')
    print(slug, n, 'capítulos')

def start(base, extra=''):
    return (lead('Siga na ordem, com o terminal ou o navegador ao lado, e marque cada passo concluído. O progresso fica salvo neste navegador.')
        + h2('Como usar') + ul(['<b>Faça junto.</b> Ler não basta: execute cada passo.', '<b>Copie os comandos</b> com o botão Copiar de cada bloco.', '<b>Marque os passos</b> que já fez.'])
        + note('De onde vem o conteúdo', base + ' Nenhum comando foi executado para escrever este guia; o que veio só da documentação está marcado como ' + NE + '. Confira a saída no seu computador.', 'info') + extra)

# ----------------------------------------------------------------------------- GIT
GIT = [
('00-comece-aqui', 'Comece aqui', 'Como o guia funciona', start('A base é o livro Pro Git (versão em português, 2ª edição), cujo índice foi consultado em 18/12/2026. Os comandos são os fundamentais do Git, na ordem em que o livro os apresenta.')),
('01-o-que-e-o-git', 'O que é o Git', 'Versões, commits e os três lugares', lead('O Git é um sistema de controle de versão: guarda o histórico do seu projeto para você voltar no tempo, comparar mudanças e trabalhar em equipe.')
 + h2('Os três lugares do seu arquivo') + table(['Lugar', 'O que é'], [['Diretório de trabalho', 'Os arquivos como estão na sua pasta agora.'], ['Área de preparação (<i>staging</i>)', 'As mudanças que você escolheu incluir no próximo commit.'], ['Repositório', 'O histórico de commits guardado na pasta oculta <code>.git</code>.']])
 + p('Um <b>commit</b> é uma foto do projeto em um momento, com uma mensagem que explica o que mudou. Fluxo básico: <b>mudar arquivos</b>, <b>preparar</b> (<code>git add</code>) e <b>gravar</b> (<code>git commit</code>).')
 + h2('Git e GitHub não são a mesma coisa') + p('O <b>Git</b> roda no seu computador. O <b>GitHub</b> é um serviço na internet que guarda cópias dos repositórios e facilita o trabalho em equipe (veja o tutorial do GitHub).')),
('02-instalar-e-configurar', 'Instalar e configurar', 'Instalação e identidade', lead('Antes do primeiro commit, instale o Git e diga quem você é. O livro tem um capítulo de instalação e outro de configuração inicial.')
 + steps(['Baixe o Git para o seu sistema pelo site oficial (git-scm.com) e instale com as opções padrão.', 'Feche e abra o terminal e confira com <code>git --version</code>.', 'Configure seu nome e e-mail (rodar uma vez só).'])
 + code('git --version\ngit config --global user.name "Seu Nome"\ngit config --global user.email "seu-email@exemplo.com"\ngit config --list') + p('Os dois <code>git config</code> gravam a identidade que aparecerá nos seus commits. ' + NE)
 + note('Atenção', 'O e-mail configurado aparece nos commits. Se o repositório for público, use o e-mail que você aceita mostrar.', 'warn')),
('03-primeiro-repositorio', 'Primeiro repositório', 'init, add, commit, status e log', lead('Vamos criar um repositório do zero e fazer o primeiro commit.')
 + code('mkdir meu-projeto\ncd meu-projeto\ngit init\n\necho "# Meu projeto" > README.md\ngit status\ngit add README.md\ngit commit -m "Cria o README"\ngit log --oneline') + p(NE)
 + table(['Comando', 'O que faz'], [['<code>git init</code>', 'Cria o repositório (a pasta <code>.git</code>) na pasta atual.'], ['<code>git status</code>', 'Mostra o que mudou e o que está preparado.'], ['<code>git add arquivo</code>', 'Prepara o arquivo para o próximo commit. <code>git add .</code> prepara tudo.'], ['<code>git commit -m "msg"</code>', 'Grava um commit com a mensagem.'], ['<code>git log --oneline</code>', 'Lista o histórico em uma linha por commit.'], ['<code>git diff</code>', 'Mostra as mudanças ainda não preparadas.']])
 + h2('Boa mensagem de commit') + p('Escreva no imperativo e diga o que mudou: "Corrige o login", "Adiciona teste do carrinho". Uma mudança lógica por commit.') + steps(['Criei o repositório e vi a pasta <code>.git</code>.', 'Fiz o primeiro commit e o vi no <code>git log</code>.'])),
('04-branches-e-merge', 'Branches e merge', 'Trabalhar em paralelo sem medo', lead('Uma <b>branch</b> (ramificação) é uma linha de trabalho separada. Você experimenta sem mexer na linha principal e depois junta com um <b>merge</b>. O livro dedica o capítulo 3 a isso.')
 + code('git branch                      # lista as branches\ngit switch -c minha-ideia       # cria e entra na branch\n# ...edite arquivos, git add, git commit...\ngit switch main                 # volta para a principal\ngit merge minha-ideia           # junta a ideia na principal\ngit branch -d minha-ideia       # apaga a branch já juntada') + p(NE)
 + note('Nome da branch principal', 'Pode ser <code>main</code> ou <code>master</code>, conforme o repositório. Use <code>git branch</code> para ver qual existe.')
 + h2('Conflito de merge') + p('Se duas branches mudaram a mesma linha, o Git para e marca o arquivo com <code>&lt;&lt;&lt;&lt;&lt;&lt;&lt;</code>, <code>=======</code> e <code>&gt;&gt;&gt;&gt;&gt;&gt;&gt;</code>. Abra o arquivo, deixe só a versão certa, apague as marcas, depois rode <code>git add</code> e <code>git commit</code>.')),
('05-repositorios-remotos', 'Repositórios remotos', 'clone, push, pull e fetch', lead('Um repositório remoto é uma cópia hospedada em outro lugar, como o GitHub. O livro trata disso na seção "Trabalhando com Repositórios Remotos".')
 + code('git clone https://github.com/USUARIO/REPOSITORIO.git   # baixa uma cópia\ngit remote -v                                            # mostra os remotos\ngit fetch                                                # baixa novidades, sem juntar\ngit pull                                                 # baixa e junta\ngit push                                                 # envia seus commits') + p(NE)
 + table(['Comando', 'Diferença'], [['<code>fetch</code>', 'Só traz as novidades; não muda seus arquivos.'], ['<code>pull</code>', 'Traz e já junta na sua branch (fetch + merge).'], ['<code>push</code>', 'Envia seus commits para o remoto.']])
 + p('Na primeira vez que enviar uma branch nova: <code>git push -u origin nome-da-branch</code>.') + note('Rotina segura', 'Rode <code>git pull</code> antes de começar a trabalhar e <code>git push</code> ao terminar.')),
('06-desfazer-e-ignorar', 'Desfazer e ignorar', 'Erros comuns e o .gitignore', lead('Errar faz parte. O livro tem a seção "Desfazendo Coisas"; aqui estão os casos mais comuns.')
 + table(['Situação', 'Comando'], [['Tirar um arquivo da área de preparação', '<code>git restore --staged arquivo</code>'], ['Descartar mudanças ainda não preparadas', '<code>git restore arquivo</code> (não tem volta)'], ['Corrigir a mensagem do último commit', '<code>git commit --amend</code> (só se ainda não fez push)'], ['Desfazer um commit já publicado', '<code>git revert ID-DO-COMMIT</code> (cria um novo commit que anula o anterior)']]) + p(NE)
 + note('Cuidado', '<code>git restore arquivo</code> apaga mudanças sem avisar. Confira com <code>git status</code> antes.', 'warn')
 + h2('O arquivo .gitignore') + p('Lista o que o Git deve ignorar: dependências, arquivos gerados e <b>segredos</b>.')
 + code('node_modules/\n.env\n*.log\ntest-results/') + note('Segredos', 'Senha, token e chave de API <b>nunca</b> entram em commit. Se entrar um segredo, troque o segredo: apagar o commit depois não basta.', 'warn')),
('07-fechamento', 'Fechamento', 'Checklist e fontes', lead('Você viu o ciclo completo: configurar, criar, gravar, ramificar, sincronizar e desfazer.')
 + h2('Checklist') + steps(['Git instalado e identidade configurada.', 'Sei criar um repositório e fazer um commit.', 'Sei criar uma branch e juntar com merge.', 'Sei clonar, puxar e enviar.', 'Sei desfazer o básico e usar o .gitignore.'])
 + fontes([('https://git-scm.com/book/pt-br/v2', 'Pro Git (pt-br), índice do livro')])),
]

# ----------------------------------------------------------------------------- GITHUB
GITHUB = [
('00-comece-aqui', 'Comece aqui', 'Como o guia funciona', start('A base é o índice da documentação do GitHub em português (docs.github.com/pt), consultado em 18/12/2026. A página inicial só lista as seções; os passos abaixo são o caminho comum e levam aos guias oficiais de cada tema.', note('Antes de começar', 'Tenha o Git instalado (veja o tutorial de Git).'))),
('01-conta-e-seguranca', 'Conta e segurança', 'Perfil, autenticação em duas etapas, tokens', lead('A documentação tem as seções "Conta e perfil" e "Autenticação". Faça a sua conta já com a segurança ligada.')
 + steps(['Crie a conta em github.com com um e-mail que você controla.', 'Ative a <b>autenticação em duas etapas</b> (Configurações, Senha e autenticação).', 'Guarde os códigos de recuperação em lugar seguro, fora do computador.'])
 + note('Token de acesso', 'Para falar com o GitHub pelo terminal você pode precisar de um token ou de uma chave SSH. Trate como senha: <b>nunca cole em chat, em código ou em commit</b>, e dê a ele só as permissões necessárias.', 'warn')),
('02-criar-repositorio', 'Criar um repositório', 'Online e com README', lead('O repositório é a pasta do projeto no GitHub (seção "Repositórios" da documentação).')
 + steps(['Clique em <b>New</b> (novo repositório).', 'Escolha um nome sem espaços, como <code>meu-projeto</code>.', 'Escolha <b>Public</b> (qualquer um vê) ou <b>Private</b> (só você e quem você convidar).', 'Marque <b>Add a README file</b> e crie.'])
 + note('Público ou privado', 'Em repositório público, tudo é visível, inclusive o histórico. Nunca publique dados reais de cliente ou segredos.', 'warn')),
('03-do-computador-para-o-github', 'Do computador para o GitHub', 'clone e push', lead('Há dois caminhos: clonar um repositório que já existe no GitHub ou enviar um repositório local.')
 + h2('Caminho 1: clonar') + code('git clone https://github.com/USUARIO/REPOSITORIO.git\ncd REPOSITORIO') + p(NE)
 + h2('Caminho 2: enviar um repositório local') + code('git remote add origin https://github.com/USUARIO/REPOSITORIO.git\ngit branch -M main\ngit push -u origin main') + p('Crie antes o repositório vazio no GitHub. O primeiro <code>push</code> pede a autenticação. ' + NE)
 + p('Depois, a rotina é <code>git add</code>, <code>git commit</code> e <code>git push</code> (veja o tutorial de Git).')),
('04-branches-e-pull-requests', 'Branches e pull requests', 'Propor mudanças com revisão', lead('Um <b>pull request</b> (PR) pede para juntar uma branch na principal, com revisão. É a seção "Solicitações de pull" da documentação.')
 + steps(['Crie uma branch e faça seus commits (<code>git switch -c minha-ideia</code>).', 'Envie a branch: <code>git push -u origin minha-ideia</code>.', 'No GitHub, clique em <b>Compare &amp; pull request</b>, escreva o título e a descrição.', 'Peça revisão de alguém, responda aos comentários e, aprovado, use <b>Merge pull request</b>.'])
 + note('Fork', 'Para contribuir com um repositório que não é seu, faça um <i>fork</i> (cópia na sua conta), trabalhe nele e abra o PR de volta.', 'info')),
('05-pages-issues-e-actions', 'Pages, Issues e Actions', 'Outros recursos úteis', lead('A documentação lista vários recursos. Estes são os que você mais vai encontrar.')
 + table(['Recurso', 'Para que serve'], [['<b>Issues</b>', 'Registrar tarefas, bugs e ideias do projeto.'], ['<b>Pages</b>', 'Publicar um site estático direto do repositório.'], ['<b>Actions</b>', 'Rodar automações, como testes a cada push (CI/CD).'], ['<b>Projects</b>', 'Quadro para organizar o trabalho.'], ['<b>Codespaces</b>', 'Ambiente de desenvolvimento na nuvem.']])
 + p('Para QE, <b>Actions</b> é o mais importante: é onde os testes automatizados rodam sozinhos a cada mudança.')),
('06-fechamento', 'Fechamento', 'Checklist e fontes', lead('Agora você leva seu código do computador para o GitHub e propõe mudanças por pull request.')
 + steps(['Conta criada com autenticação em duas etapas.', 'Criei um repositório e fiz clone ou push.', 'Abri um pull request e o juntei.', 'Sei para que servem Issues, Pages e Actions.'])
 + fontes([('https://docs.github.com/pt', 'Documentação do GitHub (pt)')])),
]
# ----------------------------------------------------------------------------- ANTIGRAVITY
ANTI = [
('00-comece-aqui', 'Comece aqui', 'Como o guia funciona', start('A base é a visão geral da documentação do Google Antigravity (antigravity.google/docs), consultada em 18/12/2026. A página não traz requisitos de sistema nem passo a passo de instalação: ela remete ao Quickstart e à página de download, e este guia faz o mesmo.', note('Produto novo', 'O Antigravity muda rápido (modelos, planos e comandos). Quando algo divergir da sua tela, vale a documentação oficial.', 'warn'))),
('01-o-que-e', 'O que é o Antigravity', 'Uma plataforma de assistência agêntica', lead('O Google Antigravity é uma plataforma em que agentes de IA trabalham no seu projeto: leem arquivos, editam código, rodam comandos e usam um navegador.')
 + h2('Formatos') + table(['Formato', 'O que é'], [['Aplicativo de desktop', 'Barra lateral de projetos, fluxo de execução dos agentes, navegador integrado e painel com diffs, artefatos e terminal.'], ['IDE', 'Um painel do agente ao lado dos arquivos abertos, com aceitar ou rejeitar alterações linha a linha.'], ['CLI (<code>agy</code>)', 'O agente no terminal.'], ['Web', 'Pede uma Conta Google pessoal com plano Google AI Pro ou Ultra.'], ['SDK em Python', 'Para usar agentes dentro dos seus programas.']])
 + p('Ele aceita trabalho em dupla com você e também agentes assíncronos, que seguem em segundo plano ou na nuvem. O aplicativo de desktop atual evoluiu do Agent Manager.')),
('02-primeiros-passos', 'Primeiros passos', 'Baixar, entrar e abrir um projeto', lead('Siga o caminho oficial, porque a tela de instalação muda com o tempo.')
 + steps(['Baixe o Antigravity pela página de download do site oficial.', 'Abra o aplicativo e entre com a sua Conta Google.', 'Abra uma <b>pasta de projeto</b> pequena e de treino (não a pasta com dados reais).', 'Siga o Quickstart da documentação para o primeiro pedido ao agente.'])
 + note('Pasta de treino', 'O agente pode editar arquivos e rodar comandos. Comece num projeto de treino, com Git, para poder desfazer qualquer mudança.', 'warn')),
('03-plano-e-revisao', 'Plano e revisão', 'Você aprova antes do código mudar', lead('Antes de alterar o código, o agente pode gerar um <b>Plano de Implementação</b>: um documento com o que ele pretende fazer, incluindo as mudanças propostas.')
 + steps(['Peça a tarefa de forma clara, dizendo o objetivo e como saber que terminou.', 'Leia o plano. Procure arquivos que você não esperava ou passos arriscados.', 'Aprove com <b>Proceed</b> ou deixe comentários para ajustar a abordagem.', 'Revise os <i>diffs</i> (as linhas alteradas) antes de aceitar. Na IDE, dá para aceitar ou rejeitar linha a linha.'])
 + p('Boa regra: nenhuma mudança entra sem você ter lido. O agente acelera; a responsabilidade continua sendo sua.')),
('04-cli-e-modos', 'CLI e modos', 'agy, modos de execução e comandos', lead('A CLI chama-se <code>agy</code>. A documentação cita quatro modos de execução.')
 + table(['Modo', 'Ideia'], [['<code>default</code>', 'Pergunta quando precisa de permissão.'], ['<code>plan</code>', 'Planeja antes de agir.'], ['<code>accept-edits</code>', 'Aceita as edições de arquivo sem perguntar.'], ['<code>auto</code>', 'Segue com mais autonomia.']])
 + p('Os nomes e a descrição acima seguem a página consultada; confira o que cada modo faz de fato na sua versão. Outros recursos citados: ajustar o nível de raciocínio por turno, <code>/boost</code> para raciocínio profundo e <code>/swarm</code> e <code>/teamwork</code> para coordenar vários agentes. ' + NE)
 + note('Comece pelo mais cauteloso', 'Use <code>plan</code> ou <code>default</code> até confiar no fluxo. Modos mais autônomos pedem testes e Git em dia.', 'warn')),
('05-fechamento', 'Fechamento', 'Checklist e fontes', lead('Você conhece os formatos, o plano e a revisão. O próximo tutorial explica como um agente decide o que fazer.')
 + steps(['Sei os formatos do Antigravity.', 'Abri um projeto de treino.', 'Li um plano e revisei os diffs antes de aceitar.', 'Conheço os modos da CLI.'])
 + fontes([('https://antigravity.google/docs/overview/', 'Antigravity, visão geral')])),
]

# ----------------------------------------------------------------------------- AGENTES
AGENTES = [
('00-comece-aqui', 'Comece aqui', 'Como o guia funciona', start('A base é a página "How agents work" da documentação do Antigravity, consultada em 18/12/2026. Os conceitos valem para agentes de IA em geral, mas os nomes e exemplos são do Antigravity.')),
('01-o-que-e-um-agente', 'O que é um agente', 'Modelo + ferramentas', lead('Segundo a documentação, um agente combina um <b>modelo de raciocínio</b> com <b>ferramentas</b>, como ler e editar arquivos, usar o terminal e o navegador. Assim ele observa o resultado das próprias ações e corrige o trabalho até a verificação passar.')
 + table(['', 'Chat', 'Agente'], [['Faz ações?', 'Só responde texto.', 'Executa ferramentas.'], ['Vê o resultado?', 'Não.', 'Sim: lê testes, console e telas.'], ['Itera sozinho?', 'Não.', 'Sim, até terminar ou parar.']])),
('02-o-ciclo-do-agente', 'O ciclo do agente', 'Cinco etapas que se repetem', lead('O agente repete um ciclo até concluir.')
 + '<ol class="clean"><li><b>Analisa o contexto:</b> arquivos, símbolos e regras do projeto.</li><li><b>Planeja</b> o próximo passo.</li><li><b>Chama uma ferramenta.</b></li><li><b>Lê o resultado:</b> diagnósticos, testes, console, capturas de tela.</li><li><b>Itera ou finaliza</b>, resumindo as mudanças para você revisar.</li></ol>'
 + p('Por isso um bom pedido diz <b>como verificar</b>: "rode os testes e só pare quando passarem" dá ao agente um critério de parada.')),
('03-ferramentas-mcp-e-hooks', 'Ferramentas, MCP e hooks', 'Como o agente alcança o mundo', lead('As ferramentas integradas cobrem arquivos, busca de código, terminal e navegador.')
 + table(['Conceito', 'O que é'], [['Ferramentas integradas', 'Ler e editar arquivos, buscar código, terminal, navegador.'], ['MCP (Model Context Protocol)', 'Padrão que deixa o agente descobrir e chamar ferramentas de serviços externos sem uma integração feita sob medida para cada um.'], ['Hooks', 'Scripts de shell que rodam antes ou depois de cada uso de ferramenta (<code>PreToolUse</code> e <code>PostToolUse</code>), por exemplo para formatar arquivos ou bloquear comandos arriscados.']])),
('04-voce-no-comando', 'Você no comando', 'Revisão, permissões e testes', lead('A documentação insiste: o humano define os limites e confere o resultado.')
 + ul(['<b>Limites:</b> prompts, regras do projeto, hooks e permissões.', '<b>Revisão:</b> leia o plano e os diffs antes de aprovar edições ou comandos sensíveis.', '<b>Verificação objetiva:</b> testes automatizados e checagens visuais, para não depender só da palavra do agente.', '<b>Segurança:</b> a página cita permissões, regras, hooks e <i>sandboxing</i> (ambiente isolado) como proteções.'])
 + note('Dados sensíveis', 'Não coloque senhas, tokens, dados reais de cliente ou informação confidencial em prompts nem em arquivos que o agente possa ler.', 'warn')),
('05-fechamento', 'Fechamento', 'Checklist e fontes', lead('Agente é automação com julgamento de modelo: poderoso, mas precisa de limites e de revisão.')
 + steps(['Sei explicar a diferença entre chat e agente.', 'Sei os cinco passos do ciclo.', 'Sei o que são ferramentas, MCP e hooks.', 'Sei que reviso o plano e os diffs antes de aprovar.'])
 + fontes([('https://antigravity.google/docs/learn/how-agents-work/', 'Antigravity, como os agentes funcionam')])),
]

# ----------------------------------------------------------------------------- GEMINI
GEMINI = [
('00-comece-aqui', 'Comece aqui', 'Como o guia funciona', start('A base é a página inicial da documentação da Gemini API em português (ai.google.dev), consultada em 18/12/2026. Modelos, nomes e preços mudam com frequência: confira sempre a página oficial.', note('Nunca exponha a chave', 'A chave de API é como uma senha. Não a cole em chat, em código nem em commit.', 'warn'))),
('01-ai-studio-e-gemini-api', 'AI Studio e Gemini API', 'O que é cada um', lead('Dois nomes aparecem juntos, mas são coisas diferentes.')
 + table(['Nome', 'O que é'], [['<b>Gemini API</b>', 'A interface de programação para usar os modelos Gemini (e outros, como de imagem e vídeo) em texto, imagem e entradas multimodais, ou para criar agentes de conversa. Há exemplos em Python, JavaScript, Java, Go e REST.'], ['<b>Google AI Studio</b>', 'O ambiente do Google para testar comandos (prompts), gerenciar chaves de API, acompanhar o uso e criar protótipos.']])
 + p('Comece pelo AI Studio, que é visual e não exige programar. Use a API depois, quando quiser chamar o modelo de um programa.')),
('02-chave-de-api', 'Chave de API', 'Criar e guardar com segurança', lead('A página oficial tem links para criar e conferir a chave, que levam ao AI Studio.')
 + steps(['Abra o Google AI Studio e entre com a sua Conta Google.', 'Use a opção de criar chave de API e dê um nome fácil de reconhecer.', 'Guarde a chave num gerenciador de senhas ou em variável de ambiente.', 'Se a chave vazar, apague-a no AI Studio e crie outra.'])
 + h2('Variável de ambiente') + p('Os exemplos oficiais leem a chave da variável <code>GEMINI_API_KEY</code>, sem escrevê-la no código. No PowerShell, para a sessão atual:')
 + code('$env:GEMINI_API_KEY = "cole-sua-chave-aqui"') + p(NE)
 + note('Nunca no repositório', 'Arquivos <code>.env</code> vão no <code>.gitignore</code>. Uma chave que entrou num commit público deve ser considerada vazada.', 'warn')),
('03-primeiro-prompt', 'Primeiro prompt', 'Testar no AI Studio', lead('O AI Studio permite experimentar sem escrever código.')
 + steps(['Abra um novo prompt no AI Studio e escolha um modelo.', 'Escreva o pedido com <b>papel</b>, <b>contexto</b>, <b>tarefa</b> e <b>formato da resposta</b>.', 'Leia a resposta com espírito crítico e peça ajustes.', 'Repita mudando uma coisa por vez, para ver o que melhora.'])
 + code('Você é um analista de QA.\nContexto: um formulário de login com e-mail e senha.\nTarefa: liste 5 cenários de teste de borda.\nFormato: tabela com colunas Cenário e Resultado esperado.')
 + note('Dados de treino', 'Use exemplos inventados. Não cole dados reais de pessoas, de clientes ou de empresas em prompts.', 'warn')),
('04-usando-pela-api', 'Usando pela API', 'Quickstart e chamadas', lead('A documentação mostra o caminho: instalar o SDK, criar um cliente e chamar o modelo com o nome do modelo e o texto de entrada.')
 + ul(['No quickstart atual, a chamada é <code>interactions.create</code> com o modelo e a entrada.', 'Em REST, a chave vai no cabeçalho <code>x-goog-api-key</code>.', 'Segundo a página, a API Interactions virou a interface padrão em junho de 2026, e a <code>generateContent</code> passou a ser considerada legada, ainda com suporte.'])
 + p('Para o código exato da sua linguagem, copie o exemplo do quickstart oficial, porque ele muda com as versões do SDK.')),
('05-fechamento', 'Fechamento', 'Modelos, checklist e fontes', lead('A página lista famílias de modelos para usos diferentes. Os nomes mudam, então use a lista oficial.')
 + table(['Família', 'Uso indicado (segundo a página)'], [['Flash', 'Engenharia de software de longo prazo e agentes.'], ['Pro', 'Compreensão multimodal e raciocínio.'], ['Flash Lite', 'Alto volume e baixo custo.'], ['Imagem, vídeo, voz', 'Modelos próprios para gerar e editar imagens e vídeos, sintetizar e transcrever voz.']])
 + steps(['Sei a diferença entre AI Studio e Gemini API.', 'Criei a chave e a guardei com segurança.', 'Testei um prompt com papel, contexto, tarefa e formato.', 'Sei onde achar o quickstart oficial.'])
 + fontes([('https://ai.google.dev/gemini-api/docs?hl=pt-br', 'Gemini API, documentação (pt-br)')])),
]

# ----------------------------------------------------------------------------- SWAGGER
SWAGGER = [
('00-comece-aqui', 'Comece aqui', 'Como o guia funciona', start('A base é a página do Swagger Editor na documentação do Swagger (swagger.io/docs/open-source-tools/swagger-editor), consultada em 18/12/2026. A estrutura do OpenAPI vem do conhecimento geral da especificação.')),
('01-openapi-em-cinco-minutos', 'OpenAPI em cinco minutos', 'O contrato de uma API', lead('OpenAPI é um formato (YAML ou JSON) para descrever uma API: endereços, métodos, parâmetros e respostas. O <b>Swagger Editor</b> é um editor de código aberto para escrever e visualizar esse contrato. Ele também aceita AsyncAPI.')
 + table(['Parte do arquivo', 'O que descreve'], [['<code>openapi</code>', 'A versão da especificação.'], ['<code>info</code>', 'Título e versão da API.'], ['<code>paths</code>', 'Os endereços e, em cada um, os métodos (get, post...).'], ['<code>components</code>', 'Partes reutilizáveis, como modelos de dados.']])
 + p('Para QE, o contrato é a <b>fonte de verdade</b>: dele saem os casos de teste e as coleções de API.')),
('02-abrir-o-editor', 'Abrir o editor', 'Online, Docker ou npm', lead('Há mais de um jeito de usar o editor.')
 + table(['Jeito', 'Como'], [['Online', 'O editor hospedado do Swagger (editor.swagger.io). Essa página da documentação não o descreve; é o jeito mais rápido de treinar.'], ['Docker', 'Imagem <code>swaggerapi/swagger-editor</code> (a página cita a tag <code>next-v5</code>), servida na porta 8080.'], ['npm', 'Pacote <code>swagger-editor</code> (versão alpha) em projetos Node.js; a página cita Node.js 12.22.0 ou superior.']])
 + code('docker run -p 8080:8080 swaggerapi/swagger-editor:next-v5') + p(NE + ' Depois abra <code>http://localhost:8080</code>.')
 + note('Dados do contrato', 'Editores online enviam o texto para a internet. Para uma API real da empresa, prefira rodar localmente.', 'warn')),
('03-escrever-uma-api', 'Escrever uma API', 'Um contrato pequeno', lead('Veja um exemplo mínimo. Cole no editor e observe a pré-visualização ao lado.')
 + code('openapi: 3.0.3\ninfo:\n  title: API de treino\n  version: 1.0.0\npaths:\n  /livros:\n    get:\n      summary: Lista os livros\n      responses:\n        "200":\n          description: Lista de livros\n          content:\n            application/json:\n              schema:\n                type: array\n                items:\n                  $ref: "#/components/schemas/Livro"\ncomponents:\n  schemas:\n    Livro:\n      type: object\n      properties:\n        id:\n          type: integer\n        titulo:\n          type: string')
 + p('Observe a <b>indentação</b>: no YAML, dois espaços fazem parte da estrutura. ' + NE)
 + steps(['Colei o exemplo e vi a pré-visualização.', 'Acrescentei um método <code>post</code> em <code>/livros</code>.', 'Criei um segundo modelo em <code>components</code> e o referenciei com <code>$ref</code>.'])),
('04-visualizar-e-importar', 'Visualizar e importar', 'Preview e carregar por URL', lead('O editor tem plugins de pré-visualização que mostram a definição enquanto você escreve, com suporte a AsyncAPI, a API Design Systems e ao Swagger UI.')
 + ul(['A página mostra como carregar uma definição a partir de uma <b>URL</b> ao iniciar o editor.', 'Ela não descreve exportação nem validação em detalhe; consulte a documentação do editor que você usar.']) + p('Se o editor mostrar erros em vermelho, leia a linha indicada: quase sempre é indentação, dois-pontos faltando ou um <code>$ref</code> apontando para um nome que não existe.')),
('05-fechamento', 'Fechamento', 'Checklist e fontes', lead('Você leu e escreveu um contrato OpenAPI. Use-o para planejar os testes da API.')
 + steps(['Sei o que é OpenAPI e para que serve o Swagger Editor.', 'Sei abrir o editor (online, Docker ou npm).', 'Escrevi um contrato com <code>paths</code> e <code>components</code>.', 'Sei interpretar os erros de indentação.'])
 + fontes([('https://swagger.io/docs/open-source-tools/swagger-editor/', 'Swagger Editor, documentação')])),
]

# ----------------------------------------------------------------------------- TOSCA (consultado em 22/12/2026)
TB = 'https://docs.tricentis.com/tosca-2026.1/en-us/content/'
TOSCA = [
('00-comece-aqui', 'Comece aqui', 'Como o guia funciona e o que confirmar', start('A base é a documentação oficial do Tosca 2026.1 (docs.tricentis.com), consultada em 22/12/2026. Os nomes de telas e menus ficam em inglês, como no programa.',
   h2('Confirme com os instrutores') + steps(['Vamos usar o <b>Tosca Commander</b> (instalado no Windows) ou o <b>Tosca Cloud</b>? Este guia segue o Commander.', 'Qual versão? Menus mudam entre versões.', 'Quem fornece o instalador e a licença?'])
   + note('Sem o programa ainda?', 'Leia os capítulos 1, 5 e 6 e faça no papel os exercícios marcados. São as ideias que a ferramenta cobra.', 'info'))),
('01-o-que-e-o-tosca', 'O que é o Tosca', 'Automação por modelo, sem código', lead('O Tosca é a ferramenta da Tricentis para automatizar testes sem programar. Você escaneia uma tela, ele guarda um <b>modelo</b> dela, e o teste é montado com essas peças.')
 + h2('As três peças') + table(['Peça', 'Guarda', 'No Playwright seria'], [['<b>Module</b>', 'os dados técnicos de uma tela', 'o Page Object'], ['<b>TestCase</b>', 'a sequência de passos e os dados', 'o cenário com os steps'], ['<b>ExecutionList</b>', 'o que rodar, em que ordem, e os resultados', 'a suíte do <code>npm test</code>']])
 + p('A técnica (Module) fica separada dos dados (TestCase). Se a tela muda, você corrige o Module e todos os testes que o usam acompanham.')
 + h2('As seções e suas cores') + table(['Seção', 'Cor', 'Para quê'], [['Requirements', 'amarelo', 'requisitos e cobertura de risco'], ['TestCase-Design', 'vermelho', 'combinações de dados'], ['Modules', 'laranja', 'modelo das telas'], ['TestCases', 'azul', 'os testes'], ['Execution', 'verde', 'execução e resultados']])
 + p('Há ainda Issues, Reporting e Configurations. Para o primeiro teste bastam laranja, azul e verde.')),
('02-instalar', 'Instalar', 'Requisitos, instalador e extensão', lead('O Tosca Commander roda em Windows e precisa de licença. Se a Academia fornecer uma máquina ou um acesso, use o que ela indicar.')
 + table(['Item', 'Mínimo na documentação'], [['Processador', 'i5 de dois núcleos, 2,4 GHz'], ['Memória', '8 GB (16 GB recomendados)'], ['Sistema', 'Windows 10 ou 11']])
 + steps(['Confira se você tem permissão para instalar programas.', 'Abra o instalador e aceite os termos.', 'Escolha o tipo <b>Tosca Commander</b>, que é a instalação padrão.', 'Marque a <b>extensão do navegador</b> que você vai usar (Tricentis Automation Extension). Sem ela o Tosca não lê páginas web.', 'Ative a licença como os instrutores orientarem.', 'Deixe o zoom do navegador em 100% e o do Windows em um valor padrão, como 100% ou 125%.']) + p(NE)
 + note('Máquina do trabalho', 'Não instale por conta própria num computador corporativo. Peça autorização.', 'warn')),
('03-workspace', 'Criar o workspace', 'Seu espaço de trabalho', lead('Workspace é a pasta de trabalho do Tosca: guarda Modules, TestCases e resultados. Para estudar, use o <b>individual</b> (single-user).')
 + steps(['Abra o Tosca Commander pelo menu Iniciar do Windows.', 'Na tela inicial, clique em <b>Create new</b>.', 'Em <b>Select type of Repository</b>, escolha <b>None (creates single user workspace)</b>.', 'Dê um nome, como <code>Academia</code>, e confirme com OK.', 'Encontre as abas Modules, TestCases e Execution.']) + p(NE)
 + p('Por padrão, ele fica em <code>C:\\Tosca_Projects\\Tosca_Workspaces</code>.')
 + h2('E em equipe?') + p('No projeto, o comum é o workspace <b>multi-user</b>, ligado a um repositório. Nele você faz <b>checkout</b> para poder editar um objeto e <b>check in</b> para devolver com as mudanças. Lembra o Git, com uma diferença: enquanto está com você, os outros não editam.')),
('04-escanear', 'Escanear e criar Modules', 'Ensinar as telas ao Tosca', lead('Vamos usar a aplicação de treino da própria Tricentis, um site fictício de cotação de seguros: <a href="http://sampleapp.tricentis.com/" rel="noopener">sampleapp.tricentis.com</a>. É a mesma do tutorial oficial.')
 + steps(['Abra o site no navegador, em zoom de 100%.', 'No Tosca, na aba <b>Modules</b>, crie a pasta <code>Vehicle Insurance</code>.', 'Botão direito na pasta: <b>Scan</b>, <b>Application</b> (ou <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>A</kbd>).', 'Escolha a janela do navegador e confirme.', 'Na página, clique em <b>Automobile</b>. O controle entra na lista do scan.', 'Troque o nome do Module para <code>Home</code>.', 'Avance no site e escaneie as telas seguintes, uma por Module: <code>Enter Vehicle Data</code>, <code>Enter Insurant Data</code>, <code>Enter Product Data</code> e <code>Select Price Option</code>. Inclua o botão <b>Next</b> de cada uma.', 'Encerre o scan e veja os Modules na pasta.']) + p(NE)
 + h2('Quando o controle não é único') + p('O Tosca precisa achar <b>um</b> controle. Se dois combinam, tente nesta ordem:')
 + table(['Método', 'Quando usar'], [['Propriedades', 'Sempre primeiro. O botão <b>Make Unique</b> procura a menor combinação que resolve.'], ['Âncora', 'Um rótulo vizinho e estável ajuda a localizar.'], ['Índice', 'Vários iguais na tela. Quebra se entrar ou sair um item.'], ['Imagem', 'Nada mais funcionou.']])
 + note('Menu que some?', 'Com o elemento visível, clique com o botão direito na página e use <b>Freeze Page</b> durante o scan.', 'info')),
('05-primeiro-testcase', 'Montar o primeiro TestCase', 'Passos, valores e o Verify', lead('O teste vai pedir uma cotação de carro e conferir o preço. Cada Module arrastado vira um <b>TestStep</b>, e cada controle vira uma linha para preencher.')
 + steps(['Na aba <b>TestCases</b>, crie a pasta <code>Vehicle Insurance</code> e nela o TestCase <code>Automobile Quote</code>.', 'Arraste o Module <code>Home</code> para o TestCase.', 'Na linha <b>Automobile</b>, escolha <code>{Click}</code> na coluna Value.', 'Arraste os outros Modules, na ordem das telas, e preencha os campos com dados fictícios. No fim de cada passo, <code>{Click}</code> em <b>Next</b>.', 'Em <code>Enter Product Data</code>, use uma data de início pelo menos dois meses à frente: o site exige.', 'Em <code>Select Price Option</code>, confira o preço com <b>Verify</b>.']) + p(NE)
 + h2('Como fica por dentro') + table(['TestStep', 'Campo', 'Value', 'ActionMode'], [['Home', 'Automobile', '<code>{Click}</code>', 'Input'], ['Enter Vehicle Data', 'Make', 'Audi', 'Input'], ['Enter Vehicle Data', 'Next', '<code>{Click}</code>', 'Input'], ['Select Price Option', 'preço do plano Platinum', '360.00', '<b>Verify</b>']])
 + p('O valor 360.00 é o do tutorial oficial, para os dados dele. O seu preço depende do que você preencher: calcule ou confira na tela antes de fixar.')
 + h2('Os ActionModes principais') + table(['ActionMode', 'O que faz'], [['Input', 'digita, clica ou escolhe'], ['Verify', 'compara com o esperado; diferencia maiúsculas'], ['Buffer', 'guarda um valor; depois leia com <code>{B[Nome]}</code>'], ['WaitOn', 'espera até o controle ter aquele valor'], ['Constraint', 'filtra a linha certa de uma tabela'], ['Select', 'entra no item indicado']])
 + note('Sem Verify não há teste', 'Um TestCase só com Input passa mesmo com o preço errado. Ele prova que os cliques funcionaram, nada mais.', 'warn')
 + h2('No papel') + p('Reescreva o login da Aula 09 nesse formato: campo, valor e ActionMode. Quantas linhas são <b>Verify</b>?')),
('06-dados-e-combinacoes', 'Dados e combinações', 'TestSheet, Instances e Template', lead('Um TestCase com dados fixos cobre um caso. O <b>TestCase-Design</b> planeja os outros, com as técnicas de partição de equivalência e valor-limite.')
 + table(['Peça', 'O que é', 'Exemplo'], [['TestSheet', 'a folha que reúne o que varia', 'Cotação'], ['Attribute', 'o que varia', 'Valor segurado'], ['Instance', 'um valor possível', 'mínimo, máximo, acima do máximo'], ['StraightThrough', 'o caminho mais usado, a base', 'o caso típico, todo válido']])
 + h2('Quantos casos gerar?') + p('A documentação compara os métodos com 3 Attributes de 3 Instances cada:')
 + table(['Método', 'Casos', 'Ideia'], [['All combinations', '27', 'tudo com tudo'], ['Pairwise', '10', 'todo par de valores aparece'], ['Linear expansion', '7', 'parte do StraightThrough e troca um valor por vez'], ['Orthogonal', '3', 'cada valor aparece ao menos uma vez']])
 + p('A Linear expansion facilita o diagnóstico: se um caso falha, você sabe qual valor mudou.')
 + h2('Do molde aos testes') + steps(['Crie o TestSheet com Attributes e Instances.', 'Botão direito: <b>Generate Instances</b> e escolha o método.', 'Converta o TestCase em <b>Template</b>.', 'Ligue o Template ao TestSheet e aponte cada campo para o seu Attribute.', 'Botão direito no Template: <b>Create TemplateInstance</b>. Sai um TestCase por combinação.']) + p(NE)
 + p('É o mesmo princípio do <code>Esquema do Cenário</code> com a tabela <code>Exemplos</code>.')),
('07-reaproveitar', 'Reaproveitar passos', 'Blocos, parâmetros e buffers', lead('Copiar o mesmo começo em 30 TestCases cria 30 lugares para corrigir. O Tosca resolve com blocos reutilizáveis.')
 + steps(['No TestCase, selecione os passos que se repetem.', 'Botão direito e crie o <b>Reusable TestStepBlock</b>.', 'O Tosca guarda o bloco numa <b>TestStepLibrary</b> e deixa uma referência no lugar.', 'Crie <b>Business Parameters</b> para o que muda a cada uso.', 'No bloco, o campo recebe <code>{PL[NomeDoParametro]}</code>; na referência, você informa o valor.']) + p(NE)
 + h2('Qual usar?') + table(['Preciso guardar', 'Use', 'Sintaxe'], [['um valor que muda a cada uso do bloco', 'Business Parameter', '<code>{PL[Nome]}</code>'], ['um valor lido da tela durante o teste', 'Buffer', '<code>{B[Nome]}</code>'], ['a URL do ambiente em que o teste roda', 'Test Configuration Parameter', '<code>{CP[Nome]}</code>']])
 + note('Senhas', 'Não deixe senha real em Value nem em nome de parâmetro. Use contas fictícias de treino.', 'warn')),
('08-executar', 'Executar e ler o resultado', 'ScratchBook, ExecutionList e Recovery', lead('Primeiro o rascunho, depois a execução oficial.')
 + table(['Onde', 'Para quê', 'Guarda resultado?'], [['<b>ScratchBook</b>', 'testar um passo ou um TestCase enquanto monta', 'não'], ['<b>ExecutionList</b>', 'rodar de verdade, na ordem definida', 'sim']])
 + steps(['Deixe o site aberto na tela em que o primeiro passo começa.', 'No TestCase, botão direito: <b>Run in ScratchBook</b>. Se falhar, leia a coluna <b>Loginfo</b>.', 'Na aba <b>Execution</b>, crie a ExecutionList <code>Automobile</code>.', 'Arraste o TestCase para ela. Ele vira uma <b>ExecutionEntry</b>.', 'Selecione a lista e aperte <kbd>F6</kbd> (Run).', 'Abra o <b>ActualLog</b> e veja o resultado da última execução.']) + p(NE)
 + h2('Leia o resultado') + table(['Situação', 'O que investigar'], [['Passed', 'Havia Verify? Então confere.'], ['Failed', 'O sistema não se comportou como esperado. Compare esperado e obtido; pode ser um bug.'], ['Error', 'O teste não conseguiu seguir. Veja se a tela mudou, se o controle foi achado, se o ambiente está no ar.']])
 + p('Rodar de novo sobrescreve o ActualLog. Para guardar uma rodada, <b>arquive</b> o log.')
 + h2('Quando algo trava no meio') + p('Um <b>Recovery Scenario</b> são passos corretivos que o Tosca tenta quando há falha. Se não der certo, entra o <b>CleanUp Scenario</b>, que deixa o terreno limpo para o próximo teste. Os dois valem na ExecutionList, não no ScratchBook.')
 + h2('Quebra e conserta') + p('Repita o ritual da Aula 10: troque o valor de um Verify, rode, leia o erro, explique e conserte.')),
('09-fechamento', 'Fechamento', 'Checklist, erros comuns e fontes', lead('Você percorreu o ciclo inteiro: escanear, montar, combinar, executar e ler.')
 + steps(['Explico Module, TestCase e ExecutionList com as minhas palavras.', 'Sei escanear uma tela e deixar um controle único.', 'Diferencio Input, Verify e Buffer.', 'Sei por que Linear expansion gera menos casos que All combinations.', 'Sei quando usar ScratchBook e quando usar ExecutionList.'])
 + h2('Erros comuns') + table(['Sintoma', 'Provável causa', 'O que fazer'], [['O navegador não aparece ou não é lido no scan', 'extensão ausente ou desativada', 'instale ou ative a extensão da Tricentis'], ['Controle não encontrado na execução', 'a tela mudou ou o site está em outra página', 'abra na tela inicial; se mudou, corrija o Module'], ['Vários controles encontrados', 'identificação fraca', 'Make Unique ou mais propriedades'], ['Passou, mas o sistema está errado', 'falta Verify', 'acrescente a conferência'], ['Não consigo editar', 'objeto sem checkout, em workspace multi-user', 'faça o checkout']])
 + h2('Continue') + p('A Tricentis Academy tem a trilha oficial, em inglês, até a certificação Automation Specialist.')
 + fontes([('https://docs.tricentis.com/all/home.htm', 'Tricentis, página inicial da documentação'), (TB + 'tutorial/introduction.htm', 'Tosca 2026.1, tutorial First Steps'), (TB + 'tutorial/modules_create.htm', 'Escanear a aplicação de treino'), (TB + 'tutorial/creating_test_cases.htm', 'Criar o TestCase de treino'), (TB + 'tutorial/executionlist.htm', 'Executar o TestCase de treino'), (TB + 'tbox/action_modes.htm', 'ActionModes'), (TB + 'testcase_design/instance_combinatorics.htm', 'Gerar e combinar Instances'), (TB + 'tosca_commander/execution_results.htm', 'Resultados da execução'), ('https://academy.tricentis.com/path/automation-specialist-for-tricentis-tosca', 'Tricentis Academy, trilha Automation Specialist')])),
]
build('tutorial-antigravity', 'tantigravity', 'Google Antigravity', 'Guia prático · Antigravity', 'Conheça a plataforma de agentes do Google, o plano de implementação e como revisar o que o agente faz.', ANTI)
build('tutorial-agentes', 'tagentes', 'Agentes de IA', 'Guia prático · Agentes', 'Como um agente de IA decide, age e verifica o próprio trabalho, e qual é o seu papel nisso.', AGENTES)
build('tutorial-gemini', 'tgemini', 'Google AI Studio e Gemini', 'Guia prático · Gemini API', 'Chave de API com segurança, primeiros prompts e como chamar o modelo por código.', GEMINI)
build('tutorial-swagger', 'tswagger', 'Swagger Editor e OpenAPI', 'Guia prático · OpenAPI', 'Entenda o contrato de uma API e escreva o seu no Swagger Editor.', SWAGGER)
build('tutorial-git', 'tgit', 'Git do zero', 'Guia prático · Pro Git', 'Do primeiro commit ao envio para o servidor, com os comandos que você mais vai usar.', GIT)
build('tutorial-github', 'tgithub', 'GitHub do zero', 'Guia prático · GitHub', 'Conta segura, repositório, push e pull request, passo a passo.', GITHUB)
build('tutorial-tosca', 'ttosca', 'Tricentis Tosca do zero', 'Guia prático · Tosca 2026.1', 'Automação sem código, do primeiro scan à leitura do resultado, com a aplicação de treino da Tricentis.', TOSCA)
