#!/usr/bin/env python3
"""Resumo de Bolso: um PDF por aula, inspirado no formato dos resumos de MC que a turma aprovou.
Uso: python3 tools/gen_resumo_bolso.py 01 [02 ...]   (sem argumentos: todas as aulas com caderno)
Lê data/aula-NN.json (caderno + quiz) e grava resumos/resumo-de-bolso-aula-NN.pdf, a capa (.jpg, para o celular)
e o campo `bolso` na aula. Regras: nada da Accenture (cores, slides, rodapé), ilustrações desenhadas aqui,
nenhum nome de pessoa (confere a lista privada antes de gravar), * vermelho no que não veio da aula."""
import json, re, sys, pathlib, subprocess, datetime
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import cm
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import (SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, KeepTogether, Preformatted, PageBreak)
from reportlab.graphics.shapes import Drawing, Polygon, Rect, String, Ellipse

ROOT = pathlib.Path(__file__).resolve().parent.parent
D, OUT = ROOT / 'data', ROOT / 'resumos'

# ---------- Identidade visual própria (roxo do site, não o da Accenture) ----------
ROXO = colors.HexColor('#6E45C2'); ROXO_ESC = colors.HexColor('#4C2D8F')
LILAS = colors.HexColor('#EDE7F8'); LILAS_B = colors.HexColor('#D6C9F0')
AMAR = colors.HexColor('#FFF6DB'); AMAR_B = colors.HexColor('#E6C766')
CINZA = colors.HexColor('#F4F4F6'); TXT = colors.HexColor('#222222'); MUDO = colors.HexColor('#6D6D6D')
VERM = '#D6283A'
PYR = ['#E9E2F7', '#D6C9F0', '#BBA7E6', '#9C82D8', '#7E5DCB', '#6E45C2', '#56339F']

ST = {
 'h1': ParagraphStyle('h1', fontName='Helvetica-Bold', fontSize=19, leading=23, textColor=ROXO, spaceAfter=2),
 'sub': ParagraphStyle('sub', fontName='Helvetica', fontSize=8.6, leading=11, textColor=MUDO, spaceAfter=10),
 'h2': ParagraphStyle('h2', fontName='Helvetica-Bold', fontSize=13, leading=16, textColor=ROXO, spaceBefore=10, spaceAfter=4, keepWithNext=1),
 'h3': ParagraphStyle('h3', fontName='Helvetica-Bold', fontSize=10, leading=13, textColor=TXT, spaceBefore=5, spaceAfter=2, keepWithNext=1),
 'p': ParagraphStyle('p', fontName='Helvetica', fontSize=9, leading=12.4, textColor=TXT, spaceAfter=4),
 'li': ParagraphStyle('li', fontName='Helvetica', fontSize=9, leading=12.2, textColor=TXT, leftIndent=10, bulletIndent=1, spaceAfter=1.5),
 'cell': ParagraphStyle('cell', fontName='Helvetica', fontSize=8.2, leading=10.4, textColor=TXT),
 'cellh': ParagraphStyle('cellh', fontName='Helvetica-Bold', fontSize=8.2, leading=10.4, textColor=ROXO_ESC),
 'box': ParagraphStyle('box', fontName='Helvetica', fontSize=8.6, leading=11.4, textColor=TXT),
 'cap': ParagraphStyle('cap', fontName='Helvetica', fontSize=7.6, leading=9.5, textColor=MUDO, alignment=1, spaceAfter=6),
 'code': ParagraphStyle('code', fontName='Courier', fontSize=7.6, leading=9.6, textColor=TXT),
 'q': ParagraphStyle('q', fontName='Helvetica-Bold', fontSize=9, leading=12, textColor=TXT, spaceBefore=5, spaceAfter=1),
 'opt': ParagraphStyle('opt', fontName='Helvetica', fontSize=8.8, leading=11.6, textColor=TXT, leftIndent=12),
}

SUBS = {'→': '>', '←': '<', '⇒': '>', '≈': '~', '≥': '>=', '≤': '<=', '✓': 'v', '✔': 'v', '✕': 'x', '✗': 'x', '⚠': '!', '•': '·', '\u00a0': ' ', '\u2009': ' ', '\u202f': ' '}
def clean(s):
    s = ''.join(SUBS.get(ch, ch) for ch in str(s))
    return ''.join(ch if ch.encode('cp1252', 'ignore') or ch in '\n' else '?' for ch in s)
