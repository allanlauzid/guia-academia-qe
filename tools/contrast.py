"""Verifica o contraste (WCAG 2.2) dos tokens de cor de cada ambiente. Uso: python3 tools/contrast.py"""
import re, sys
from pathlib import Path
css = (Path(__file__).resolve().parent.parent / 'assets' / 'tokens.css').read_text()
def lum(hx):
    hx = hx.lstrip('#'); r, g, b = (int(hx[i:i+2], 16) / 255 for i in (0, 2, 4))
    f = lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
    return .2126 * f(r) + .7152 * f(g) + .0722 * f(b)
def ratio(a, b):
    la, lb = sorted((lum(a), lum(b)), reverse=True); return (la + .05) / (lb + .05)
blocks = re.findall(r'/\*\s*(\S+)\s*\*/\s*([^{]+)\{([^}]*)\}', css)
fail = 0
for name, sel, body in blocks:
    v = dict(re.findall(r'--(ctx-[a-z-]+):\s*(#[0-9A-Fa-f]{6})', body))
    bg = '#14141C' if 'dark' in name else '#F7F7FA'; surf = '#1E1E29' if 'dark' in name else '#FFFFFF'
    checks = [('accent × fundo', v['ctx-accent'], bg, 4.5), ('accent × superfície', v['ctx-accent'], surf, 4.5),
              ('texto do botão × accent', v['ctx-accent-fg'], v['ctx-accent'], 4.5), ('hover × fundo', v['ctx-accent-hover'], bg, 4.5),
              ('texto suave × fundo suave', v['ctx-accent-muted'], v['ctx-accent-subtle'], 4.5), ('foco × fundo', v['ctx-focus'], bg, 3.0)]
    for label, a, b, need in checks:
        r = ratio(a, b); ok = r >= need; fail += not ok
        print(f'{name:16} {label:28} {a} / {b}  {r:5.2f}  {"ok" if ok else "FALHA (mín. %s)" % need}')
sys.exit(1 if fail else 0)
