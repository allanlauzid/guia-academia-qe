# Guia Academia QE

PWA de estudo de Quality Assurance e Quality Engineering: cadernos das aulas da Academia QE, um Guia QA permanente e o material compartilhado pela turma. Funciona offline, sem cadastro e sem servidor próprio. Publicado no GitHub Pages.

Projeto educacional independente, sem vínculo oficial com a Accenture ou com o ISTQB/BSTQB.

## Ambientes

| Ambiente | Rota | Cor | Organização |
|---|---|---|---|
| Academia QE | `#academy` | roxo | cronológica, por aula, com selos "Aula", "Complemento" e "ISTQB" |
| Guia QA | `#guia` | azul | por tema, nível e pré-requisito; glossário em `#glossario` |
| Acervo dos alunos | `#acervo` | verde-petróleo | contribuições revisadas e autorizadas |

## Estrutura

```
index.html            app (módulos ES em src/, sem build de JavaScript)
classico.html         ferramentas do Guia QA v0.5 ainda não migradas (simulado, oficina, caderno de erros)
legacy.html           só redireciona endereços antigos
assets/               app.css (base), tokens.css (cores por ambiente), components.css, print.css (PDF)
data/                 conteúdo: aulas, guia/, glossário, questões, versão (release.json) e arquivos gerados
src/                  app.mjs (shell e rotas), lesson.mjs, guide.mjs, export.mjs, about.mjs, pwa.mjs, store.mjs…
tools/                build.py, smoke.py, contrast.py, sw.template.js, migrate_legacy.py
docs/                 arquitetura, design system, versionamento, exportação, novos conteúdos, relatório
laboratorio/          pacote de agentes para download (zip) e seus números (agentes.json)
RELATORIO.md          README-relatório: aula → o que foi aplicado no site
```

## Antes de publicar

```bash
python3 tools/build.py          # gera catálogo, changelog, build-info e sw.js; valida tudo
python3 tools/contrast.py       # contraste dos tokens de cor (WCAG 2.2 AA)
python3 tools/smoke.py --axe caminho/axe.min.js   # testes no navegador (Playwright + Chrome)
```

Nunca edite `sw.js`, `data/build-info.json`, `data/catalog.json` ou `data/changelog.json` à mão: são gerados.

## Documentação

- [Arquitetura e mapa do site](docs/arquitetura.md)
- [Design system e cores por ambiente](docs/design-system.md)
- [DESIGN.md: regras de estilo para novas telas](docs/DESIGN.md)
- [Versionamento e atualização do PWA](docs/versionamento.md)
- [Exportação em PDF e Minha apostila](docs/exportacao-pdf.md)
- [Como incluir aulas e módulos](docs/novos-conteudos.md)
- [Acervo dos alunos: contribuições](docs/contribuicoes.md)
- [Relatório da versão 0.5.0](docs/relatorio-0.5.0.md)
- [Resumo de Bolso: formato e agente](docs/resumo-de-bolso.md)
- [README-relatório: o que cada aula ensinou e onde está no site](RELATORIO.md)
- Laboratório de QA (`#laboratorio`): pacote de agentes do Antigravity para download (`laboratorio/agentes-guia-qe.zip`, gerado por `tools/gen_pacote_agentes.py`)
- [CHANGELOG](CHANGELOG.md)

## Regras de conteúdo

Sem nomes nem dados de clientes, sem vídeo, transcrição bruta ou marcações de tempo, sem credenciais. Material do ISTQB/BSTQB é resumido e citado, nunca copiado. Gravações e transcrições ficam fora do repositório.