def md(s):
    """Markdown curto do caderno -> marcação do ReportLab."""
    s = clean(s).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
    s = re.sub(r'`([^`]+)`', r'<font name="Courier">\1</font>', s)
    s = re.sub(r'\*\*([^*]+)\*\*', r'<b>\1</b>', s)
    s = re.sub(r'(?<![\w*])\*([^*\n]+)\*(?!\w)', r'<i>\1</i>', s)
    return s.replace('\n', '<br/>')
def short(s, n=260):
    """Resumo de bolso: frases inteiras até ~n caracteres."""
    s = str(s).strip()
    if len(s) <= n: return s
    out = ''
    for frase in re.split(r'(?<=[.!?])\s+', s):
        if len(out) + len(frase) > n and out: break
        out += (' ' if out else '') + frase
    return out
def cut(s, n):
    return s if len(s) <= n else s[:n - 3].rsplit(' ', 1)[0] + '...'
def clause(s, n):
    """Corta numa vírgula ou ponto, sem reticências (rótulos de figura)."""
    if len(s) <= n: return s
    i = max(s.rfind(',', 0, n), s.rfind(';', 0, n), s.rfind(':', 0, n))
    return s[:i] if i > 10 else cut(s, n)
def answer(s, n=200):
    """Caixa curta: 1ª frase; se ela for uma pergunta, leva também a resposta."""
    fr = re.split(r'(?<=[.!?])\s+', str(s).strip()); out = fr[0]
    if out.endswith('?') and len(fr) > 1: out += ' ' + fr[1]
    return cut(out, n)
def first_sentence(s):
    return re.split(r'(?<=[.!?])\s+', str(s).strip())[0]
TAG = ' <font size="7" color="#8A8A8A">(complemento)</font>'

def table(rows, head=None, widths=None, bold_first=False):
    data = []
    if head: data.append([Paragraph(md(h), ST['cellh']) for h in head])
    for r in rows: data.append([Paragraph(('<b>%s</b>' % md(c)) if (bold_first and j == 0) else md(c), ST['cell']) for j, c in enumerate(r)])
    W = 17 * cm
    if not widths: widths = [W / len(data[0])] * len(data[0])
    t = Table(data, colWidths=widths, repeatRows=1 if head else 0)
    sty = [('GRID', (0, 0), (-1, -1), 0.5, LILAS_B), ('VALIGN', (0, 0), (-1, -1), 'TOP'),
           ('LEFTPADDING', (0, 0), (-1, -1), 5), ('RIGHTPADDING', (0, 0), (-1, -1), 5), ('TOPPADDING', (0, 0), (-1, -1), 3), ('BOTTOMPADDING', (0, 0), (-1, -1), 3)]
    if head: sty.append(('BACKGROUND', (0, 0), (-1, 0), LILAS))
    t.setStyle(TableStyle(sty))
    return t
def box(title, text, comp=False):
    p = Paragraph(('<b>%s%s:</b> ' % ('Complemento · ' if comp else '', md(title))) + md(text), ST['box'])
    t = Table([[p]], colWidths=[17 * cm])
    t.setStyle(TableStyle([('BACKGROUND', (0, 0), (-1, -1), AMAR), ('BOX', (0, 0), (-1, -1), 0.8, AMAR_B),
                           ('LEFTPADDING', (0, 0), (-1, -1), 7), ('RIGHTPADDING', (0, 0), (-1, -1), 7), ('TOPPADDING', (0, 0), (-1, -1), 5), ('BOTTOMPADDING', (0, 0), (-1, -1), 5)]))
    return KeepTogether([t, Spacer(1, 6)])
def codebox(title, code):
    head = Paragraph('<b>%s</b>' % md(title or 'Código'), ST['cellh'])
    pre = Preformatted(clean(code).rstrip('\n'), ST['code'])
    t = Table([[head], [pre]], colWidths=[17 * cm])
    t.setStyle(TableStyle([('BACKGROUND', (0, 0), (-1, 0), LILAS), ('BACKGROUND', (0, 1), (-1, -1), CINZA), ('BOX', (0, 0), (-1, -1), 0.6, LILAS_B),
                           ('LEFTPADDING', (0, 0), (-1, -1), 7), ('TOPPADDING', (0, 0), (-1, -1), 4), ('BOTTOMPADDING', (0, 0), (-1, -1), 5)]))
    return KeepTogether([t, Spacer(1, 6)])
