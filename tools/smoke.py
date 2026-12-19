"""Testes de fumaça e regressão do Guia Academia QE (Playwright + Chrome).

Uso:  python3 tools/smoke.py [--axe caminho/axe.min.js] [--out pasta]
Sobe um servidor local, percorre as telas em desktop e celular, claro e escuro, e verifica:
erros no console, títulos, ambiente/cores, Sobre o aplicativo, Guia QA no app, glossário, busca,
redirecionamento do legacy.html, Guia clássico, modo offline, acessibilidade (axe, se informado) e PDFs.
Sai com código 1 se algum teste falhar. Requer: pip install playwright; poppler-utils (pdftotext) para os PDFs.
"""
import asyncio, json, subprocess, sys, threading, http.server, functools, shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
args = sys.argv[1:]
AXE = Path(args[args.index('--axe') + 1]) if '--axe' in args else None
if AXE is None and (Path(__file__).parent / 'out' / 'axe.min.js').exists(): AXE = Path(__file__).parent / 'out' / 'axe.min.js'  # axe-core 4.14.1 (npm pack axe-core)
OUT = Path(args[args.index('--out') + 1]) if '--out' in args else ROOT / 'tools' / 'out'
OUT.mkdir(parents=True, exist_ok=True)
PORT = 8790
results = []


def _nome_local(texto):
    """True se algum termo da lista privada (fora do repositório) aparece no texto."""
    import pathlib, re
    f = pathlib.Path(__file__).resolve().parent.parent.parent / '_local' / 'nomes_proibidos.txt'
    if not f.exists(): return False
    nomes = [l.strip() for l in f.read_text(encoding='utf-8').splitlines() if l.strip() and not l.startswith('#')]
    return any(re.search(r'(?<![\wÀ-ÿ])' + re.escape(n) + r'(?![\wÀ-ÿ])', texto) for n in nomes)

def ok(name, cond, info=''):
    results.append((name, bool(cond), info)); print(('PASSOU ' if cond else 'FALHOU ') + name + (f' — {info}' if info else ''))

def serve():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    h = functools.partial(Quiet, directory=str(ROOT))
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv

