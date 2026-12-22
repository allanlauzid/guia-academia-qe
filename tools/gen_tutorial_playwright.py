"""Gera tutorial-playwright/ (índice + capítulos) no mesmo formato do tutorial-bruno/, reaproveitando o CSS e o JS dele.

    python3 tools/gen_tutorial_playwright.py

Conteúdo: documentação oficial do Playwright (playwright.dev, consultada em 18/12/2026) + Aula 08 da Academia.
Nenhum comando foi executado para escrever os capítulos; o capítulo 0 avisa isso. Arquivos em LF.
"""
import html
from pathlib import Path

from tutorial_docs import docs_box

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'tutorial-playwright'
E = html.escape

def code(s, lang=''):
    return f'<pre class="code"><code>{E(s.strip(chr(10)))}</code></pre>'
def p(s): return f'<p>{s}</p>'
def h2(s): return f'<h2>{s}</h2>'
def ul(items): return '<ul class="clean">' + ''.join(f'<li>{i}</li>' for i in items) + '</ul>'
def steps(items): return '<ol class="steps">' + ''.join(f'<li><label><input type="checkbox"><span>{i}</span></label></li>' for i in items) + '</ol>'
def note(title, body, kind=''):
    return f'<div class="note{" " + kind if kind else ""}"><p class="nt">{title}</p><p>{body}</p></div>'
def table(head, rows):
    return '<div class="tw"><table><thead><tr>' + ''.join(f'<th>{c}</th>' for c in head) + '</tr></thead><tbody>' + ''.join('<tr>' + ''.join(f'<td>{c}</td>' for c in r) + '</tr>' for r in rows) + '</tbody></table></div>'
NE = '<span class="tag">não executado</span>'


def T(tpl):
    """Mini-template: {expr} é avaliado com eval; {{ e }} fora de expressão viram chaves literais (compatível com Python 3.10)."""
    out, i, n = [], 0, len(tpl)
    while i < n:
        c = tpl[i]
        if c == '{' and tpl[i:i+2] == '{{': out.append('{'); i += 2; continue
        if c == '}' and tpl[i:i+2] == '}}': out.append('}'); i += 2; continue
        if c == '{':
            depth, j, q = 1, i + 1, None
            while j < n and depth:
                ch = tpl[j]
                if q:
                    if ch == '\\': j += 1
                    elif ch == q: q = None
                elif ch in '"\'': q = ch
                elif ch == '{': depth += 1
                elif ch == '}': depth -= 1
                j += 1
            out.append(str(eval(tpl[i+1:j-1], globals()))); i = j; continue
        out.append(c); i += 1
    return ''.join(out)

CH = []  # (slug, título curto, descrição, corpo)

CH.append(('00-comece-aqui', 'Comece aqui', 'Como o guia funciona', T(r'''<p class="lead">Este guia ensina a automatizar testes de páginas web com o <b>Playwright</b>, do zero, em JavaScript. Ele segue a documentação oficial e liga cada passo ao que a Academia mostrou na Aula 08.</p>
{h2("Como usar")}{ul(["<b>Siga na ordem.</b> Cada capítulo assume o anterior.","<b>Deixe o terminal e o VS Code abertos ao lado</b> e faça cada passo.","<b>Marque os passos</b> que já fez; o progresso fica salvo neste navegador.","<b>Copie os comandos</b> com o botão Copiar de cada bloco."])}
{note("De onde vem o conteúdo","Os comandos e os conceitos vêm da documentação oficial do Playwright (playwright.dev), consultada em 18/12/2026. O que a Academia ensinou na Aula 08 aparece indicado como <b>Aula 08</b>. Nenhum comando foi executado para escrever este guia: tudo que veio só da documentação está marcado como " + NE + ", então confira a saída no seu computador.","info")}
{note("Versões","A documentação atual lista o Node.js 22, 24 ou 26 como versões suportadas. A Aula 08 pediu o Node.js LTS e fixou o Playwright em <code>1.66.0</code> no projeto da turma. Quando a documentação e o projeto da turma divergirem, siga o projeto da turma e use este guia para entender os conceitos.","warn")}''')))

