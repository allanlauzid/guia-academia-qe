# Design system (0.7.0)

Um único sistema visual; cada ambiente muda só o destaque. Tipografia: Bricolage Grotesque (títulos) e Atkinson Hyperlegible Next (leitura), auto-hospedadas. Espaçamentos, raios e sombras em `assets/app.css`.

## Paletas contextuais (`assets/tokens.css`)

O roteador define `<html data-area="guia|academia|alunos|neutro">`; os tokens trocam sozinhos.

| Ambiente | Accent (claro) | Hover | Subtle | Muted (texto em subtle) | Accent (escuro) |
|---|---|---|---|---|---|
| Guia QA | #2F5FD0 | #264FB0 | #EFF6FF | #1E3A8A | #60A5FA |
| Academia QE | #6E45C2 | #5B36A8 | #F3EEFB | #4C2D8F | #C084FC |
| Acervo dos alunos | #1D6F68 | #165A54 | #F0FDFA | #124A45 | #2DD4BF |
| Neutro (início, revisar, meu estudo) | #475569 | #334155 | #F1F5F9 | #1E293B | #94A3B8 |

Ajuste em relação à proposta: o verde-petróleo #0D9488 tem contraste 3,7:1 com o branco e não serve para texto ou botão; foi usado #0F766E (5,5:1). Na 0.7.0 os três destaques do modo claro ficaram menos saturados (abaixo de 65%) e com mais contraste com o branco (5,7:1 a 6,4:1). Regras completas em `docs/DESIGN.md`.

Tokens por ambiente: `--ctx-accent`, `--ctx-accent-hover`, `--ctx-accent-active`, `--ctx-accent-subtle`, `--ctx-accent-fg`, `--ctx-accent-border`, `--ctx-accent-muted`, `--ctx-focus`. Eles alimentam os tokens já usados pelos componentes (`--primary`, `--primary-2`, `--primary-ink`, `--accent`, `--accent-ink`, `--hero`), então nenhum componente tem cor de ambiente fixa.

Contraste: `python3 tools/contrast.py` verifica 48 pares (accent × fundo, accent × superfície, texto do botão × accent, hover × fundo, texto suave × fundo suave, foco × fundo) nos modos claro e escuro. Todos passam o mínimo de WCAG 2.2 AA.

## Cores funcionais (não mudam com o ambiente)

`--ok`, `--warn`, `--err`, `--info` de `app.css` (#1F7A55, #8A5A00, #B42335, #245C9E no claro). São tons mais escuros que os sugeridos (#16A34A, #D97706, #DC2626) porque aparecem como texto; os sugeridos ficam abaixo de 4,5:1 sobre branco. Usadas em resultados de teste, severidade, matriz de risco (`#riskResult`), feedback de quiz e partições do valor-limite.

## Identificação do ambiente sem depender de cor

Nome + ícone no cabeçalho (`#area-chip`), item ativo do menu com marcador lateral, breadcrumbs, título do capítulo ("Módulo 05", "Aula 01").

## Componentes novos

`area-chip`, `crumbs` (lista ordenada), `lvl` (nível), `page-actions`, `reading-grid` + `ctx-toc` / `toc-mobile` (índice contextual recolhível no celular), `guide-body` (texto longo, 72ch), `table-scroll` (tabela rolável e focável), `artifact-map`, `summary-box`, `pager`, `related`, `term-dialog`, `dlg` (diálogo; vira bottom sheet no celular), `about-dl`, `export-form`, `apost-*`, `mob-more`.

## Movimento

Transições de cor entre ambientes só com `prefers-reduced-motion: no-preference`.
