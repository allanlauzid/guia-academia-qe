# Versionamento e atualização do PWA

## Fontes e arquivos

| O quê | Onde | Quem escreve |
|---|---|---|
| Versão do app (SemVer), canal, data de concepção | `data/release.json` | pessoa, a cada release |
| Histórico | `CHANGELOG.md` | pessoa |
| Versão do conteúdo, build, horários, commit, cache | `data/build-info.json` | `tools/build.py` |
| Lista do cache offline | `sw.js` (de `tools/sw.template.js`) | `tools/build.py` |
| Histórico exibido no app | `data/changelog.json` | `tools/build.py` |

- **App:** MAJOR.MINOR.PATCH. Por decisão do autor, a sequência começa em 0.5.0; as pré-versões (v0.5 do Guia, 6.0.0-rc.7 e 7.0.0) estão no CHANGELOG.
- **Conteúdo:** `AAAA.MM.DD-hash`, com a data da última mudança em aulas, módulos, glossário ou questões (horário de America/Recife) e um hash desses arquivos. Mudar uma aula muda o conteúdo sem mudar a versão do app.
- **Build:** hash de todos os arquivos publicados. Também é o nome do cache (`guia-qa-shell-<build>`).
- **Created At:** 2026-12-07, confirmado pelo autor. Fixo.
- **Built At:** UTC, gerado a cada build. Exibido em America/Recife.

## Por que a versão exibida é a que está rodando

`data/build-info.json` está na lista do cache e é servido pelo mesmo Service Worker que serve o resto do app. Na instalação, o Service Worker baixa tudo com `cache: 'reload'`, sem misturar arquivos do cache HTTP do navegador. Enquanto uma versão nova não for ativada, o app continua mostrando a versão antiga, porque é ela que está rodando.

## Atualização

1. Ao publicar, o `sw.js` muda (build novo) e o navegador baixa a versão nova em segundo plano.
2. A barra "Há uma versão nova do Guia" aparece; nada é recarregado sem o usuário pedir.
3. Ao confirmar, a versão nova é ativada e a página recarrega. Progresso, favoritos, anotações e preferências ficam no IndexedDB e no localStorage e são preservados.
4. "Sobre o aplicativo" mostra o estado: nenhuma versão aguardando, versão nova aguardando ativação, ou baixando. Também tem o botão "Verificar atualizações".

## Checklist de release

1. Atualizar `data/release.json` (versão) e `CHANGELOG.md`, com a versão nova no topo.
2. `python3 tools/build.py` e `python3 tools/smoke.py`.
3. Commit e push, com autorização do autor.
