"""Gera laboratorio/agentes-guia-qe.zip: o pacote de agentes para download no Laboratório de QA.

Uso:  python3 tools/gen_pacote_agentes.py

Junta:
  - o pacote de agentes (fonte em ../agentes-guia-qe, fora do repositório), sem a pasta _local
    (só o README e o config.exemplo.md) e sem os relatórios de rodadas;
  - molde/: o motor deste site SEM nenhuma aula (para o agente nº 0 criar um site do zero).
Antes de gravar, confere todo arquivo de texto com a mesma guarda de privacidade do build.py
(e-mail real, link interno, segredo, telefone, CPF, material oficial e a lista privada de nomes).
"""
import io, json, os, re, subprocess, sys, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FONTE = Path(os.environ.get('QE_PACOTE_AGENTES') or ROOT.parent / 'agentes-guia-qe')
SAIDA = ROOT / 'laboratorio' / 'agentes-guia-qe.zip'
RAIZ = 'agentes-guia-qe/'

if not (FONTE / 'agente.md').exists():
    sys.exit(f'ERRO: não achei o pacote em {FONTE}')

# ---- guarda de privacidade: os mesmos padrões do build.py
_src = (ROOT / 'tools' / 'build.py').read_text(encoding='utf-8')
_bloco = _src[_src.index('_EMAIL_OK ='):_src.index('_TXT =')]
ns = {'re': re}; exec(_bloco, ns)
EMAIL_OK, LINKS_OK, GUARD = ns['_EMAIL_OK'], ns['_LINKS_OK'], ns['_GUARD']
_nomes_src = os.environ.get('QE_NOMES_PROIBIDOS') or str(ROOT.parent / '_local' / 'nomes_proibidos.txt')
NOMES = [l.strip() for l in Path(_nomes_src).read_text(encoding='utf-8').splitlines() if l.strip() and not l.startswith('#')] if Path(_nomes_src).exists() else []
NOMES_RX = re.compile(r'(?<![\wÀ-ÿ])(' + '|'.join(map(re.escape, NOMES)) + r')(?![\wÀ-ÿ])') if NOMES else None
TXT = {'.json', '.mjs', '.js', '.html', '.css', '.md', '.svg', '.webmanifest', '.txt', '.py', '.bat', '.yml', '.yaml', '.feature', '.bru', '.sh'}
erros = []
def guarda(nome, dados):
    if Path(nome).suffix.lower() not in TXT or '/vendor/' in nome: return
    t = dados.decode('utf-8', errors='ignore')
    for k, rx in GUARD.items():
        for m in rx.finditer(t):
            v = m.group(0)
            if k == 'e-mail real' and EMAIL_OK.search(v): continue
            if k == 'link interno' and any(x in v for x in LINKS_OK): continue
            erros.append(f'{k} em {nome}: {v[:40]}')
    if NOMES_RX:
        for m in NOMES_RX.finditer(t): erros.append(f'nome da lista privada em {nome} (termo nº {NOMES.index(m.group(1)) + 1})')
    for x in ('C:\\Users\\', 'C:/Users/', '/Users/'):
        if x in t: erros.append(f'caminho pessoal em {nome}')

arquivos = {}
# ---- 0. exemplos de aula do pacote sempre iguais aos do site
(FONTE / 'referencias' / 'exemplos').mkdir(parents=True, exist_ok=True)
for _n in ('04', '05'):
    (FONTE / 'referencias' / 'exemplos' / f'aula-{_n}.json').write_bytes((ROOT / 'data' / f'aula-{_n}.json').read_bytes())
# ---- 1. o pacote
for p in sorted(FONTE.rglob('*')):
    if not p.is_file(): continue
    rel = p.relative_to(FONTE).as_posix()
    if rel.startswith('_local/') and rel not in ('_local/README.md', '_local/config.exemplo.md'): continue
    if '__pycache__' in rel or rel == '.git' or rel.startswith('.git/'): continue  # nunca o histórico do Git
    if rel.startswith('rodadas/') and rel != 'rodadas/README.md': continue
    if rel.startswith('00_PROJETOS/') and rel != '00_PROJETOS/README.md': continue
    arquivos[RAIZ + rel] = p.read_bytes()

