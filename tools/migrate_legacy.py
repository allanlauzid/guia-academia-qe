"""Migração única: extrai os módulos do legacy.html (Guia QA v0.5) para data/guia/*.json
e o glossário do legacy-2.js para data/glossary.json.

Uso: python3 tools/migrate_legacy.py   (na raiz do repositório)
Executado uma vez na 0.5.0; depois disso data/guia/ é a fonte de verdade.
"""
import json, re, subprocess, sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'classico.html' if (ROOT / 'classico.html').exists() else ROOT / 'legacy.html'
html = SRC.read_text(encoding='utf-8')

# Módulos de conteúdo migrados para o app. As ferramentas interativas continuam no Guia clássico.
CONTENT = ['start', 'fund', 'lifecycle', 'static', 'techniques', 'artifacts', 'management', 'bugs',
           'agile', 'api', 'automation', 'nonfunctional', 'case', 'quick', 'sources']

def section(sid):
    m = re.search(r'<section id="%s">(.*?)</section>\s*(?=<section id=|</article>)' % sid, html, re.S)
    if not m: sys.exit('seção não encontrada: ' + sid)
    body = m.group(1)
    title = re.search(r'<h2>(.*?)</h2>', body, re.S).group(1)
    body = body.replace(re.search(r'<h2>.*?</h2>', body, re.S).group(0), '', 1)
    body = re.sub(r'<label class="done">.*?</label>', '', body, flags=re.S)
    # termos do glossário apontam para a rota do app
    body = re.sub(r'<a aria-haspopup="dialog" class="gloss-term" data-term="(\d+)" href="#glossary">',
                  r'<a class="gloss-term" data-term="\1" href="#glossario/\1">', body)
    # links internos entre módulos
    body = re.sub(r'href="#(%s)"' % '|'.join(CONTENT), r'href="#guia/\1"', body)
    # estilos embutidos viram classes
    body = re.sub(r'<textarea id="caseNotes"[^>]*>', '<textarea id="caseNotes" class="field notes" placeholder="Sua proposta (salva só neste navegador)">', body)
    return re.sub(r'<[^>]+>', '', title).strip(), body.strip()

out = ROOT / 'data' / 'guia'; out.mkdir(parents=True, exist_ok=True)
for sid in CONTENT:
    title, body = section(sid)
    num, _, name = title.partition(' · ')
    doc = {'schema_version': 1, 'id': sid, 'number': num, 'title': name or title, 'html': body}
    if sid == 'artifacts':
        continue  # o módulo 05 é reescrito à mão (ver data/guia/artifacts.json)
    (out / f'{sid}.json').write_text(json.dumps(doc, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')

# Diálogo explicativo de "silos" (módulo 01) vira um aparte do módulo
m = re.search(r'<dialog aria-labelledby="silos-title" class="silos-dialog" id="silos-dialog">(.*?)</dialog>', html, re.S)
if m:
    f = out / 'fund.json'; d = json.loads(f.read_text(encoding='utf-8'))
    d['asides'] = {'silos': re.sub(r'<header>.*?</header>', '<h2>Silos organizacionais em QA</h2>', m.group(1), flags=re.S)}
    d['html'] = d['html'].replace('href="#silos-dialog"', 'href="#guia/fund" data-aside="silos"')
    f.write_text(json.dumps(d, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')

# Glossário: array G = [[termo, tradução, definição, exemplo], ...] no legacy-2.js
js = (ROOT / 'src' / 'legacy-2.js').read_text(encoding='utf-8')
G = json.loads(subprocess.run(['node', '-e', "const s=require('fs').readFileSync(process.argv[1],'utf8');const i=s.indexOf('G=[');let d=0,j=i+2;for(;j<s.length;j++){if(s[j]=='[')d++;else if(s[j]==']'){d--;if(!d)break}}process.stdout.write(JSON.stringify(eval(s.slice(i+2,j+1))))", str(ROOT / 'src' / 'legacy-2.js')], capture_output=True, text=True, check=True).stdout)
terms = [{'id': i, 'term': g[0], 'pt': g[1], 'definition': g[2], 'example': g[3]} for i, g in enumerate(G)]
(ROOT / 'data' / 'glossary.json').write_text(json.dumps({'schema_version': 1, 'source': 'Guia QA v0.5', 'terms': terms}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
print(f'{len(CONTENT)} módulos, {len(terms)} termos')
