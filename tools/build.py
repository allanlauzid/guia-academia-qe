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
SHIP_DIRS = ['assets', 'data', 'src', 'tutorial-bruno', 'tutorial-playwright', 'tutorial-git', 'tutorial-github', 'tutorial-antigravity', 'tutorial-agentes', 'tutorial-gemini', 'tutorial-swagger', 'tutorial-tosca', 'resumos']
SHIP_FILES = ['index.html', 'classico.html', 'legacy.html', 'manifest.webmanifest']
GENERATED = {'data/build-info.json', 'sw.js'}
TOOL_IDS = ['quiz', 'lab', 'cards', 'glossary', 'extraquiz', 'study']
errors = []

def rd(p): return (ROOT / p).read_text(encoding='utf-8')
def js(p): return json.loads(rd(p))
def wr(p, text):
    path = ROOT / p
    # Compara em bytes e grava sempre com LF: no Windows, write_text() sem newline='\n' gera CRLF
    # e a leitura em modo texto escondia a diferença (causa do erro de CRLF em changelog.json e sw.js).
    data = text.replace('\r\n', '\n').encode('utf-8')
    old = path.read_bytes() if path.exists() else None
    if old != data:
        if CHECK: errors.append(f'{p} está desatualizado (ou com CRLF): rode python3 tools/build.py')
        else: path.write_bytes(data)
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
# aba "Preparar para a próxima aula": resumo de no máximo 5 linhas e passos completos
for _f in list(content_files):
    if not re.fullmatch(r'data/aula-[0-9]+\.json', _f): continue
    _pr = js(_f).get('prep')
    if _pr is None: continue
    if not (1 <= len(_pr.get('summary', [])) <= 5): errors.append(f'{_f}: prep.summary precisa ter de 1 a 5 linhas')
    if any(len(t) > 140 for t in _pr.get('summary', [])): errors.append(f'{_f}: cada linha de prep.summary deve ter até 140 caracteres')
    if not _pr.get('title') or not _pr.get('steps'): errors.append(f'{_f}: prep precisa de title e steps')
    _ids = [s.get('id') for s in _pr.get('steps', [])]
    if len(set(_ids)) != len(_ids) or not all(_ids): errors.append(f'{_f}: prep.steps com id vazio ou repetido')
    for s in _pr.get('steps', []):
        if not s.get('title') or not s.get('text'): errors.append(f'{_f}: passo {s.get("id")} sem title ou text')
# aba "Quiz": cada pergunta tem de 2 a 4 alternativas e exatamente uma certa; origem conhecida
for _f in list(content_files):
    if not re.fullmatch(r'data/aula-[0-9]+\.json', _f): continue
    _qz = js(_f).get('quiz')
    if _qz is None: continue
    _qi = _qz.get('items') or []
    if not _qi or not _qz.get('intro'): errors.append(f'{_f}: quiz precisa de intro e items')
    if len({i.get('id') for i in _qi}) != len(_qi): errors.append(f'{_f}: quiz com id repetido')
    for i in _qi:
        _o = i.get('opts') or []
        if not (2 <= len(_o) <= 4) or sum(1 for x in _o if x.get('ok')) != 1: errors.append(f'{_f}: quiz {i.get("id")} precisa de 2 a 4 alternativas e 1 certa')
        if i.get('src') not in ('tela', 'fala', 'gabarito') or not i.get('q') or not i.get('why'): errors.append(f'{_f}: quiz {i.get("id")} sem src/q/why válidos')
# aba "Resumo de Bolso": o PDF e a capa citados no JSON precisam existir
for _f in list(content_files):
    if not re.fullmatch(r'data/aula-[0-9]+\.json', _f): continue
    _bo = js(_f).get('bolso')
    if _bo is None: continue
    for _k in ('pdf', 'capa'):
        if not _bo.get(_k) or not (ROOT / _bo[_k]).exists(): errors.append(f'{_f}: bolso.{_k} ausente ou sem arquivo')
# aba "Prática" (Wizard): passos com id único, painéis copy/view, e passos extra só no fim
for _f in list(content_files):
    if not re.fullmatch(r'data/aula-[0-9]+\.json', _f): continue
    _pr = js(_f).get('pratica')
    if _pr is None: continue
    _ps = _pr.get('steps') or []
    if not _pr.get('title') or not _pr.get('intro') or not _ps: errors.append(f'{_f}: pratica precisa de title, intro e steps'); continue
    if len({x.get('id') for x in _ps}) != len(_ps): errors.append(f'{_f}: pratica com id de passo repetido')
    _ex = False
    for x in _ps:
        if not (x.get('t') and x.get('do') and x.get('res') and x.get('panels')): errors.append(f'{_f}: pratica {x.get("id")} incompleto')
        if any(q.get('k') not in ('copy', 'view') or not q.get('label') or not q.get('text') for q in x.get('panels', [])): errors.append(f'{_f}: pratica {x.get("id")} com painel inválido')
        if x.get('extra'): _ex = True
        elif _ex: errors.append(f'{_f}: pratica {x.get("id")} vem depois de um passo extra')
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