def bullets(items):
    return [Paragraph(md(x), ST['li'], bulletText='•') for x in items]

# ---------- Ilustrações próprias ----------
def pyramid(b):
    layers = b['layers']; n = len(layers)
    W, H = 17 * cm, 5.6 * cm; d = Drawing(W, H)
    base_w, top_w, x0, lh = 7.6 * cm, 1.6 * cm, 0.4 * cm, (H - 0.6 * cm) / n
    cloud = layers[0]['c'] == 'exploratory'
    tiers = layers[1:] if cloud else layers
    m = len(tiers); y = 0.1 * cm
    for i, ly in enumerate(reversed(tiers)):
        w0 = base_w - (base_w - top_w) * i / m; w1 = base_w - (base_w - top_w) * (i + 1) / m
        cx = x0 + base_w / 2
        col = colors.HexColor(PYR[min(len(PYR) - 1, m - i)])
        d.add(Polygon([cx - w0 / 2, y, cx + w0 / 2, y, cx + w1 / 2, y + lh - 2, cx - w1 / 2, y + lh - 2], fillColor=col, strokeColor=colors.white, strokeWidth=1))
        d.add(String(base_w + 1.0 * cm, y + lh / 2 - 3, clause(clean(ly['k']) + ': ' + clean(ly['d']), 62), fontName='Helvetica', fontSize=7.6, fillColor=TXT))
        tc = colors.white if m - i >= 3 else ROXO_ESC
        if w1 > 2.6 * cm: d.add(String(cx, y + lh / 2 - 3, clean(ly['k']), fontName='Helvetica-Bold', fontSize=7.4, fillColor=tc, textAnchor='middle'))
        y += lh
    if cloud:
        cx = x0 + base_w / 2
        d.add(Ellipse(cx, y + lh / 2, 1.7 * cm, lh / 2 - 1, fillColor=colors.HexColor('#FFF6DB'), strokeColor=AMAR_B, strokeWidth=0.8))
        d.add(String(cx, y + lh / 2 - 3, clean(layers[0]['k']), fontName='Helvetica-Bold', fontSize=7, fillColor=TXT, textAnchor='middle'))
        d.add(String(base_w + 1.0 * cm, y + lh / 2 - 3, clause(clean(layers[0]['k']) + ': ' + clean(layers[0]['d']), 62), fontName='Helvetica', fontSize=7.6, fillColor=TXT))
    return d
def bars(b):
    rows, vals = b['rows'], b['bar']; n = len(rows); W = 17 * cm; rh = 0.5 * cm; H = n * rh + 0.2 * cm
    d = Drawing(W, H); lab = 4.2 * cm; mx = max(vals) or 1
    for i, (r, v) in enumerate(zip(rows, vals)):
        y = H - (i + 1) * rh
        d.add(String(0, y + 4, clean(r[0]), fontName='Helvetica', fontSize=8, fillColor=TXT))
        w = max(4, (W - lab - 1.6 * cm) * v / mx)
        d.add(Rect(lab, y + 2, w, rh - 6, fillColor=ROXO if i == n - 1 else colors.HexColor('#BBA7E6'), strokeColor=None))
        d.add(String(lab + w + 4, y + 4, clean(r[1]), fontName='Helvetica-Bold', fontSize=8, fillColor=ROXO_ESC))
    return d