CH.append(('01-o-que-e-o-playwright', 'O que é o Playwright', 'Teste = ações + asserções', T(r'''<p class="lead">O Playwright abre um navegador de verdade, faz o que uma pessoa faria na página e confere se o resultado é o esperado.</p>
{h2("A ideia central")}{p("Um teste no Playwright executa <b>ações</b> (abrir uma página, clicar, digitar) e depois <b>verifica o estado</b> da página com uma asserção.")}
{h2("Palavras que você vai ver o tempo todo")}{table(["Termo","O que é"],[["<code>test</code>","Define um caso de teste."],["<code>expect</code>","Faz a asserção: compara o que aconteceu com o que você esperava."],["<code>page</code>","A página do navegador, entregue a cada teste (é uma <i>fixture</i>)."],["Locator","O jeito de encontrar um elemento na página, como um botão ou um título."],["Contexto do navegador","Um perfil novo do navegador, criado para cada teste. Um teste não interfere no outro."]])}
{h2("Os navegadores")}{p("Por padrão, os testes rodam em todos os navegadores configurados no <code>playwright.config</code>. Você escolhe um só com <code>--project</code> (capítulo 4).")}
{h2("Na Academia: três peças")}{p("Na Aula 08, o módulo usa o Playwright junto com o <b>Cucumber</b> (para escrever o cenário em Gherkin) e o <b>playwright-bdd</b> (que liga os dois). O fluxo tem cinco etapas:")}
<ol class="clean"><li><b>Feature</b>: o cenário em Gherkin.</li><li><b>bddgen</b>: converte a feature em teste.</li><li><b>Steps</b>: o JavaScript de cada frase.</li><li><b>playwright test</b>: roda o teste.</li><li><b>Relatório</b>: mostra o resultado.</li></ol>
{h2("Onde roda")}{p("Segundo a documentação: Windows 11 ou superior (ou WSL), macOS 14 ou superior, e Debian 12/13 ou Ubuntu 22.04/24.04/26.04. É preciso ter o Node.js instalado.")}''')))

CH.append(('02-instalacao', 'Instalação', 'Jeito oficial e jeito da Academia', T(r'''<p class="lead">Há dois caminhos: o instalador oficial, que cria um projeto de exemplo, e o projeto da Academia, com versões fixas. Os dois levam ao mesmo lugar.</p>
{h2("Antes de tudo")}{p("Na Aula 08, a ordem foi: <b>Node.js (LTS)</b>, <b>Visual Studio Code</b> e <b>Git</b>, com duas extensões do VS Code. Reserve de 40 a 60 minutos, internet estável e cerca de 600 MB em disco.")}
{steps(["Instale o Node.js LTS. No instalador, não marque o Chocolatey (Aula 08).","Instale o VS Code e ative <b>File &gt; Auto Save</b> (Aula 08).","Instale o Git com a instalação padrão (Aula 08).","<b>Feche e abra o terminal</b> e confira: <code>node -v</code>, <code>npm -v</code>, <code>git --version</code>, <code>code -v</code>."])}
{h2("Jeito 1: o instalador oficial " + NE)}{code("npm init playwright@latest")}
{p("O instalador faz quatro perguntas. Os padrões estão entre parênteses:")}{ul(["<b>Linguagem:</b> TypeScript ou JavaScript (o padrão é TypeScript). Na Academia usamos <b>JavaScript</b>.","<b>Pasta dos testes:</b> <code>tests</code>, ou <code>e2e</code> se <code>tests</code> já existir.","<b>Workflow do GitHub Actions:</b> recomendado para integração contínua.","<b>Instalar os navegadores do Playwright:</b> sim."])}
{note("Pode rodar de novo","Rodar o comando outra vez não sobrescreve os testes que você já tem. Em projeto existente, as dependências entram no <code>package.json</code> atual.","info")}
{h2("Jeito 2: o projeto da Academia (Aula 08)")}{p("O projeto <code>academia-playwright</code> já traz um <code>package.json</code> com versões fixas, para toda a turma rodar exatamente a mesma coisa. Abra a pasta no VS Code (<b>File &gt; Open Folder</b>) e, no terminal do VS Code, rode:")}
{code("npm install\nnpx playwright install chromium\n\n# Plano B (download falhou ou travou):\nnpx playwright install --force chromium")}
{note("Plano C","Se mesmo com <code>--force</code> o Chromium não baixar por restrição de rede, acrescente <code>channel: 'msedge'</code> (Windows) ou <code>channel: 'chrome'</code> (Mac) dentro de <code>use</code>, logo abaixo de <code>baseURL</code>, no <code>playwright.config.js</code> (Aula 08).")}
<p><a href="../index.html#academy/qe-aula-08/s09">Veja o projeto completo no Caderno da Aula 08</a>, com botão para baixar o .zip.</p>
{h2("Confirme a instalação")}{code("npx playwright --version")}{p("No projeto da Academia, a saída esperada é <code>Version 1.66.0</code> (Checkpoint 1 da Aula 08).")}
{steps(["Rodei os quatro comandos de versão e nenhum deu erro.","<code>npx playwright --version</code> mostrou a versão esperada."])}''')))