# ---- 2. o molde (motor do site sem aulas)
def j(b): return json.loads(b.decode('utf-8'))
def dj(o, indent=1): return (json.dumps(o, ensure_ascii=False, indent=indent) + '\n').encode('utf-8')
FORA = re.compile(r'^(tools/gen_pacote_agentes\.py$|data/aula-\d+(-projeto)?\.json|resumos/|laboratorio/|tools/out/|tools/gen_concept_map\.py$|CHANGELOG\.md$|RELATORIO\.md$|docs/relatorio-0\.5\.0\.md$)')
lista = subprocess.check_output(['git', 'ls-files', '-co', '--exclude-standard'], cwd=ROOT, text=True).splitlines()
for rel in sorted(set(lista)):
    p = ROOT / rel
    if not p.is_file() or FORA.match(rel): continue
    b = p.read_bytes()
    if rel == 'data/content-index.json':
        o = j(b); o['lessons'] = []; o['upcoming'] = []; o['contributions'] = []; o['links'] = []; b = dj(o, 2)
    elif rel == 'data/review.json':
        o = j(b)
        for k in ('questions', 'cards'): o[k] = [x for x in o.get(k, []) if not str(x.get('lesson', '')).startswith('qe-aula')]
        b = dj(o)
    elif rel == 'data/minigames.json':
        o = j(b); o['forca'] = [x for x in o.get('forca', []) if not str(x.get('lesson', '')).startswith('qe-aula')]; o['ranking_endpoint'] = ''; b = dj(o)
    elif rel == 'data/gaps.json':
        b = dj({'schema_version': 1, 'gaps': [], 'antes': []})  # as estrelas pertencem às aulas deste site
    elif rel == 'data/concept-map.json':
        b = dj({'schema_version': 1, 'agente_versao': None, 'topicos': [], 'itens': []})
    elif rel == 'data/release.json':
        o = j(b); o['app_version'] = '0.1.0'; o['created_at'] = '2026-01-01'; b = dj(o)
    elif rel == 'src/app.mjs':
        t = b.decode('utf-8')
        t = re.sub(r"const ACERVO_PLANILHA = '[^']*';", "const ACERVO_PLANILHA = '';", t)
        t = re.sub(r"const ACERVO_CSV = '[^']*';", "const ACERVO_CSV = '';", t)
        b = t.encode('utf-8')
    arquivos[RAIZ + 'molde/' + rel] = b
arquivos[RAIZ + 'molde/resumos/index.json'] = dj({'itens': [], 'zip': None})
arquivos[RAIZ + 'molde/CHANGELOG.md'] = '# Changelog\n\n## [0.1.0] - 2026-01-01\n\n### Added\n- Site criado a partir do molde do pacote de agentes.\n'.encode('utf-8')
arquivos[RAIZ + 'molde/RELATORIO.md'] = ('# README-relatório: o que cada aula ensinou e onde isso está no site\n\n'
    'Atualizado pelo agente Documentador (nº 3) a cada rodada do `/criar-guia`.\n\n'
    '**Legenda de status:** **Aplicado** = já está no site · **Planejado** = ainda não feito.\n\n'
    '## Histórico de versões deste relatório\n\n| Versão | Data | O que entrou |\n|---|---|---|\n').encode('utf-8')

for nome, dados in arquivos.items(): guarda(nome, dados)
if erros:
    print('\n'.join('ERRO: ' + e for e in erros[:40])); sys.exit(1)

SAIDA.parent.mkdir(parents=True, exist_ok=True)
buf = io.BytesIO()
with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for nome in sorted(arquivos):
        zi = zipfile.ZipInfo(nome, date_time=(2026, 1, 1, 0, 0, 0)); zi.compress_type = zipfile.ZIP_DEFLATED
        z.writestr(zi, arquivos[nome])
SAIDA.write_bytes(buf.getvalue())
pac = sum(1 for n in arquivos if '/molde/' not in n)
import re as _re
_m = _re.search(r'\*\*Versão:\*\* v([\d.]+)', arquivos[RAIZ + 'agente.md'].decode('utf-8')) if (RAIZ + 'agente.md') in arquivos else None
info = {'versao': _m.group(1) if _m else None, 'arquivo': SAIDA.relative_to(ROOT).as_posix(), 'kb': round(len(buf.getvalue()) / 1024), 'arquivos_pacote': pac,
        'arquivos_molde': len(arquivos) - pac, 'skills': sum(1 for n in arquivos if n.endswith('SKILL.md') and '/molde/' not in n)}
(ROOT / 'laboratorio' / 'agentes.json').write_text(json.dumps(info, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
print(f"ok · {info['arquivo']} · {info['kb']} KB · pacote {pac} arquivos ({info['skills']} skills) · molde {info['arquivos_molde']} arquivos")
