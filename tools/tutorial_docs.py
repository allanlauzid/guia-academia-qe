"""Caixa "Baseado na documentação oficial" do topo de cada tutorial (tutorial-*/index.html).

    python3 tools/tutorial_docs.py    # regrava só a caixa do tutorial-bruno (o HTML dele não tem gerador)

Os outros tutoriais recebem a caixa pelos geradores (gen_tutorial_playwright.py e gen_tutorials_extra.py), que importam docs_box().
Para trocar um link, edite DOCS e rode os três scripts. Em DOCS: (texto, principais, outras); cada link é (nome, endereço).
"""
import html
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PW = 'https://playwright.dev/docs/'
DOCS = {
    'tutorial-git': ('do Git', [('Livro Pro Git (pt-br)', 'https://git-scm.com/book/pt-br/v2')], []),
    'tutorial-github': ('do GitHub', [('Documentação do GitHub (pt)', 'https://docs.github.com/pt')], []),
    'tutorial-swagger': ('do Swagger', [('Swagger Editor', 'https://swagger.io/docs/open-source-tools/swagger-editor/')], []),
    'tutorial-bruno': ('do Bruno e da API GoRest', [('Bruno: documentação', 'https://docs.usebruno.com/'), ('Bruno: Quick Start', 'https://docs.usebruno.com/introduction/quick-start'), ('GoRest: contrato da API v3', 'https://gorest.co.in/public/v3/openapi.json')], []),
    'tutorial-gemini': ('da Gemini API', [('Gemini API (pt-br)', 'https://ai.google.dev/gemini-api/docs?hl=pt-br')], []),
    'tutorial-agentes': ('do Google Antigravity', [('Como os agentes funcionam', 'https://antigravity.google/docs/learn/how-agents-work/')], []),
    'tutorial-antigravity': ('do Google Antigravity', [('Visão geral', 'https://antigravity.google/docs/overview/')], []),
    'tutorial-playwright': ('do Playwright', [('Instalação', PW + 'intro')], [
        ('Escrever testes', PW + 'writing-tests'), ('Rodar os testes', PW + 'running-tests'), ('Localizadores', PW + 'locators'), ('Codegen', PW + 'codegen-intro'),
        ('Depurar testes', PW + 'debug'), ('Trace Viewer', PW + 'trace-viewer-intro'), ('Extensão do VS Code', PW + 'getting-started-vscode')]),
}


def _row(name, url):
    n, u = html.escape(name), html.escape(url)
    return (f'<div class="doc-link"><span class="doc-name">{n}</span><div class="doc-row"><a class="doc-url" href="{u}" target="_blank" rel="noopener" title="{u}" aria-label="{n}: {u} (abre em nova aba)">{u}</a>'
            f'<button type="button" class="btn doc-copy" data-copy="{u}" aria-label="Copiar o link: {n}">Copiar</button></div></div>')


def docs_box(slug):
    who, main, more = DOCS[slug]
    extra = f'<details><summary>Ver as outras {len(more)} páginas usadas</summary>' + ''.join(_row(*x) for x in more) + '</details>' if more else ''
    return f'<section class="doc-box" aria-label="Documentação oficial"><p class="doc-t">Baseado na documentação oficial {who}</p>' + ''.join(_row(*x) for x in main) + extra + '</section>'


if __name__ == '__main__':
    f = ROOT / 'tutorial-bruno/index.html'
    s = re.sub(r'<section class="doc-box".*?</section>\n', '', f.read_text(encoding='utf-8'), flags=re.S)
    assert s.count('<ol class="chapters">') == 1
    f.write_text(s.replace('<ol class="chapters">', docs_box('tutorial-bruno') + '\n<ol class="chapters">'), encoding='utf-8', newline='\n')
    print('tutorial-bruno: caixa da documentação gravada')