CH.append(('03-o-que-foi-criado', 'O que foi criado', 'Pastas e arquivos do projeto', T(r'''<p class="lead">Depois da instalação, o projeto tem poucos arquivos. Saber o papel de cada um evita muita confusão.</p>
{h2("Projeto criado pelo instalador oficial " + NE)}{code("playwright.config.ts\npackage.json\npackage-lock.json\ntests/\n  example.spec.ts")}
{table(["Arquivo","Para que serve"],[["<code>playwright.config.ts</code>","Configurações do Playwright: navegadores, tempos limite, relatório."],["<code>package.json</code>","A ficha do projeto Node: nome, scripts e dependências."],["<code>package-lock.json</code>","Registra as versões exatas instaladas."],["<code>tests/example.spec.ts</code>","Um teste de exemplo para você rodar já."]])}
{h2("Projeto da Academia (Aula 08)")}{code("academia-playwright/\n  .vscode/\n    extensions.json\n    settings.json\n  features/\n    acesso.feature\n  steps/\n    acesso.steps.js\n  support/\n    bdd.js\n  .gitignore\n  package.json\n  playwright.config.js")}
{table(["Pasta ou arquivo","Para que serve"],[["<code>features/</code>","Os cenários em Gherkin, na <b>raiz</b> do projeto."],["<code>steps/</code>","O JavaScript de cada frase da feature."],["<code>support/bdd.js</code>","Cria <code>Given</code>, <code>When</code> e <code>Then</code> uma vez só, para todos os steps."],["<code>playwright.config.js</code>","É JavaScript (e não JSON) porque executa lógica, como ligar o BDD ao Playwright."],["<code>.gitignore</code>","Mantém fora do Git as pastas pesadas ou geradas e os segredos."],["<code>.vscode/</code>","Extensões recomendadas e ajustes do editor."]])}''')))

