# Testes de ponta a ponta (Playwright + BDD)

Suíte pequena que testa o próprio Guia Academia QE no navegador. Ela segue o mesmo formato do projeto das Aulas 08 e 09: Gherkin em português, `playwright-bdd`, steps com `getByRole` e Page Object Model.

O `tools/smoke.py` (Python) continua existindo. Esta suíte não o substitui: ela cobre fluxos que o smoke não cobre (progresso salvo e quiz) e é a que roda no GitHub Actions.

## Como rodar no seu computador

Dentro da pasta `testes-e2e`, no terminal:

```bash
npm install                      # só na primeira vez
npx playwright install chromium  # só na primeira vez
npm test                         # gera os testes (bddgen) e roda (playwright test)
npm run report                   # abre o relatório HTML
```

Você não precisa subir o site antes: o Playwright sobe uma cópia local sozinho (veja `webServer` abaixo).

## O que tem em cada arquivo

| Arquivo | O que faz | Visto em aula? |
|---|---|---|
| `features/*.feature` | Cenários em Gherkin (`# language: pt`) | Sim (Aulas 03, 08 e 09) |
| `steps/*.steps.js` | O código de cada passo do Gherkin | Sim (Aulas 08 e 09) |
| `pages/InicioPage.js`, `pages/AulaPage.js` | Page Object Model: os locators de cada tela num lugar só | Sim (Aula 09) |
| `support/bdd.js` | Cria `Given`, `When` e `Then` | Sim (Aula 08) |
| `playwright.config.js` | Configuração. Igual à da aula, com duas diferenças explicadas abaixo | Em parte |
| `package.json` | Dependências e o comando `npm test` | Sim |
| `.gitignore` | Tira `node_modules` e os relatórios do Git | Sim |

**Diferenças em relação ao projeto da aula** (as duas são complemento):

1. `webServer` no `playwright.config.js`: antes dos testes, roda `npx http-server ..` (a pasta do site, um nível acima) na porta 4173, espera o site responder e desliga no fim. Por isso existe a dependência `http-server`. Assim o teste roda na versão do commit, e não no site publicado.
2. `retries: process.env.CI ? 1 : 0`: no GitHub Actions o teste tenta de novo uma vez antes de reprovar. Isso aparece como `flaky` no relatório, nunca como aprovado escondido. No seu PC não há nova tentativa.

## Cenários e por que foram escolhidos (teste baseado em risco)

| Cenário | Risco que cobre | Conceito das aulas |
|---|---|---|
| Abrir a Aula 01 pelo menu da Academia | O aluno não consegue chegar ao conteúdo clicando (o smoke abre as telas pelo endereço direto, sem clicar) | Teste funcional, locators `getByRole` (Aula 08) |
| Seção estudada continua marcada depois de recarregar | Perder o progresso. O site é "Local First": tudo fica salvo no navegador, então esse é o maior risco | Regressão (Aula 01), asserções (Aula 09) |
| Responder a primeira pergunta do quiz (2 exemplos: certa e errada) | O quiz mostrar o resultado errado | `Contexto` e `Esquema do Cenário` (Aula 09) |
| Buscar um conceito das aulas | Busca quebrada | Teste funcional. Sobrepõe um pouco o smoke, mas é o caminho mais usado do site |

Ficaram de fora de propósito: minigames, PDFs, modo offline e Acervo. O smoke já cobre PDFs e offline, e o Acervo depende de uma planilha externa do Google (um teste dele falharia por rede, não por defeito).

## Evidências (execuções em 21/12/2026, commit `3424495`)

Executado numa cópia do repositório em ambiente Linux, igual ao do GitHub Actions:

- 5 de 5 testes passaram. Depois, rodando cada teste 3 vezes (`--repeat-each=3`), 15 de 15 passaram, sem nenhum instável.
- **Os testes detectam regressão de verdade.** Em uma cópia descartável, estraguei o código de propósito e conferi se o teste reprovava:
  - troquei as mensagens "Acertou!" e "Não foi dessa vez." no `src/quiz.mjs`: os 2 testes do quiz falharam;
  - fiz o site apagar o progresso ao abrir (`src/store.mjs`): o teste de progresso falhou no passo "a seção continua marcada".
  
  As duas mudanças foram desfeitas na hora. Nada disso foi para o site publicado.
- O `python tools/build.py --check` continua passando com a pasta nova. O `.gitignore` desta pasta é obrigatório: sem ele, a guarda de privacidade do build lê os e-mails dos autores dentro de `node_modules` e reprova o build.

Limitação: aqui não deu para baixar o navegador da versão 1.66, então rodei com o Chrome instalado no ambiente (versão 158). A primeira execução com o Chromium oficial do Playwright vai ser no seu PC ou no GitHub Actions.

## Possível defeito encontrado (para registrar, não corrigido)

**Título:** Lista de seções não anuncia "(estudada)" logo depois de marcar a seção

- **Passos:** abrir `#academy/qe-aula-01/s02` → clicar em "Marcar seção como estudada" → inspecionar o link "Seção 2" na lista do topo.
- **Esperado:** o nome acessível do link muda para "Seção 2: O que é teste (estudada)", como acontece depois de recarregar.
- **Obtido:** a bolinha muda de cor (classe `done`) e o contador vai para 1, mas o nome acessível continua "Seção 2: O que é teste" até recarregar a página. Quem usa leitor de tela não fica sabendo da mudança.
- **Severidade:** baixa. **Prioridade:** baixa. **Tipo:** acessibilidade (Aula 02).

Ele pode servir para demonstrar o ciclo completo de defeito (registrar, automatizar o teste que falha, corrigir, retestar). Isso depende da sua aprovação.

## GitHub Actions

O workflow fica em `.github/workflows/testes.yml` (na raiz do repositório, não nesta pasta). Ele roda a cada push ou pull request para a `main` e também pelo botão "Run workflow". Passos:

1. baixa o código;
2. roda `tools/build.py --check` e `tools/contrast.py` (scripts que já existiam);
3. instala o Node e as dependências (`npm ci`), e o Chromium;
4. roda `npm test`;
5. guarda o relatório HTML como artefato por 14 dias, mesmo se falhar.

Qualquer passo que falhar deixa a execução vermelha. O `smoke.py` ficou de fora por enquanto: ele depende de arquivos que não estão no repositório (o `axe.min.js` e o poppler) e tem um teste que espera exatamente 9 colunas no painel de conceitos, que deve quebrar quando a Aula 10 entrar.
