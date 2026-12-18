"""Build do Guia Academia QE (sem dependências). Rode antes de publicar:

    python3 tools/build.py            # gera os arquivos e valida
    python3 tools/build.py --check    # só valida; falha se algo gerado estiver desatualizado

Gera, a partir das fontes:
  data/catalog.json      índice de busca e progresso do Guia QA (a partir de data/guia/*.json)
  data/changelog.json    resumo do CHANGELOG.md exibido no app
  data/build-info.json   versão do app, do conteúdo, build, horários e commit (fonte do "Sobre o aplicativo")
  sw.js                  lista de arquivos do cache offline e identificador do cache

Fonte única de verdade das versões: data/release.json (app_version, channel, created_at).
"""
import hashlib, json, re, subprocess, sys
from datetime import datetime, timezone
from zoneinfo import ZoneInfo
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SHIP_DIRS = ['assets', 'data', 'src', 'tutorial-bruno']
SHIP_FILES = ['index.html', 'classico.html', 'legacy.html', 'manifest.webmanifest']
GENERATED = {'data/build-info.json', 'sw.js'}
TOOL_IDS = ['quiz', 'lab', 'cards', 'glossary', 'extraquiz', 'study']
errors = []

def rd(p): return (ROOT / p).read_text(encoding='utf-8')
def js(p): return json.loads(rd(p))
def wr(p, text):
    path = ROOT / p
    old = path.read_text(encoding='utf-8') if path.exists() else None
    if old != text:
        if CHECK: errors.append(f'{p} está desatualizado: rode python3 tools/build.py')
        else: path.write_text(text, encoding='utf-8')
def git(*a):
    try: return subprocess.run(['git', *a], cwd=ROOT, capture_output=True, text=True, check=True).stdout.strip()
    except Exception: return ''

CHECK = '--check' in sys.argv
release = js('data/release.json')
for k in ('app_version', 'channel', 'created_at'):
    if k not in release: errors.append(f'data/release.json sem "{k}"')
if not re.fullmatch(r'\d+\.\d+\.\d+', release.get('app_version', '')): errors.append('app_version deve seguir MAJOR.MINOR.PATCH')

# 1. Catálogo do Guia QA a partir da fonte única (data/guia)
idx = js('data/guia/index.json')
strip = lambda h: re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', h)).replace('&lt;', '<').replace('&gt;', '>').replace('&amp;', '&').strip()
old_catalog = {c['id']: c for c in js('data/catalog.json')} if (ROOT / 'data/catalog.json').exists() else {}
catalog, content_files = [], []
for g in idx['groups']:
    for mid in g['modules']:
        f = f'data/guia/{mid}.json'
        if not (ROOT / f).exists(): errors.append(f'módulo {mid} listado em index.json sem {f}'); continue
        d = js(f); content_files.append(f)
        for p in d.get('prereq', []) + idx['modules'].get(mid, {}).get('prereq', []):
            if not (ROOT / f'data/guia/{p}.json').exists(): errors.append(f'{mid}: pré-requisito inexistente {p}')
        catalog.append({'id': mid, 'title': f"{d['number']} · {d['title']}", 'text': strip(d['html'] + ' ' + ' '.join(d.get('summary', [])))})
for t in idx['tools']:
    old = old_catalog.get(t['id'])
    catalog.append({'id': t['id'], 'title': f"{t['number']} · {t['title']}", 'text': old['text'] if old else t['title']})
catalog.sort(key=lambda c: c['title'])
wr('data/catalog.json', json.dumps(catalog, ensure_ascii=False) + '\n')

# 2. Changelog (Keep a Changelog) para exibir no app
releases, cur, sec = [], None, None
for line in rd('CHANGELOG.md').splitlines():
    m = re.match(r'^## \[?([^\]\s]+)\]?(?: - (\d{4}-\d{2}-\d{2}))?', line)
    if m: cur = {'version': m.group(1), 'date': m.group(2), 'sections': {}}; releases.append(cur); continue
    m = re.match(r'^### (.+)', line)
    if m and cur is not None: sec = m.group(1).strip(); cur['sections'][sec] = []; continue
    if line.startswith('- ') and cur is not None and sec: cur['sections'][sec].append(line[2:].strip())
if not releases or releases[0]['version'] != release['app_version']: errors.append('CHANGELOG.md: a primeira versão listada deve ser a app_version de data/release.json')
wr('data/changelog.json', json.dumps({'releases': releases}, ensure_ascii=False, indent=1) + '\n')

# 3. Validação dos dados
for p in sorted((ROOT / 'data').rglob('*.json')):
    try: json.loads(p.read_text(encoding='utf-8'))
    except Exception as e: errors.append(f'JSON inválido {p.relative_to(ROOT)}: {e}')
ci = js('data/content-index.json')
for l in ci['lessons']:
    if not (ROOT / l['path']).exists(): errors.append(f'aula sem arquivo: {l["path"]}')
    else: content_files.append(l['path'])
content_files += ['data/review.json', 'data/glossary.json', 'data/content-index.json']