CH.append(('04-rodar-os-testes', 'Rodar os testes', 'Comandos, navegador visível e relatório', T(r'''<p class="lead">Rodar é o que você mais vai fazer. Estes são os comandos da documentação oficial. {NE}</p>
{h2("Os comandos")}{table(["O que fazer","Comando"],[["Todos os testes","<code>npx playwright test</code>"],["Um arquivo","<code>npx playwright test tests/example.spec.ts</code>"],["Vários arquivos ou pastas","<code>npx playwright test tests/a/ tests/b/</code>"],["Um teste pelo título","<code>npx playwright test -g \"texto do título\"</code>"],["Com o navegador visível","<code>npx playwright test --headed</code>"],["Só um navegador","<code>npx playwright test --project=chromium</code>"],["Modo UI","<code>npx playwright test --ui</code>"],["Modo debug","<code>npx playwright test --debug</code>"],["Abrir o relatório","<code>npx playwright show-report</code>"]])}
{h2("O que acontece por padrão")}{ul(["Os testes rodam <b>sem janela</b> (<i>headless</i>).","Rodam <b>em paralelo</b>.","O resultado aparece no terminal.","Rodam em <b>todos os navegadores</b> configurados, a menos que você use <code>--project</code>."])}
{h2("Na Academia (Aula 08)")}{p("O <code>package.json</code> do projeto tem atalhos. Todos rodam o <code>bddgen</code> antes, para converter as features em testes:")}{table(["Atalho","O que faz"],[["<code>npm test</code>","<code>bddgen &amp;&amp; playwright test</code>"],["<code>npm run test:headed</code>","Mostra o navegador."],["<code>npm run test:ui</code>","Abre o modo UI."],["<code>npm run report</code>","<code>playwright show-report</code>"]])}
{h2("Pratique")}{steps(["Rodei todos os testes e vi o resultado no terminal.","Rodei de novo com <code>--headed</code> e vi o navegador abrir.","Abri o relatório com <code>show-report</code>."])}''')))

CH.append(('05-primeiro-teste', 'Seu primeiro teste', 'test, expect, esperas e hooks', T(r'''<p class="lead">Um teste cabe em poucas linhas. Aqui está um exemplo baseado na documentação. {NE}</p>
{code("import { test, expect } from '@playwright/test';\n\ntest('abre a página de instalação', async ({ page }) => {\n  await page.goto('https://playwright.dev/');\n  await page.getByRole('link', { name: 'Get started' }).click();\n  await expect(page.getByRole('heading', { name: 'Installation' })).toBeVisible();\n});")}
{h2("Linha por linha")}{ul(["<code>test(...)</code> define o caso de teste.","<code>page.goto()</code> abre a URL.","<code>getByRole()</code> encontra um elemento pelo papel e pelo nome, como um link.","<code>click()</code> faz a ação no elemento.","<code>expect()</code> faz a asserção final."])}
{h2("Esperas automáticas")}{p("Antes de cada ação, o Playwright espera o elemento estar pronto. Asserções como <code>toBeVisible</code>, <code>toHaveText</code> e <code>toHaveTitle</code> também esperam a condição acontecer. Por isso, quase nunca é preciso escrever uma espera manual, e os testes ficam mais estáveis.")}
{h2("Cada teste é isolado")}{p("O <code>page</code> chega ao teste como uma <i>fixture</i>. Cada teste ganha um contexto de navegador novo, como um perfil limpo: o que um teste faz não afeta o seguinte.")}
{h2("Agrupar e preparar")}{code("import { test, expect } from '@playwright/test';\n\ntest.describe('página inicial', () => {\n  test.beforeEach(async ({ page }) => {\n    await page.goto('https://playwright.dev/');\n  });\n\n  test('tem o título esperado', async ({ page }) => {\n    await expect(page).toHaveTitle(/Playwright/);\n  });\n});")}
{table(["Recurso","Quando roda"],[["<code>test.describe</code>","Agrupa testes relacionados."],["<code>test.beforeEach</code> e <code>test.afterEach</code>","Antes e depois de cada teste do grupo."],["<code>test.beforeAll</code> e <code>test.afterAll</code>","Uma vez por <i>worker</i>, antes e depois de todos os testes."]])}
{h2("Pratique")}{steps(["Criei um arquivo <code>.spec</code> com o primeiro teste e rodei.","Troquei a asserção por <code>toHaveTitle</code> e rodei de novo.","Movi o <code>page.goto</code> para um <code>beforeEach</code>."])}''')))