async def main():
    from playwright.async_api import async_playwright
    B = f'http://127.0.0.1:{PORT}/'
    chrome = shutil.which('google-chrome') or shutil.which('chromium')
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path=chrome, args=['--no-sandbox']) if chrome else await p.chromium.launch()
        info = json.loads((ROOT / 'data/build-info.json').read_text())
        for theme in ['light', 'dark']:
            for vp, tag in [({'width': 1280, 'height': 860}, 'desktop'), ({'width': 820, 'height': 1180}, 'tablet'), ({'width': 390, 'height': 844}, 'celular'), ({'width': 844, 'height': 390}, 'celular-paisagem')]:
                if theme == 'dark' and tag.startswith(('tablet', 'celular-')): continue
                ctx = await br.new_context(viewport=vp, color_scheme=theme)
                pg = await ctx.new_page(); errs = []
                pg.on('pageerror', lambda e: errs.append(str(e)))
                pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'favicon' not in m.text else None)
                routes = {'home': 'neutro', 'academy': 'academia', 'academy/qe-aula-01': 'academia', 'acervo': 'alunos', 'guia': 'guia', 'guia-trilhas': 'guia',
                          'guia-ferramentas': 'guia', 'guia/artifacts': 'guia', 'guia/fund': 'guia', 'glossario': 'guia', 'review': 'neutro', 'minigames': 'neutro', 'study': 'neutro',
                          'apostila': 'neutro', 'changelog': 'neutro', 'help': 'neutro', 'conceitos': 'neutro'}
                for r, area in routes.items():
                    await pg.goto(B + 'index.html#' + r); await pg.wait_for_timeout(700)
                    h1 = await pg.locator('main h1').first.text_content() if await pg.locator('main h1').count() else ''
                    a = await pg.evaluate('document.documentElement.dataset.area')
                    hs = await pg.evaluate('document.documentElement.scrollWidth > innerWidth + 1')
                    good = bool(h1) and a == area and not hs
                    if not good or (theme == 'light' and tag == 'desktop'): ok(f'[{tag}/{theme}] #{r}: título, ambiente "{area}", sem rolagem horizontal', good, f'h1="{h1}" área={a} rolagem={hs}')
                    if AXE and theme == 'light' or AXE and r in ('guia/artifacts', 'academy/qe-aula-01'):
                        await pg.add_script_tag(path=str(AXE))
                        v = await pg.evaluate("axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}}).then(r=>r.violations.map(v=>v.id+':'+v.nodes.length))")
                        if v or r in ('guia/artifacts', 'home'): ok(f'[{tag}/{theme}] axe #{r}', not v, ', '.join(v))
                    if r == 'guia/artifacts' and theme == 'light': await pg.screenshot(path=str(OUT / f'{tag}-guia-artifacts.png'))
                    if r == 'academy/qe-aula-01' and theme == 'dark': await pg.screenshot(path=str(OUT / f'{tag}-aula01-escuro.png'))
                # Painel de conceitos: tela travada (sem rolagem da página), início -> quadro, colunas por aula, cartão abre/fecha só pelos botões
                await pg.goto(B + 'index.html#conceitos'); await pg.wait_for_timeout(900)
                sem_rolagem = await pg.evaluate('document.documentElement.scrollWidth <= innerWidth + 1 && document.documentElement.scrollHeight <= innerHeight + 1')
                topo_oculto = await pg.evaluate("getComputedStyle(document.querySelector('.topbar')).display === 'none'")
                ok(f'[{tag}/{theme}] #conceitos início: tela sem rolagem e barra do site oculta', sem_rolagem and topo_oculto, f'sem_rolagem={sem_rolagem} topo_oculto={topo_oculto}')
                await pg.get_by_role('button', name='Ver todos os conceitos').first.click(); await pg.wait_for_timeout(600)
                cols = await pg.locator('.cm-boardview .cm-col').count()
                sem_rolagem = await pg.evaluate('document.documentElement.scrollWidth <= innerWidth + 1 && document.documentElement.scrollHeight <= innerHeight + 1')
                ok(f'[{tag}/{theme}] #conceitos quadro: 9 colunas e tela sem rolagem', cols == 9 and sem_rolagem, f'colunas={cols} sem_rolagem={sem_rolagem}')
                if tag == 'desktop' and theme == 'light':
                    await pg.locator('.cm-boardview .cm-chip').first.click(); await pg.wait_for_timeout(500)
                    aberto = await pg.locator('.cm-fly').count()
                    await pg.mouse.click(3, 855); await pg.wait_for_timeout(300)
                    ainda = await pg.locator('.cm-fly').count()
                    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
                    fechado = await pg.locator('.cm-fly').count()
                    ok('[desktop/light] #conceitos: cartão abre, não fecha ao clicar fora, fecha com Esc', aberto == 1 and ainda == 1 and fechado == 0, f'aberto={aberto} após clique fora={ainda} após Esc={fechado}')
                    await pg.screenshot(path=str(OUT / 'desktop-conceitos.png'))
                if AXE and theme == 'light':
                    await pg.add_script_tag(path=str(AXE))
                    v = await pg.evaluate("axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}}).then(r=>r.violations.map(v=>v.id+':'+v.nodes.length))")
                    ok(f'[{tag}/{theme}] axe #conceitos (quadro)', not v, ', '.join(v))
                ok(f'[{tag}/{theme}] sem erros no console', not errs, '; '.join(errs[:3]))
                await ctx.close()

        ctx = await br.new_context(viewport={'width': 1280, 'height': 860}); pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(B + 'index.html#guia/artifacts'); await pg.wait_for_timeout(1200)
        body = await pg.locator('#guide-body').inner_text()
        ok('Módulo 05: título novo com Test Suite', 'Test Suite' in await pg.locator('main h1').inner_text())
        ok('Módulo 05: definição do CTFL v4.0.1 e tradução BSTQB', 'CTFL v4.0.1' in body and 'conjunto de testes' in body)
        ok('Módulo 05: exemplos de suíte (smoke, regression, API, automated)', all(x in body for x in ['Smoke Test Suite', 'Regression Test Suite', 'API Test Suite', 'Automated Test Suite']))
        ok('Módulo 05: ferramentas (Xray, Zephyr, TestRail, Azure, JUnit, TestNG, Postman)', all(x in body for x in ['Xray', 'Zephyr', 'TestRail', 'Azure Test Plans', 'JUnit', 'TestNG', 'Postman']))
        ok('Módulo 05: sem atribuição a instrutor', not _nome_local(body) and 'instrutor' not in body.lower())
        ok('Módulo 05: tradução de Test Suite consistente', 'Test Suite (conjunto de testes)' not in body)
        ok('Módulo 05: índice da página', await pg.locator('.ctx-toc a').count() >= 5)
        await pg.locator('a.gloss-term').first.click(); await pg.wait_for_timeout(300)
        ok('Glossário: termo abre explicação', await pg.locator('dialog.term-dialog[open]').count() == 1); await pg.keyboard.press('Escape')
        await pg.locator('#about').click(); await pg.wait_for_timeout(300)
        about = await pg.locator('dialog.about').inner_text()
        ok('Sobre: versão carregada = build-info', 'v' + info['app_version'] in about and info['content_version'] in about, about[:120].replace('\n', ' | '))
        ok('Sobre: concepção 7 de dezembro de 2026', '7 de dezembro de 2026' in about)
        await pg.keyboard.press('Escape')
        await pg.keyboard.press('Control+k'); await pg.keyboard.type('suíte de testes'); await pg.wait_for_timeout(400)
        res = await pg.locator('.pal-list').inner_text()
        ok('Busca global encontra Test Suite no Guia e na Academia', 'GUIA QA' in res.upper() and 'ACADEMIA' in res.upper(), res[:160].replace('\n', ' | '))
        await pg.keyboard.press('Escape')
        await pg.goto(B + 'legacy.html#artifacts'); await pg.wait_for_timeout(800)
        ok('legacy.html#artifacts redireciona para o módulo no app', pg.url.endswith('#guia/artifacts'), pg.url)
        await pg.goto(B + 'legacy.html#quiz'); await pg.wait_for_timeout(800)
        ok('legacy.html#quiz redireciona para o Guia clássico', 'classico.html#quiz' in pg.url, pg.url)
        await pg.goto(B + 'classico.html'); await pg.wait_for_timeout(800)
        secs = await pg.evaluate("[...document.querySelectorAll('article section')].map(s=>s.id)")
        ok('Guia clássico: só ferramentas, sem erros de script', secs == ['quiz', 'lab', 'cards', 'glossary', 'extraquiz', 'study'] and not errs, f'{secs} {errs[:2]}')
        # Offline: depois da primeira visita, abrir módulo, glossário e aula sem rede
        await pg.goto(B + 'index.html#home'); await pg.wait_for_timeout(2500); await pg.reload(); await pg.wait_for_timeout(1200)
        cache = await pg.evaluate("caches.keys()")
        ok('Service Worker: cache com o build atual', any(info['build_id'] in k for k in cache), str(cache))
        await ctx.set_offline(True)
        for r, t in [('guia/artifacts', 'Test Suite'), ('glossario', 'Glossário'), ('academy/qe-aula-01', 'Fundamentos'), ('guia/case', 'Case')]:
            await pg.goto(B + 'index.html#' + r); await pg.wait_for_timeout(1200)
            h1 = await pg.locator('main h1').first.text_content()
            ok(f'Offline: #{r} abre', t in (h1 or ''), h1)
        await ctx.set_offline(False)

        # PDFs: mesmo construtor da tela, gerado pelo Chrome a partir do CSS de impressão
        pdfs = []
        for kind, id_, mode, name in [('guia', 'artifacts', 'completo', 'guia-05-completo'), ('guia', 'artifacts', 'resumo', 'guia-05-resumo'), ('guia', 'artifacts', 'caderno', 'guia-05-caderno'),
                                      ('aula', 'qe-aula-01', 'completo', 'aula-01-completo'), ('guia', 'start', 'completo', 'guia-00-curto'), ('guia', 'lifecycle', 'completo', 'guia-02-extenso')]:
            await pg.goto(B + 'index.html#home'); await pg.wait_for_timeout(500)
            fname = await pg.evaluate(f"""async () => {{ window.__noPrint = true; const m = await import('./src/export.mjs'); const it = await m.resolveItem({{kind: '{kind}', id: '{id_}'}});
              await m.printDoc({{items: [it], o: {{mode: '{mode}', exercises: true, answers: {str(mode != 'caderno').lower()}, refs: true, notes: {str(mode == 'caderno').lower()}, paper: 'a4', economy: false}}, title: it.title}}); return m.fileName(it, '{mode}'); }}""")
            await pg.emulate_media(media='print'); path = OUT / f'{fname}.pdf'
            await pg.pdf(path=str(path), prefer_css_page_size=True, print_background=True); await pg.emulate_media(media='screen')
            pdfs.append((name, path))
        await pg.goto(B + 'index.html#home'); await pg.wait_for_timeout(500)
        await pg.evaluate("""async () => { window.__noPrint = true; const m = await import('./src/export.mjs'); const items = [await m.resolveItem({kind:'aula',id:'qe-aula-01'}), await m.resolveItem({kind:'guia',id:'artifacts'}), await m.resolveItem({kind:'guia',id:'bugs'})];
          await m.printDoc({items, o:{mode:'completo',exercises:true,answers:false,refs:true,notes:false,paper:'a4',economy:true}, title:'Apostila de teste', cover:true}); }""")
        await pg.emulate_media(media='print'); ap = OUT / 'apostila-teste.pdf'; await pg.pdf(path=str(ap), prefer_css_page_size=True, print_background=True)
        pdfs.append(('apostila', ap))
        for name, path in pdfs:
            txt = subprocess.run(['pdftotext', '-layout', str(path), '-'], capture_output=True, text=True).stdout
            pages = int(subprocess.run(['pdfinfo', str(path)], capture_output=True, text=True).stdout.split('Pages:')[1].split()[0])
            good = 'Guia Academia QE' in txt and f'Página 1 de {pages}' in txt and 'Imprimir / Salvar PDF' not in txt and 'Buscar conceitos' not in txt
            extra = {'guia-05-completo': 'Regression Test Suite' in txt and 'testng.xml' in txt and 'Gabarito' in txt, 'guia-05-resumo': 'Resumo para revisão' in txt and 'Regression Test Suite' not in txt,
                     'guia-05-caderno': 'Sua resposta' in txt or 'Gabarito' not in txt, 'aula-01-completo': 'Os sete princípios do teste' in txt and 'Exercícios' in txt,
                     'apostila': 'Sumário' in txt and 'Aula 01' in txt and 'Módulo 05' in txt and 'Módulo 07' in txt}.get(name, True)
            ok(f'PDF {name}: texto pesquisável, numeração, sem interface do app', good and extra, f'{pages} páginas · {path.name}')
            subprocess.run(['pdftoppm', '-png', '-r', '45', '-f', '1', '-l', '2', str(path), str(OUT / ('prev-' + name))])
        await br.close()

srv = serve()
try: asyncio.run(main())
finally: srv.shutdown()
falhas = [r for r in results if not r[1]]
(OUT / 'relatorio-testes.json').write_text(json.dumps([{'teste': n, 'passou': p, 'detalhe': i} for n, p, i in results], ensure_ascii=False, indent=1))
print(f'\n{len(results) - len(falhas)} de {len(results)} testes passaram.')
sys.exit(1 if falhas else 0)