# pré-carga das aulas no index.html (bloco gerado entre os marcadores): o navegador baixa as aulas junto com o HTML
_aulas = [l['path'] for l in ci['lessons'] if re.fullmatch(r'data/aula-[0-9]+\.json', l['path']) and (ROOT / l['path']).exists()]
_bloco = '<!-- aulas:inicio (gerado por tools/build.py) -->\n' + ''.join(f'<link rel="preload" href="{a}" as="fetch" crossorigin>\n' for a in _aulas) + '<!-- aulas:fim -->'
_idx = rd('index.html')
if '<!-- aulas:inicio' in _idx: wr('index.html', re.sub(r'<!-- aulas:inicio.*?<!-- aulas:fim -->', lambda m: _bloco, _idx, flags=re.S))
else: errors.append('index.html sem os marcadores <!-- aulas:inicio --> / <!-- aulas:fim -->')

# 4. Lista de arquivos do cache e identificadores
# as_posix(): no Windows, str() gera 'assets\\app.css'; o filtro GENERATED falha, build-info.json entra duas vezes
# e o Cache.addAll do service worker recusa a lista inteira (duplicate requests).
files = sorted({p.relative_to(ROOT).as_posix() for d in SHIP_DIRS for p in (ROOT / d).rglob('*') if p.is_file()} | set(SHIP_FILES))
files = [f for f in files if f not in GENERATED and not f.endswith('.txt')]
for f in files:
    if not (ROOT / f).exists(): errors.append(f'arquivo listado não existe: {f}')
for ref in re.findall(r'(?:src|href)="([^"#:]+)"', rd('index.html')):
    if not (ROOT / ref).exists(): errors.append(f'index.html referencia arquivo inexistente: {ref}')
for f in sorted((ROOT / 'src').glob('*.mjs')):
    for ref in re.findall(r"from '\./([^']+)'|import\('\./([^']+)'\)", f.read_text(encoding='utf-8')):
        r = ref[0] or ref[1]
        if not (ROOT / 'src' / r).exists(): errors.append(f'{f.name} importa arquivo inexistente: {r}')

# modulepreload do index.html deve listar exatamente os módulos importados de forma estática a partir de src/app.mjs
def _static_graph(start='src/app.mjs'):
    seen = []
    def walk(f):
        if f in seen or not (ROOT / f).exists(): return
        seen.append(f)
        for m in re.finditer(r"^import\s+[^'\"]*?from\s+['\"](\.[^'\"]+)['\"]", (ROOT / f).read_text(encoding='utf-8'), re.M):
            walk((Path(f).parent / m.group(1)).as_posix().replace('/./', '/').replace('src/../', ''))
    walk(start); return set(seen)
_pre = set(re.findall(r'rel="modulepreload" href="([^"]+)"', rd('index.html')))
if _pre and _pre != _static_graph():
    errors.append('index.html: lista de modulepreload desatualizada; faltam ' + str(sorted(_static_graph() - _pre)) + ', sobram ' + str(sorted(_pre - _static_graph())))

h_all, h_content = hashlib.sha256(), hashlib.sha256()
for f in files:
    b = (ROOT / f).read_bytes(); h_all.update(f.encode() + b'\0' + b)
for f in sorted(set(content_files)):
    h_content.update(f.encode() + b'\0' + (ROOT / f).read_bytes())
build_id, content_rev = h_all.hexdigest()[:12], h_content.hexdigest()[:8]

dirty = bool(git('status', '--porcelain', '--', *content_files))
last = git('log', '-1', '--format=%cI', '--', *content_files)
content_updated = datetime.now(timezone.utc) if dirty or not last else datetime.fromisoformat(last).astimezone(timezone.utc)
commit = git('rev-parse', '--short', 'HEAD')
if commit and git('status', '--porcelain'): commit += '-modificado'
prev = js('data/build-info.json') if (ROOT / 'data/build-info.json').exists() else {}
same = prev.get('build_id') == build_id and prev.get('app_version') == release['app_version']
built_at = prev['built_at'] if same and CHECK else datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
info = {'app_version': release['app_version'], 'channel': release['channel'], 'created_at': release['created_at'],
        'content_version': f"{content_updated.astimezone(ZoneInfo('America/Recife')):%Y.%m.%d}-{content_rev}", 'content_updated_at': content_updated.strftime('%Y-%m-%dT%H:%M:%SZ'),
        'build_id': build_id, 'built_at': built_at, 'commit': commit or None, 'cache_id': f'guia-qa-shell-{build_id}'}
if CHECK:
    if not same: errors.append('build-info.json desatualizado: rode python3 tools/build.py')
else:
    wr('data/build-info.json', json.dumps(info, ensure_ascii=False, indent=1) + '\n')

sw = rd('tools/sw.template.js').replace('__BUILD__', build_id).replace('__FILES__', json.dumps(['./' + f for f in files + ['data/build-info.json']], ensure_ascii=False))
wr('sw.js', sw)

if errors:
    print('\n'.join('ERRO: ' + e for e in errors)); sys.exit(1)
print(f"ok · app {info['app_version']} · conteúdo {info['content_version']} · build {build_id} · {len(files) + 1} arquivos no cache")