CH.append(('06-localizadores-e-codegen', 'Localizadores e Codegen', 'Encontrar elementos com segurança', T(r'''<p class="lead">O Playwright encontra elementos por <b>locators</b>. Quanto mais parecido com o que o usuário vê, mais estável o teste. {NE}</p>
{h2("Os locators recomendados")}{table(["Locator","Encontra por","Exemplo"],[["<code>getByRole</code>","Papel de acessibilidade e nome","<code>page.getByRole('button', { name: 'Sign in' })</code>"],["<code>getByText</code>","Texto visível","<code>page.getByText('Welcome, John')</code>"],["<code>getByLabel</code>","Rótulo de um campo","<code>page.getByLabel('Password')</code>"],["<code>getByPlaceholder</code>","Placeholder do campo","<code>page.getByPlaceholder('name@example.com')</code>"],["<code>getByAltText</code>","Atributo <code>alt</code> de imagens","<code>page.getByAltText('playwright logo')</code>"],["<code>getByTitle</code>","Atributo <code>title</code>","<code>page.getByTitle('Issues count')</code>"],["<code>getByTestId</code>","Atributo <code>data-testid</code>","<code>page.getByTestId('directions')</code>"]])}
{h2("Qual escolher primeiro")}{p("A documentação recomenda priorizar o que o usuário percebe: primeiro <code>getByRole</code>; depois rótulos e placeholders para formulários; texto para elementos sem interação; e <code>alt</code>, <code>title</code> e <code>testid</code> quando nada disso servir. <b>CSS e XPath ficam por último</b>, porque quebram quando o layout muda. Na Aula 08, a turma usou <code>getByTestId</code> no projeto de treino.")}
{h2("Filtrar e encadear")}{code("page.getByRole('listitem')\n  .filter({ hasText: 'Product 2' })\n  .getByRole('button', { name: 'Add to cart' })\n  .click();")}
{p("O <code>filter</code> aceita <code>hasText</code>, <code>hasNotText</code>, <code>has</code> e <code>hasNot</code>.")}
{note("Strictness","Numa ação em um único elemento, como <code>click()</code>, o locator dá erro se encontrar <b>mais de um</b> elemento. Em vez de forçar com <code>first()</code> ou <code>nth()</code>, o recomendado é criar um locator que aponte para um só elemento.","warn")}
{h2("Codegen: deixe o Playwright sugerir")}{code("npx playwright codegen demo.playwright.dev/todomvc")}
{p("O comando abre <b>duas janelas</b>: o navegador, onde você interage, e o <b>Playwright Inspector</b>, onde o código aparece. A URL é opcional.")}
{ul(["<b>Record:</b> grava suas ações e gera o código, com locators por papel, texto e test id.","<b>Asserções:</b> use o ícone da barra de ferramentas e clique no elemento para verificar visibilidade, texto ou valor.","<b>Pick Locator:</b> depois de parar a gravação, passe o mouse sobre a página, clique no elemento e copie o locator.","<b>Copiar:</b> o botão de copiar leva o código ou o locator para o seu projeto."])}
{note("Codegen não é IA","Na Aula 08 o professor destacou que o Codegen é um utilitário do próprio Playwright, que inspeciona a página para ajudar a achar locators. Ele não usa inteligência artificial.")}
{h2("No VS Code")}{p("Com a extensão <code>ms-playwright.playwright</code>, o painel de testes tem <b>Record new</b> e <b>Pick locator</b>. No Pick locator, você clica no elemento no navegador e o locator é copiado.")}''')))