def curated(l, spec, texts):
    """Monta o resumo a partir do conteúdo curado (resumos/conteudo/aula-NN.json)."""
    out = [box('Ideia central', spec['ideia'])]; texts += [spec['titulo'], spec['ideia']] + spec.get('revisar', []) + [spec.get('frase') or '']
    n = 0; secs = {s['id']: s for s in l['sections']}
    for bk in spec['blocos']:
        if 'h' in bk:
            n += 1; out.append(Paragraph(md('%d. %s' % (n, bk['h'])), ST['h2'])); texts.append(bk['h'])
        elif 's' in bk: out.append(Paragraph(md(bk['s']), ST['h3'])); texts.append(bk['s'])
        elif 'b' in bk: out += bullets(bk['b']); texts += bk['b']
        elif 'p' in bk: out.append(Paragraph(md(bk['p']), ST['p'])); texts.append(bk['p'])
        elif 't' in bk:
            tb = bk['t']; w = [x * cm for x in tb['w']] if tb.get('w') else None
            tt_ = table(tb['rows'], tb['head'], w, bold_first=True)
            out += [KeepTogether([tt_]) if len(tb['rows']) <= 10 else tt_, Spacer(1, 5)]; texts += [c for r in tb['rows'] for c in r]
        elif 'x' in bk: out.append(box(bk['x']['t'], bk['x']['x'])); texts.append(bk['x']['x'])
        elif 'c' in bk: out.append(codebox(bk['c']['t'], bk['c']['x'])); texts.append(bk['c']['x'])
        elif 'f' in bk:
            k = bk['f']
            if k == 'pyramid':
                pb = next(b for s in l['sections'] for b in s['blocks'] if b['type'] == 'pyramid'); out.append(pyramid(pb))
            elif k.startswith('bars:'):
                tb = next(b for b in secs[k[5:]]['blocks'] if b['type'] == 'table' and b.get('bar')); out.append(bars(tb))
            out.append(Paragraph(md(bk.get('cap', '')), ST['cap']))
    return out