# Painel de conceitos (data/concept-map.json, gerado pelo agente nº 31): estrutura válida e arquivos do site existentes
if (ROOT / 'data/concept-map.json').exists():
    _cm = js('data/concept-map.json')
    for _i in _cm.get('itens', []):
        if _i.get('status') not in ('aplica', 'parcial', 'planejado') or not _i.get('agentes') or not _i.get('arquivos') or not _i.get('trechos'):
            errors.append(f'concept-map.json: item {_i.get("id")} incompleto (status, agentes, arquivos e trechos são obrigatórios)')
        for _a in _i.get('arquivos', []):
            if not _a.startswith('agentes-guia-qe/') and not _a.endswith('/') and not (ROOT / _a).exists(): errors.append(f'concept-map.json: {_i.get("id")} aponta para arquivo inexistente: {_a}')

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

# ---------- Guarda de privacidade (v0.10.0) ----------
# O repositório é público: nada de nomes de pessoas, e-mails reais, links internos, segredos, telefones, CPF
# ou material da Accenture em nenhum arquivo versionado. A lista de nomes é PRIVADA e fica fora do repositório
# (../_local/nomes_proibidos.txt ou a variável QE_NOMES_PROIBIDOS). Sem a lista, só a checagem de nomes é pulada.
import os, subprocess
_EMAIL_OK = re.compile(r'@(?:[\w.-]+\.)?(?:example\.(?:com|org|net)|exemplo\.com(?:\.br)?|[\w-]+\.test|[\w-]+\.example|[\w-]+\.invalid|localhost)$', re.I)
_LINKS_OK = ('1etiP2OOxIFtwA3XbQOXDklKZnmOAHEr6WSM02tUSeMg', '1OJHXBxLmQRxLyjoYRCCJIPzPOFxtCC-m')  # planilha e pasta públicas do Acervo
_GUARD = {
    'e-mail real': re.compile(r'[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}'),
    'link interno': re.compile(r'teams\.microsoft\.com/\S*|teams\.live\.com/\S*|[a-z0-9-]+\.sharepoint\.com\S*|kahoot\.it/\d\S*|docs\.google\.com/(?:spreadsheets|document|forms)\S*|forms\.gle/\S*|drive\.google\.com/\S*|chat\.whatsapp\.com\S*|wa\.me/\S*', re.I),
    'segredo': re.compile(r'ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|\bsk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{30,}|AKIA[0-9A-Z]{16}|xox[abp]-[A-Za-z0-9-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY|Bearer\s+(?!SEU_TOKEN|\{\{|<|\$|\.\.\.)[A-Za-z0-9._-]{24,}'),
    'telefone': re.compile(r'(?:\+55\s?)?\(?\b[1-9]{2}\)?\s?9\d{4}[-\s]?\d{4}\b'),
    'CPF': re.compile(r'\b\d{3}\.\d{3}\.\d{3}-\d{2}\b'),
    'material da Accenture': re.compile(r'©[^\n<]{0,40}Accenture|Copyright[^\n<]{0,40}Accenture|accenture\.com', re.I),
}
_TXT = {'.json', '.mjs', '.js', '.html', '.css', '.md', '.svg', '.webmanifest', '.txt', '.py', '.bat', '.yml', '.yaml', '.feature', '.bru', '.sh'}
def _guard_files():
    try: out = subprocess.check_output(['git', 'ls-files', '-co', '--exclude-standard'], cwd=ROOT, text=True)
    except Exception: out = '\n'.join(str(p.relative_to(ROOT)) for p in ROOT.rglob('*') if p.is_file() and '.git' not in p.parts)
    for rel in out.splitlines():
        p = ROOT / rel
        if p.is_file() and p.suffix.lower() in _TXT and 'vendor' not in p.parts: yield rel, p
    for bad in ('.env', '.env.local'):
        if (ROOT / bad).exists(): errors.append(f'privacidade: arquivo {bad} dentro do repositório')
_nomes_src = os.environ.get('QE_NOMES_PROIBIDOS') or str(ROOT.parent / '_local' / 'nomes_proibidos.txt')
_nomes = []
if Path(_nomes_src).exists():
    _nomes = [l.strip() for l in Path(_nomes_src).read_text(encoding='utf-8').splitlines() if l.strip() and not l.startswith('#')]
_nomes_rx = re.compile(r'(?<![\wÀ-ÿ])(' + '|'.join(map(re.escape, _nomes)) + r')(?![\wÀ-ÿ])') if _nomes else None
_priv = 0
for _rel, _p in _guard_files():
    _t = _p.read_text(encoding='utf-8', errors='ignore')
    for _k, _rx in _GUARD.items():
        for _m in _rx.finditer(_t):
            _v = _m.group(0)
            if _k == 'e-mail real' and _EMAIL_OK.search(_v): continue
            if _k == 'link interno' and any(x in _v for x in _LINKS_OK): continue
            errors.append(f'privacidade: {_k} em {_rel}: {_v[:40]}'); _priv += 1
    if _nomes_rx:
        for _m in _nomes_rx.finditer(_t):
            errors.append(f'privacidade: nome da lista privada em {_rel} (termo nº {_nomes.index(_m.group(1)) + 1})'); _priv += 1
if not _nomes: print('aviso: lista privada de nomes não encontrada; checagem de nomes pulada')

if errors:
    print('\n'.join('ERRO: ' + e for e in errors)); sys.exit(1)
print(f"ok · app {info['app_version']} · conteúdo {info['content_version']} · build {build_id} · {len(files) + 1} arquivos no cache")