CH.append(('07-depurar-testes', 'Depurar testes', 'VS Code, Inspector e trace', T(r'''<p class="lead">Quando um teste falha, você tem três ferramentas boas. Comece pela mais simples. {NE}</p>
{h2("1. VS Code com a extensão")}{ul(["<b>Instalar:</b> na aba Extensões (<code>Ctrl+Shift+X</code>), procure <code>ms-playwright.playwright</code>.","<b>Rodar:</b> abra o ícone <b>Testing</b>. O play ao lado do teste roda só ele; ao lado do arquivo, roda o arquivo todo.","<b>Ver o navegador:</b> ative <b>Show Browser</b>.","<b>Breakpoint:</b> clique ao lado do número da linha. Depois clique com o botão direito no teste e escolha <b>Debug Test</b>.","<b>Pick locator:</b> clique no elemento no navegador e pressione Enter para copiar."])}
{p("Quando o teste falha, o editor mostra o valor esperado, o valor recebido e o registro das chamadas.")}
{h2("2. Playwright Inspector")}{code("npx playwright test --debug\nnpx playwright test example.spec.ts:10 --debug\nnpx playwright test --project=chromium --debug")}
{p("O Inspector abre junto com o navegador e deixa você avançar passo a passo, editar locators e ver se o elemento estava visível, habilitado e estável. Com <code>--debug</code>, o tempo limite padrão passa a ser zero.")}
{p("Para parar num ponto exato do teste, escreva <code>await page.pause();</code> e rode em modo debug.")}
{h2("3. Trace Viewer")}{p("O trace guarda a linha do tempo do teste, com o antes e o depois de cada ação, o estado da página, o console, a rede e o código. Para gravar um trace numa execução local:")}{code("npx playwright test --trace on\nnpx playwright show-report")}
{p("No relatório, clique no ícone de trace ao lado do teste. Na configuração da Academia (Aula 08), o trace e a captura de tela só são guardados quando o teste falha.")}
{h2("Pratique")}{steps(["Coloquei um breakpoint e rodei <b>Debug Test</b>.","Rodei <code>npx playwright test --debug</code> e avancei um passo.","Gerei um trace e abri no relatório."])}''')))

CH.append(('08-playwright-e-cucumber', 'Playwright + Cucumber', 'O projeto da Aula 08', T(r'''<p class="lead">Na Academia, o cenário é escrito em Gherkin e ligado ao Playwright pelo <b>playwright-bdd</b>. Este capítulo resume o que a Aula 08 construiu.</p>
{h2("1. A feature")}{p("O arquivo fica em <code>features/</code>, na raiz do projeto, e usa português com <code># language: pt</code>.")}{code("# language: pt\n\n@acesso\nFuncionalidade: Acesso à plataforma\n  Como aluno da academia\n  Quero abrir a plataforma\n  Para começar a praticar automação\n\n  Cenário: Abrir a tela de login\n    Dado que acesso a plataforma\n    Então vejo o botão \"Entrar\"")}
{ul(["<code># language: pt</code> precisa de <code>#</code>, um espaço e os dois-pontos.","<code>@acesso</code> é uma tag, para rodar só esta funcionalidade quando o projeto crescer.","As palavras-chave diferenciam maiúsculas e acentos: <code>Cenário</code>, não <code>Cenario</code>."])}
{h2("2. O bddgen")}{code("npx bddgen")}{p("Antes de criar os steps, o resultado esperado é <code>Missing step definitions</code> com o esqueleto do código. <b>Isso não é erro de instalação</b>: significa que o Gherkin foi lido e só faltam os steps.")}
{h2("3. Os steps")}{code("import { expect } from \"@playwright/test\";\nimport { Given, Then } from \"../support/bdd.js\";\n\nGiven('que acesso a plataforma', async ({ page }) => {\n  await page.goto('/');\n});\n\nThen('vejo o título {string}', async ({ page }, titulo) => {\n  await expect(page.getByRole('heading', { name: titulo })).toBeVisible();\n});\n\nThen('vejo o botão {string}', async ({ page }, nome) => {\n  await expect(page.getByRole('button', { name: nome })).toBeVisible();\n});")}
{p("Cada frase da feature precisa ter um step com o <b>mesmo texto</b>. O <code>{ page }</code> é a fixture da página, a mesma do Playwright puro. O <code>page.goto('/')</code> usa o <code>baseURL</code> do <code>playwright.config.js</code>.")}
{note("Igual à versão final da Aula 08","Ao vivo, a primeira versão usou <code>getByTestId</code>, que o Pick Locator mostrou. O projeto final entregue pelo instrutor usa <code>getByRole</code> com o texto vindo da feature, que é também o locator que a documentação recomenda primeiro.","info")}
{h2("4. Rodar")}{code("npm test")}{p("O script roda <code>bddgen &amp;&amp; playwright test</code>. Quando tudo dá certo, o terminal termina com <code>1 passed</code>.")}
{p("Os testes gerados ficam em <code>.features-gen/</code>, uma pasta que o <code>.gitignore</code> deixa fora do Git.")}
{h2("Pratique")}{steps(["Escrevi a feature em <code>features/</code> e salvei.","Rodei <code>npx bddgen</code> e vi o <code>Missing step definitions</code>.","Criei os steps e rodei <code>npm test</code> até ver <code>1 passed</code>."])}''')))