# ---------- Montagem ----------
def build(nn):
    p = D / ('aula-%s.json' % nn); l = json.loads(p.read_text(encoding='utf-8'))
    dt = datetime.date.fromisoformat(l['date']); dm = dt.strftime('%d/%m')
    num = int(l['number'])
    story = [Paragraph(md('Resumo da Aula %d (%s): %s' % (num, dm, l['title'])), ST['h1']),
             Paragraph(md('Guia Academia QE | Resumo de Bolso | Inspirado no formato dos resumos de MC que a turma aprovou'), ST['sub'])]
    texts = [l['title'], l['overview']]
    spec_p = OUT / 'conteudo' / ('aula-%s.json' % nn); frase = None
    if spec_p.exists():
        # CONTEÚDO CURADO (o modo principal): escrito como os resumos de MC, ver docs/resumo-de-bolso.md
        spec = json.loads(spec_p.read_text(encoding='utf-8'))
        story[0] = Paragraph(md('Resumo da Aula %d (%s): %s' % (num, dm, spec['titulo'])), ST['h1'])
        story += curated(l, spec, texts); revisar = spec.get('revisar', []); frase = spec.get('frase')
    else:
        # MODO BOLSO (calibrado nos originais de MC: ~650 a 1.300 palavras de conteúdo, cerca de 3 páginas).
        # Por seção: UMA tabela curta OU até 4 tópicos "termo: frase curta". Sem parágrafos corridos.
        story.append(box('Ideia central', cut(first_sentence(l['overview']), 220)))
        byid = {c['id']: c for c in l['concepts']}
        i = 0; revisar = []; caixas = 0
        for s in l['sections']:
            tt = s['title']
            if re.match(r'(?i)síntese', tt): revisar = [it for bb in s['blocks'] if bb['type'] == 'list' for it in bb['items']]; continue
            if re.match(r'(?i)(abertura|revisão ativa)', tt): continue
            i += 1; texts.append(tt)
            part = [Paragraph(md('%d. %s' % (i, tt)), ST['h2'])]
            bl = s['blocks']; kinds = {x['type'] for x in bl}
            tab = next((x for x in bl if x['type'] == 'table' and not x.get('bar') and len(x['rows']) <= 8 and x.get('origin') != 'istqb'), None)
            if 'pyramid' in kinds:
                part += [pyramid(next(x for x in bl if x['type'] == 'pyramid')), Paragraph('Figura: pirâmide de testes (ilustração do Guia)', ST['cap'])]
            elif any(x.get('bar') for x in bl if x['type'] == 'table'):
                bb = next(x for x in bl if x['type'] == 'table' and x.get('bar'))
                part += [bars(bb), Paragraph('Figura: %s (ilustração do Guia)' % md(bb.get('title') or ''), ST['cap'])]
            if 'principles' in kinds:
                pr = next(x for x in bl if x['type'] == 'principles')
                part += [table([[str(x['n']), x['aula'], cut(first_sentence(x['d']), 130)] for x in pr['items']], ['#', 'Princípio', 'Em resumo'], [0.8 * cm, 5 * cm, 11.2 * cm]), Spacer(1, 4)]
                texts += [x['aula'] + x['d'] for x in pr['items']]
            elif 'steps' in kinds:
                st_ = next(x for x in bl if x['type'] == 'steps')
                part += [table([[str(j), x['t'], cut(first_sentence(x['d']), 80)] for j, x in enumerate(st_['items'], 1)], ['#', 'Etapa', 'O que acontece'], [0.8 * cm, 4.6 * cm, 11.6 * cm]), Spacer(1, 4)]
                texts += [x['t'] + x['d'] for x in st_['items']]
            elif tab:
                rows = [[cut(clean(c), 120) for c in r] for r in tab['rows']]
                part += [table(rows, tab.get('head'), bold_first=True), Spacer(1, 4)]; texts += [c for r in tab['rows'] for c in r]
            elif 'pyramid' not in kinds:
                defs = [x for x in bl if x['type'] == 'defs' and x.get('origin') != 'istqb']
                if defs:
                    its = defs[0]['items'][:4]
                    part += bullets(['**%s:** %s' % (it['t'], cut(first_sentence(it['d']), 150)) for it in its]); texts += [it['t'] + it['d'] for it in its]
                else:
                    cs = [byid[c] for c in s.get('concepts', []) if c in byid][:3]
                    if cs: part += bullets(['**%s:** %s' % (c['pt'], cut(first_sentence(c.get('editorial_explanation') or c.get('taught') or ''), 150)) for c in cs]); texts += [c['pt'] + (c.get('editorial_explanation') or '') for c in cs]
                    else: part.append(Paragraph(md(cut(s['summary'], 200)), ST['p'])); texts.append(s['summary'])
            code = next((x for x in bl if x['type'] == 'code' and x.get('origin') == 'aula'), None)
            if code:
                lines = code['code'].rstrip('\n').split('\n'); snip = '\n'.join(lines[:9]) + ('\n...' if len(lines) > 9 else '')
                part.append(codebox(code.get('title') or 'Código', snip)); texts.append(code['code'])
            call = next((x for x in bl if x['type'] == 'callout' and x.get('origin') == 'aula'), None)
            if call and caixas < 4:
                part.append(box(call.get('title') or 'Para o QA', answer(call['text']))); texts.append(call['text']); caixas += 1
            story += part
    if revisar:
        story += [KeepTogether([Paragraph('Para revisar rápido', ST['h2'])] + bullets(revisar[:7]))]
    if frase:
        story += [Spacer(1, 4), box('Em uma frase', frase)]
    # Quiz
    qz = (l.get('quiz') or {}).get('items') or []
    if qz:
        story += [PageBreak(), Paragraph('Quiz: teste o que você aprendeu', ST['h2']),
                  Paragraph('Marque uma alternativa por pergunta. O gabarito, com explicações, está logo abaixo. <font color="%s"><b>*</b></font> em vermelho marca o que foi completado pelo Guia e não apareceu em aula.' % VERM, ST['sub'])]
        star = ' <font color="%s"><b>*</b></font>' % VERM
        gab = []
        for k, it in enumerate(qz, 1):
            parts = [Paragraph('%d. %s%s' % (k, md(it['q']), star if it.get('inv') else ''), ST['q'])]
            for j, o in enumerate(it['opts']):
                parts.append(Paragraph('<b>%s)</b> %s%s' % ('ABCD'[j], md(o['t']), star if o.get('inv') else ''), ST['opt']))
                if o.get('ok'): gab.append([str(k), 'ABCD'[j], cut(first_sentence(it['why']), 120)])
            story.append(KeepTogether(parts)); texts += [it['q'], it['why']] + [o['t'] for o in it['opts']]
        story += [Spacer(1, 8), KeepTogether([Paragraph('Gabarito', ST['h2']), table(gab, ['Nº', 'Resposta', 'Explicação'], [1 * cm, 1.8 * cm, 14.2 * cm])])]
    privacy(texts, nn)
    OUT.mkdir(exist_ok=True)
    pdf = OUT / ('resumo-de-bolso-aula-%s.pdf' % nn)
    foot = clean('Guia Academia QE · Resumo de Bolso · Aula %d (%s) · material independente de estudo, sem vínculo oficial' % (num, dm))
    def page(c, doc):
        c.saveState(); c.setStrokeColor(LILAS_B); c.setLineWidth(0.6); c.line(2 * cm, 1.5 * cm, A4[0] - 2 * cm, 1.5 * cm)
        c.setFont('Helvetica', 7.2); c.setFillColor(MUDO); c.drawString(2 * cm, 1.1 * cm, foot); c.drawRightString(A4[0] - 2 * cm, 1.1 * cm, 'Página %d' % doc.page); c.restoreState()
    doc = SimpleDocTemplate(str(pdf), pagesize=A4, leftMargin=2 * cm, rightMargin=2 * cm, topMargin=1.7 * cm, bottomMargin=2 * cm,
                            title=clean('Resumo de Bolso da Aula %d (%s): %s' % (num, dm, l['title'])), author='Guia Academia QE', subject='Resumo de Bolso', creator='tools/gen_resumo_bolso.py')
    doc.build(story, onFirstPage=page, onLaterPages=page)
    pages = int(re.search(rb'/Count (\d+)', pdf.read_bytes()).group(1))
    capa = OUT / ('resumo-de-bolso-aula-%s' % nn)
    try: subprocess.run(['pdftoppm', '-r', '60', '-f', '1', '-l', '1', '-jpeg', '-singlefile', str(pdf), str(capa)], check=True)
    except Exception as e: print('aviso: capa não gerada:', e)
    l['bolso'] = {'pdf': 'resumos/%s' % pdf.name, 'capa': 'resumos/%s.jpg' % capa.name, 'paginas': pages}
    p.write_text(json.dumps(l, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')
    print('aula', nn, pages, 'páginas', pdf.stat().st_size // 1024, 'KB')

def privacy(texts, nn):
    f = ROOT.parent / '_local' / 'nomes_proibidos.txt'
    blob = '\n'.join(map(str, texts)); bad = []
    if f.exists():
        for n in [x.strip() for x in f.read_text(encoding='utf-8').splitlines() if x.strip() and not x.startswith('#')]:
            if re.search(r'(?<![\wÀ-ÿ])' + re.escape(n) + r'(?![\wÀ-ÿ])', blob): bad.append('nome da lista privada')
    for m in re.finditer(r'[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}', blob):
        if not re.search(r'@(?:[\w.-]+\.)?(example\.(com|org|net)|exemplo\.com|[\w-]+\.test)$', m.group(0)): bad.append('e-mail ' + m.group(0))
    if re.search(r'accenture\.com|\u00a9[^\n]{0,40}Accent' + 'ure', blob, re.I): bad.append('material da Accenture')
    if bad: sys.exit('Resumo de Bolso da aula %s bloqueado pela guarda de privacidade: %s' % (nn, ', '.join(sorted(set(bad)))))

def catalogo():
    """resumos/index.json (lista para a página Resumos de Bolso) e resumos/resumos-de-bolso.zip (todos os PDFs)."""
    import zipfile
    itens = []
    for p in sorted(D.glob('aula-[0-9][0-9].json')):
        l = json.loads(p.read_text(encoding='utf-8')); b = l.get('bolso')
        if not b or not (ROOT / b['pdf']).exists(): continue
        nn = '%02d' % int(l['number']); sp = OUT / 'conteudo' / ('aula-%s.json' % nn)
        titulo = json.loads(sp.read_text(encoding='utf-8'))['titulo'] if sp.exists() else l['title']
        itens.append({'aula': int(l['number']), 'lesson_id': l['lesson_id'], 'data': l['date'], 'titulo': titulo, 'pdf': b['pdf'], 'capa': b['capa'], 'paginas': b['paginas'], 'kb': (ROOT / b['pdf']).stat().st_size // 1024 + 1})
    (OUT / 'index.json').write_text(json.dumps({'itens': itens, 'zip': 'resumos/resumos-de-bolso.zip'}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')
    z = OUT / 'resumos-de-bolso.zip'
    with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as f:
        for it in itens:
            info = zipfile.ZipInfo(pathlib.Path(it['pdf']).name, date_time=(2026, 1, 1, 0, 0, 0)); info.compress_type = zipfile.ZIP_DEFLATED
            f.writestr(info, (ROOT / it['pdf']).read_bytes())
    print('catálogo:', len(itens), 'resumos; zip', z.stat().st_size // 1024, 'KB')

if __name__ == '__main__':
    args = sys.argv[1:] or sorted(re.search(r'aula-(\d+)\.json', x.name).group(1) for x in D.glob('aula-[0-9][0-9].json'))
    for a in args: build(a.zfill(2))
    catalogo()