CH.append(('09-erros-comuns', 'Erros comuns', 'Sintoma, causa e correção', T(r'''<p class="lead">A Aula 08 resolveu ao vivo os erros que apareceram nas máquinas da turma. Guarde esta tabela.</p>
{table(["Sintoma","Causa","Correção"],[["<code>npx bddgen</code> não imprime nada","Arquivo <code>.feature</code> não salvo","Salvar e ativar <b>File &gt; Auto Save</b>."],["<code>bdd is not defined</code>","Nome do arquivo colado na linha 1 do código","Remover a linha colada e começar no <code>import</code>."],["Erro de sintaxe ou de extensão","Arquivo salvo com a extensão errada","Conferir <code>package.json</code>, <code>settings.json</code> e <code>playwright.config.js</code>."],["Arquivo não encontrado","Pasta <code>features/</code> dentro de <code>.vscode/</code>, ou <code>suport</code> com um <code>p</code> só","Mover para a raiz e renomear para <code>support/</code>."],["Erro de sintaxe na feature","Falta o <code>#</code>, ou há espaço antes dos dois-pontos","Usar <code># language: pt</code> e <code>Cenário:</code> sem espaço antes dos dois-pontos."],["Palavras do Gherkin sem cor","Letra minúscula ou falta de acento","Respeitar maiúsculas e acentos."],["<code>Playwright requires Node.js 20+</code>","Node.js antigo","Atualizar para o Node.js LTS e reabrir o terminal."]])}
{h2("Mais um erro frequente")}{p("Um <code>click()</code> que dá erro porque o locator encontrou <b>mais de um</b> elemento (strictness). A solução é um locator mais específico, como <code>getByRole</code> com <code>name</code>, ou um <code>filter</code>.")}''')))

CH.append(('10-fechamento', 'Fechamento', 'Atualizar, checklist e fontes', T(r'''<p class="lead">Você chegou ao fim. Aqui estão a lista de conferência e as fontes.</p>
{h2("Atualizar o Playwright " + NE)}{code("npm install -D @playwright/test@latest\nnpx playwright install --with-deps")}
{note("No projeto da turma","O projeto da Academia fixa as versões de propósito. Atualize só se o professor pedir.","warn")}
{h2("Lista de conferência")}{steps(["Node.js, VS Code e Git instalados e conferidos.","Playwright instalado, com o Checkpoint 1 confirmado.","Sei rodar os testes, com e sem navegador visível, e abrir o relatório.","Sei escrever um teste com <code>test</code>, <code>expect</code> e um locator.","Sei usar o Codegen e o Pick Locator.","Sei depurar com o VS Code, o Inspector ou o trace.","Escrevi uma feature, gerei com <code>bddgen</code> e rodei com <code>npm test</code>."])}
{h2("Fontes")}<ul class="clean"><li><a href="https://playwright.dev/docs/intro" rel="noopener">Installation (intro)</a></li><li><a href="https://playwright.dev/docs/writing-tests" rel="noopener">Writing tests</a></li><li><a href="https://playwright.dev/docs/running-tests" rel="noopener">Running tests</a></li><li><a href="https://playwright.dev/docs/locators" rel="noopener">Locators</a></li><li><a href="https://playwright.dev/docs/codegen-intro" rel="noopener">Generating tests (Codegen)</a></li><li><a href="https://playwright.dev/docs/debug" rel="noopener">Debugging tests</a></li><li><a href="https://playwright.dev/docs/trace-viewer-intro" rel="noopener">Trace Viewer</a></li><li><a href="https://playwright.dev/docs/getting-started-vscode" rel="noopener">VS Code extension</a></li></ul>
{p("Os trechos marcados como <b>Aula 08</b> vêm do Caderno da Aula 08 desta Academia.")}''')))

N = len(CH)
HEAD = '<!doctype html><html lang="pt-BR" data-area="guia" data-tut="tplaywright"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
THEME = "<script>try{document.documentElement.dataset.theme=localStorage.getItem('guia-qa-theme')==='dark'?'dark':'light'}catch(e){document.documentElement.dataset.theme='light'}</script>"
ASSETS = '<link rel="stylesheet" href="../tutorial-bruno/assets/tutorial.css"><script src="../tutorial-bruno/assets/tutorial.js" defer></script>'
def top(): return f'<a class="skip" href="#main">Ir para o conteúdo</a>\n<header class="top"><a class="guia" href="../index.html#academy/tutoriais">← Tutoriais<span class="sr"> da Academia QE</span></a><a class="brand" href="index.html">Automação web com Playwright</a><div class="prog" role="progressbar" aria-label="Progresso" aria-valuemin="0" aria-valuemax="{N}" aria-valuenow="0"><i></i></div></header>'
def side(cur):
    items = ''.join(f'<li><a href="{s}.html" data-step="{s}"' + (' aria-current="page"' if s == cur else '') + f'><span class="n">{i}</span><span class="t">{E(t)}</span></a></li>' for i, (s, t, d, b) in enumerate(CH))
    return f'<nav class="side" aria-label="Capítulos"><ol>{items}</ol></nav>'

OUT.mkdir(exist_ok=True)
def write(name, text): (OUT / name).write_text(text if text.endswith('\n') else text + '\n', encoding='utf-8', newline='\n')

for i, (slug, title, desc, body) in enumerate(CH):
    prev = CH[i - 1] if i else None; nxt = CH[i + 1] if i < N - 1 else None
    pager = '<nav class="pager" aria-label="Navegação entre capítulos">' + (f'<a class="btn" href="{prev[0]}.html" rel="prev">Anterior: {E(prev[1])}</a>' if prev else '<a class="btn" href="index.html">Início</a>') + (f'<a class="btn primary" href="{nxt[0]}.html" rel="next" data-done="{slug}">Próximo: {E(nxt[1])}</a>' if nxt else f'<a class="btn primary" href="../index.html#academy/tutoriais" data-done="{slug}">Voltar aos tutoriais</a>') + '</nav>'
    page = f'{HEAD}\n<title>{E(title)} · Automação web com Playwright</title>{THEME}{ASSETS}</head>\n<body>{top()}\n<div class="layout">{side(slug)}\n<main id="main"><p class="meta">Capítulo {i}</p><h1>{E(title)}</h1>{body}{pager}</main></div></body></html>'
    write(f'{slug}.html', page)

cards = ''.join(f'<li><a href="{s}.html" data-step="{s}"><span class="n">{i}</span><span><b>{E(t)}</b><br><span class="d">{E(d)}</span></span><span class="ok" aria-hidden="true"></span></a></li>' for i, (s, t, d, b) in enumerate(CH))
index = f'{HEAD}\n<title>Automação web com Playwright</title>{THEME}{ASSETS}</head>\n<body>{top()}\n<main id="main" class="home"><p class="meta">Guia prático · Playwright 1.66 · JavaScript</p><h1>Automação web com Playwright</h1><p class="lead">Do zero até rodar testes, com a documentação oficial e o projeto da Aula 08. Um capítulo por vez.</p>\n{docs_box("tutorial-playwright")}\n<ol class="chapters">{cards}</ol></main></body></html>'
write('index.html', index)
print(f'{N} capítulos + índice em {OUT}')
