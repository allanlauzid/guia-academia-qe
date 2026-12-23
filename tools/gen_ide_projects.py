#!/usr/bin/env python3
"""Cria os projetos do simulador de IDE das aulas 5 e 7 (data/aula-05-projeto.json, data/aula-07-projeto.json)
e o bloco `ide` correspondente no fim de uma seção de cada aula. Rode: python3 tools/gen_ide_projects.py (idempotente).
Tudo é modelo de estudo escrito do zero: dados fictícios, SEU_TOKEN no lugar de segredo, e nada da solução dos desafios."""
import json, pathlib
D = pathlib.Path(__file__).resolve().parent.parent / 'data'

def F(path, code, lang='text'):
    return {'path': path, 'lang': lang, 'code': code.strip('\n') + '\n'}

BRU = 'bru'
A5 = [
F('LEIA-ME.md', '''
# Modelo de collection do Bruno (GoRest)

Este é um **modelo de estudo** montado a partir do que a Aula 5 mostrou: a collection "usuarios" com
criar, listar, buscar por id, atualizar parte (PATCH) e apagar, mais um environment com a URL e o token.

- Não é a collection que o instrutor usou e não é a do desafio de API.
- Os arquivos seguem o formato `.bru` do Bruno, mas **não foram executados contra a API**: confira antes de confiar.
- O token é o texto `SEU_TOKEN`. Crie o seu em GoRest > Account > My tokens e guarde-o só no seu environment.
- Para usar: baixe o projeto (.zip), no Bruno use "Open Collection" na pasta e escolha o environment "local".

Ordem do ciclo: 1 Criar > 2 Buscar (200) > 3 Atualizar parte (200) > 4 Apagar > 5 Buscar de novo (404).
''', 'markdown'),
F('bruno.json', '''
{
  "version": "1",
  "name": "gorest-usuarios-modelo",
  "type": "collection",
  "ignore": ["node_modules", ".git"]
}
''', 'json'),
F('environments/local.bru', '''
vars {
  baseUrl: https://gorest.co.in/public/v3
  id_usuario:
}

vars:secret [
  token
]
''', BRU),
F('usuarios/1 Criar usuario.bru', '''
meta {
  name: Criar usuário
  type: http
  seq: 1
}

post {
  url: {{baseUrl}}/users
  body: json
  auth: bearer
}

auth:bearer {
  token: {{token}}
}

body:json {
  {
    "name": "Ana Teste",
    "email": "ana.teste.123@example.com",
    "status": "active"
  }
}

script:post-response {
  // guarda o id do usuário criado para as próximas requisições
  if (res.body.id) {
    bru.setEnvVar("id_usuario", res.body.id, { persist: true });
  } else {
    console.log("Usuário não retornado:", res.body);
  }
}

tests {
  test("criou o usuário", function () {
    expect(res.getStatus()).to.be.oneOf([200, 201]);
    expect(res.body.name).to.equal("Ana Teste");
  });
}
''', BRU),
F('usuarios/2 Buscar usuario por id.bru', '''
meta {
  name: Buscar usuário por id
  type: http
  seq: 2
}

get {
  url: {{baseUrl}}/users/{{id_usuario}}
  body: none
  auth: bearer
}

auth:bearer {
  token: {{token}}
}

tests {
  test("encontrou o usuário", function () {
    expect(res.getStatus()).to.equal(200);
    expect(res.body.id).to.equal(bru.getEnvVar("id_usuario"));
  });
}
''', BRU),
F('usuarios/3 Atualizar usuario parcial.bru', '''
meta {
  name: Atualizar usuário (parcial)
  type: http
  seq: 3
}

patch {
  url: {{baseUrl}}/users/{{id_usuario}}
  body: json
  auth: bearer
}

auth:bearer {
  token: {{token}}
}

body:json {
  {"name": "Ana Teste Atualizada"}
}

tests {
  test("mudou só o nome", function () {
    expect(res.getStatus()).to.equal(200);
    expect(res.body.name).to.equal("Ana Teste Atualizada");
    expect(res.body.email).to.equal("ana.teste.123@example.com");
  });
}
''', BRU),
F('usuarios/4 Apagar usuario por id.bru', '''
meta {
  name: Apagar usuário por id
  type: http
  seq: 4
}

delete {
  url: {{baseUrl}}/users/{{id_usuario}}
  body: none
  auth: bearer
}

auth:bearer {
  token: {{token}}
}

tests {
  test("apagou", function () {
    expect(res.getStatus()).to.be.oneOf([200, 204]);
  });
}
''', BRU),
F('usuarios/5 Confirmar que sumiu.bru', '''
meta {
  name: Confirmar que sumiu (404)
  type: http
  seq: 5
}

get {
  url: {{baseUrl}}/users/{{id_usuario}}
  body: none
  auth: bearer
}

auth:bearer {
  token: {{token}}
}

tests {
  test("não existe mais", function () {
    expect(res.getStatus()).to.equal(404);
  });
}
''', BRU),
F('usuarios/curls.sh', '''
# Os mesmos pedidos em cURL (troque SEU_TOKEN e o ID). Útil para mandar para um dev.
curl -X POST "https://gorest.co.in/public/v3/users" \\
  -H "Authorization: Bearer SEU_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{"name":"Ana Teste","email":"ana.teste.123@example.com","status":"active"}'

curl "https://gorest.co.in/public/v3/users/ID_DO_USUARIO" \\
  -H "Authorization: Bearer SEU_TOKEN"

curl -X PATCH "https://gorest.co.in/public/v3/users/ID_DO_USUARIO" \\
  -H "Authorization: Bearer SEU_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{"name":"Ana Teste Atualizada"}'

curl -X DELETE "https://gorest.co.in/public/v3/users/ID_DO_USUARIO" \\
  -H "Authorization: Bearer SEU_TOKEN"
''', 'bash'),
]

A7 = [
F('LEIA-ME.md', '''
# Esqueleto de um workspace de agente (modelo)

Isto é só a **estrutura de pastas** que a Aula 7 mostrou ao vivo no Antigravity, com perguntas-guia
no lugar do conteúdo. Não tem prompt pronto, skill pronta nem plano de testes.

O desafio de IA é seu: as instruções, as skills e o plano de testes precisam ser escritos por você.
Use os comentários como roteiro do que decidir em cada arquivo.

    agente.md                         ficha do agente
    instrucoes.md                     como ele deve se comportar
    skills/gerar-plano-de-testes/     uma skill (instruções sob demanda)
    skills/revisar-plano-de-testes/   outra skill
    planos/                           onde os resultados são gravados
''', 'markdown'),
F('agente.md', '''
# Ficha do agente

<!-- Nome do agente: -->

## Objetivo
<!-- Uma frase: que problema ele resolve e para quem? -->

## Entradas
<!-- O que ele recebe? (ex.: uma US em texto). Que formato? -->

## Saídas
<!-- O que ele entrega e onde grava? Em que formato? -->

## Ferramentas que pode usar
<!-- Liste só o necessário: ler arquivos? gravar em planos/? -->

## O que ele NÃO pode fazer
<!-- Limites e ações que exigem aprovação humana. -->
''', 'markdown'),
F('instrucoes.md', '''
# Instruções do agente

## Papel
<!-- Quem ele é e com que mentalidade trabalha? -->

## Regras
<!-- Passo a passo e prioridades. Use verbos claros. -->

## Formato de saída
<!-- Estrutura fixa do resultado (tabela? lista? campos obrigatórios?). -->

## Guardrails
<!-- Dados que nunca entram (segredo, dado pessoal real) e quando pedir aprovação. -->

## Como saber que terminou
<!-- Checklist que o próprio agente confere antes de entregar. -->
''', 'markdown'),
F('skills/gerar-plano-de-testes/SKILL.md', '''
---
name: gerar-plano-de-testes
description: <!-- Quando esta skill deve ser usada? Uma frase objetiva. -->
---

## Passos
<!-- 1. ...  2. ...  3. ... -->

## Formato esperado
<!-- Como o resultado deve vir. -->
''', 'markdown'),
F('skills/revisar-plano-de-testes/SKILL.md', '''
---
name: revisar-plano-de-testes
description: <!-- Quando esta skill deve ser usada? -->
---

## Checklist de revisão
<!-- O que conferir? Cada item deve poder ser respondido com sim ou não. -->

## Como reportar
<!-- Formato do resultado da revisão. -->
''', 'markdown'),
F('planos/LEIA-ME.md', '''
Pasta de saída: os planos gerados pelo agente são gravados aqui.
''', 'markdown'),
]

A9 = [
F('.vscode/extensions.json', '''
{
  "recommendations": [
    "ms-playwright.playwright",
    "alexkrechik.cucumberautocomplete"
  ]
}
''', 'json'),
F('.vscode/settings.json', '''
{
  // Liga cada frase da .feature ao step correspondente (Ctrl+clique)
  "cucumberautocomplete.steps": ["steps/**/*.js"],
  "cucumberautocomplete.strictGherkinCompletion": false,
  "cucumberautocomplete.strictGherkinValidation": false,

  // Academia: recursos de IA do VS Code desligados (IA é proibida no desafio)
  "chat.disableAIFeatures": true
}
''', 'json'),
F('features/acesso.feature', '''
# language: pt
@acesso
Funcionalidade: Acesso à plataforma Testa aí QA
  Como aluno da academia
  Quero abrir a plataforma
  Para começar a praticar automação

  Cenário: Abrir a tela de login
    Dado que acesso a plataforma
    Então vejo o título "Testa aí QA - Plataforma de Teste"
    E vejo o botão "Entrar"
''', 'gherkin'),
F('features/login.feature', '''
# language: pt
@login
Funcionalidade: Login na plataforma Testa aí QA
  Como aluno da academia
  Quero entrar na plataforma com o meu usuário
  Para praticar automação de testes

  Contexto:
    Dado que acesso a plataforma

  Cenário: Login com sucesso
    Quando faço login com o meu usuário do arquivo .env
    Então vejo a página inicial da plataforma

  Esquema do Cenário: Login inválido: <situacao>
    Quando faço login com o e-mail "<email>" e a senha "<senha>"
    Então vejo a mensagem "<mensagem>"

    Exemplos:
      | situacao     | email                      | senha     | mensagem                    |
      | senha errada | academia.aluno@example.com | Errada123 | Usuário ou senha inválidos. |
      | e-mail vazio |                            | Senha123  | E-mail é obrigatório.       |
      | senha vazia  | academia.aluno@example.com |           | Senha é obrigatório.        |
''', 'gherkin'),
F('pages/HomePage.js', '''
export class HomePage {
  constructor(page) {
    this.page = page;
    this.titulo = page.getByRole('heading', { name: 'Bem-vindo ao Testa aí QA' });
  }
}
''', 'javascript'),
F('pages/LoginPage.js', '''
export class LoginPage {
  constructor(page) {
    this.page = page;
    this.campoEmail = page.getByLabel('E-mail');
    this.campoSenha = page.getByLabel('Senha');
    this.botaoEntrar = page.getByRole('button', { name: 'Entrar' });
  }

  async acessar() {
    await this.page.goto('/');
  }

  async fazerLogin(email, senha) {
    await this.campoEmail.fill(email);
    await this.campoSenha.fill(senha);
    await this.botaoEntrar.click();
  }
}
''', 'javascript'),
F('steps/acesso.steps.js', '''
import { expect } from '@playwright/test';
import { Given, Then } from '../support/bdd.js';
import { LoginPage } from '../pages/LoginPage.js';

Given('que acesso a plataforma', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.acessar();
});

Then('vejo o título {string}', async ({ page }, titulo) => {
  await expect(page.getByRole('heading', { name: titulo })).toBeVisible();
});

Then('vejo o botão {string}', async ({ page }, nome) => {
  await expect(page.getByRole('button', { name: nome })).toBeVisible();
});
''', 'javascript'),
F('steps/comum.steps.js', '''
import { expect } from '@playwright/test';
import { Then } from '../support/bdd.js';

// Steps que servem para várias features

Then('vejo a mensagem {string}', async ({ page }, mensagem) => {
  await expect(page.getByText(mensagem)).toBeVisible();
});
''', 'javascript'),
F('steps/login.steps.js', '''
import { expect } from '@playwright/test';
import { When, Then } from '../support/bdd.js';
import { LoginPage } from '../pages/LoginPage.js';
import { HomePage } from '../pages/HomePage.js';

When('faço login com o meu usuário do arquivo .env', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.fazerLogin(process.env.USUARIO_EMAIL, process.env.USUARIO_SENHA);
});

When('faço login com o e-mail {string} e a senha {string}', async ({ page }, email, senha) => {
  const loginPage = new LoginPage(page);
  await loginPage.fazerLogin(email, senha);
});

Then('vejo a página inicial da plataforma', async ({ page }) => {
  const homePage = new HomePage(page);
  await expect(homePage.titulo).toBeVisible();
});
''', 'javascript'),
F('support/bdd.js', '''
import { createBdd } from 'playwright-bdd';

// Cria as palavras Given, When e Then que usamos nos arquivos de steps
export const { Given, When, Then } = createBdd();
''', 'javascript'),
F('.env.example', '''
# Copie este arquivo para ".env" e coloque o SEU usuário do site
USUARIO_EMAIL=seu.email@example.com
USUARIO_SENHA=sua_senha
''', 'text'),
F('.gitignore', '''
node_modules/
.env
.features-gen/
test-results/
playwright-report/
''', 'text'),
F('package.json', '''
{
  "name": "academia-playwright",
  "version": "1.0.0",
  "description": "Projeto da Academia de Automação: Playwright + Cucumber",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "bddgen && playwright test",
    "test:headed": "bddgen && playwright test --headed",
    "test:ui": "bddgen && playwright test --ui",
    "report": "playwright show-report"
  },
  "devDependencies": {
    "@playwright/test": "1.66.0",
    "playwright-bdd": "9.2.1"
  }
}
''', 'json'),
F('playwright.config.js', '''
import { defineConfig } from '@playwright/test';
import { defineBddConfig } from 'playwright-bdd';

// Lê o arquivo .env (se ele existir) e coloca os valores em process.env
try {
  process.loadEnvFile();
} catch {
  // Sem .env: tudo bem, os testes que não precisam de login rodam normalmente
}

// Onde estão as features (Gherkin) e os steps (JavaScript)
const testDir = defineBddConfig({
  features: 'features/**/*.feature',
  steps: ['steps/**/*.js', 'support/**/*.js'],
  language: 'pt',
});

export default defineConfig({
  testDir,
  workers: 2,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  // noCopyPrompt: tira do relatório o botão que copia o erro para colar numa IA
  reporter: [['list'], ['html', { open: 'never', noCopyPrompt: true }]],
  use: {
    baseURL: 'https://projeto-front-automacao.vercel.app',
    actionTimeout: 20_000, // clicar, preencher e chamar a API: espera até 20 s
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
});
''', 'javascript'),
]

A10 = [
F('.vscode/extensions.json', '''
{
  "recommendations": [
    "ms-playwright.playwright",
    "alexkrechik.cucumberautocomplete"
  ]
}
''', 'json'),
F('.vscode/settings.json', '''
{
  // Liga cada frase da .feature ao step correspondente (Ctrl+clique)
  "cucumberautocomplete.steps": ["steps/**/*.js"],
  "cucumberautocomplete.strictGherkinCompletion": false,
  "cucumberautocomplete.strictGherkinValidation": false,

  // Academia: recursos de IA do VS Code desligados (IA é proibida no desafio)
  "chat.disableAIFeatures": true
}
''', 'json'),
F('README.md', '''
# Academia de Automação: Playwright + Cucumber

Projeto de automação web desenvolvido nas Aulas 08, 09 e 10 com **Playwright**, **playwright-bdd** (Gherkin em português) e **Page Object Model**.

## Como rodar

1. Instale as dependências: `npm install`
2. Instale o navegador: `npx playwright install chromium`
3. Copie o `.env.example` para `.env` e coloque o seu usuário fictício da plataforma
4. Rode os testes: `npm test`
5. Veja o relatório: `npm run report`

Para ver o navegador abrindo: `npm run test:headed`
Para rodar só uma tag: `npm test -- --grep "@cadastro"`
''', 'markdown'),
F('.gitignore', '''
node_modules/
.env
.features-gen/
test-results/
playwright-report/
''', 'text'),
F('.env.example', '''
# Copie este arquivo para .env e preencha com seu usuário fictício da plataforma.
# O arquivo .env está no .gitignore e NUNCA sobe para o GitHub.
USUARIO_EMAIL=aluno.teste@example.com
USUARIO_SENHA=SEU_TOKEN
''', 'text'),
F('features/acesso.feature', '''
# language: pt
@acesso
Funcionalidade: Acesso à plataforma Testa aí QA
  Como visitante
  Quero abrir a página inicial
  Para visualizar a tela de login

  Cenário: Abrir a tela de login
    Dado que acesso a plataforma
    Então vejo o título "Testa aí QA - Plataforma de Teste"
    E vejo o botão "Entrar"
''', 'gherkin'),
F('features/login.feature', '''
# language: pt
@login
Funcionalidade: Login na plataforma
  Como usuário cadastrado
  Quero fazer login
  Para acessar a página inicial

  Contexto:
    Dado que acesso a plataforma

  Cenário: Login com sucesso
    Quando faço login com credenciais válidas
    Então vejo a página inicial da plataforma

  Esquema do Cenário: Login inválido (<situacao>)
    Quando faço login com e-mail "<email>" e senha "<senha>"
    Então vejo a mensagem "<mensagem>"

    Exemplos:
      | situacao     | email                    | senha      | mensagem                     |
      | senha errada | aluno.teste@example.com  | Senha999!  | E-mail ou senha inválidos.   |
      | e-mail vazio |                          | Senha@123  | Informe e-mail e senha.      |
      | senha vazia  | aluno.teste@example.com  |            | Informe e-mail e senha.      |
''', 'gherkin'),
F('features/cadastro.feature', '''
# language: pt
@cadastro
Funcionalidade: Cadastro de usuário
  Como visitante da plataforma
  Quero criar o meu usuário
  Para acessar os módulos de prática

  Contexto:
    Dado que acesso a plataforma
    E abro o formulário de cadastro

  Cenário: Cadastro com sucesso
    Quando preencho o cadastro com dados válidos
    E envio o cadastro
    Então vejo a confirmação do cadastro com o meu nome
    E fecho a confirmação do cadastro
    E vejo a saudação com o meu nome

  Cenário: Cadastro sem aceitar os termos
    Quando preencho o cadastro sem aceitar os termos
    E envio o cadastro
    Então vejo a mensagem "Você precisa aceitar os termos para cadastrar."
''', 'gherkin'),
F('pages/LoginPage.js', '''
export class LoginPage {
  constructor(page) {
    this.page = page;
    this.campoEmail = page.getByLabel('E-mail');
    this.campoSenha = page.getByLabel('Senha');
    this.botaoEntrar = page.getByRole('button', { name: 'Entrar' });
  }

  async acessar() {
    await this.page.goto('/');
  }

  async fazerLogin(email, senha) {
    await this.campoEmail.fill(email);
    await this.campoSenha.fill(senha);
    await this.botaoEntrar.click();
  }
}
''', 'javascript'),
F('pages/HomePage.js', '''
export class HomePage {
  constructor(page) {
    this.page = page;
    this.titulo = page.getByRole('heading', { name: 'Bem-vindo ao Testa aí QA' });
    this.saudacao = page.getByTestId('header-user-name');
  }
}
''', 'javascript'),
F('pages/CadastroPage.js', '''
export class CadastroPage {
  constructor(page) {
    this.page = page;
    this.botaoAbaCadastro = page.getByRole('button', { name: 'Cadastro' });
    this.campoNome = page.getByLabel('Nome', { exact: true });
    this.campoSobrenome = page.getByLabel('Sobrenome');
    this.campoCpf = page.getByLabel('CPF');
    this.campoNascimento = page.getByLabel('Data de nascimento');
    this.campoTelefone = page.getByLabel('Telefone');
    this.opcaoMasculino = page.getByLabel('Masculino');
    this.opcaoSenhor = page.getByLabel('Quero ser chamado de Sr.');
    this.campoCep = page.getByLabel('CEP');
    this.campoRua = page.getByLabel('Rua');
    this.campoNumero = page.getByLabel('Número');
    this.campoComplemento = page.getByLabel('Complemento');
    this.campoBairro = page.getByLabel('Bairro');
    this.campoCidade = page.getByLabel('Cidade');
    this.seletorEstado = page.getByLabel('Estado');
    this.caixaTermos = page.getByLabel('Aceito participar dos fluxos de teste da plataforma');
    this.campoEmail = page.getByLabel('E-mail');
    this.campoSenha = page.getByLabel('Senha');
    this.botaoCriar = page.getByRole('button', { name: 'Criar usuário' });
    this.mensagemConfirmacao = page.getByTestId('success-modal-message');
    this.botaoEntendi = page.getByRole('button', { name: 'Entendi' });
  }

  async abrir() {
    await this.botaoAbaCadastro.click();
  }

  async preencher(usuario) {
    await this.campoNome.fill(usuario.nome);
    await this.campoSobrenome.fill(usuario.sobrenome);
    await this.campoCpf.fill(usuario.cpf);
    await this.campoNascimento.fill(usuario.dataNascimento);
    await this.campoTelefone.fill(usuario.telefone);
    await this.opcaoMasculino.check();
    await this.opcaoSenhor.check();
    await this.campoCep.fill(usuario.cep);
    await this.campoRua.fill(usuario.rua);
    await this.campoNumero.fill(usuario.numero);
    await this.campoComplemento.fill(usuario.complemento);
    await this.campoBairro.fill(usuario.bairro);
    await this.campoCidade.fill(usuario.cidade);
    await this.seletorEstado.selectOption(usuario.estado);
    await this.campoEmail.fill(usuario.email);
    await this.campoSenha.fill(usuario.senha);
  }

  async aceitarTermos() {
    await this.caixaTermos.check();
  }

  async enviar() {
    await this.botaoCriar.click();
  }

  async fecharConfirmacao() {
    await this.botaoEntendi.click();
  }
}
''', 'javascript'),
F('steps/acesso.steps.js', '''
import { expect } from '@playwright/test';
import { Given, Then } from '../support/bdd.js';
import { LoginPage } from '../pages/LoginPage.js';

Given('que acesso a plataforma', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.acessar();
});

Then('vejo o título {string}', async ({ page }, titulo) => {
  await expect(page.getByRole('heading', { name: titulo })).toBeVisible();
});

Then('vejo o botão {string}', async ({ page }, nome) => {
  await expect(page.getByRole('button', { name: nome })).toBeVisible();
});
''', 'javascript'),
F('steps/login.steps.js', '''
import { expect } from '@playwright/test';
import { When, Then } from '../support/bdd.js';
import { LoginPage } from '../pages/LoginPage.js';
import { HomePage } from '../pages/HomePage.js';

When('faço login com credenciais válidas', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.fazerLogin(process.env.USUARIO_EMAIL, process.env.USUARIO_SENHA);
});

When('faço login com e-mail {string} e senha {string}', async ({ page }, email, senha) => {
  const loginPage = new LoginPage(page);
  await loginPage.fazerLogin(email, senha);
});

Then('vejo a página inicial da plataforma', async ({ page }) => {
  const homePage = new HomePage(page);
  await expect(homePage.titulo).toBeVisible();
});
''', 'javascript'),
F('steps/comum.steps.js', '''
import { expect } from '@playwright/test';
import { Then } from '../support/bdd.js';
import { HomePage } from '../pages/HomePage.js';

Then('vejo a mensagem {string}', async ({ page }, mensagem) => {
  await expect(page.getByText(mensagem)).toBeVisible();
});

Then('vejo a saudação com o meu nome', async ({ page, ctx }) => {
  const homePage = new HomePage(page);
  await expect(homePage.saudacao).toHaveText(`Bem-vindo, ${ctx.usuario.nome}!`);
});
''', 'javascript'),
F('steps/cadastro.steps.js', '''
import { expect } from '@playwright/test';
import { Given, When, Then } from '../support/bdd.js';
import { CadastroPage } from '../pages/CadastroPage.js';
import { gerarUsuario } from '../support/dados.js';

Given('abro o formulário de cadastro', async ({ page }) => {
  const cadastroPage = new CadastroPage(page);
  await cadastroPage.abrir();
});

When('preencho o cadastro com dados válidos', async ({ page, ctx }) => {
  ctx.usuario = gerarUsuario();
  const cadastroPage = new CadastroPage(page);
  await cadastroPage.preencher(ctx.usuario);
  await cadastroPage.aceitarTermos();
});

When('preencho o cadastro sem aceitar os termos', async ({ page, ctx }) => {
  ctx.usuario = gerarUsuario();
  const cadastroPage = new CadastroPage(page);
  await cadastroPage.preencher(ctx.usuario);
});

When('envio o cadastro', async ({ page }) => {
  const cadastroPage = new CadastroPage(page);
  await cadastroPage.enviar();
});

Then('vejo a confirmação do cadastro com o meu nome', async ({ page, ctx }) => {
  const cadastroPage = new CadastroPage(page);
  await expect(cadastroPage.mensagemConfirmacao).toHaveText(
    `Usuário ${ctx.usuario.nome} ${ctx.usuario.sobrenome} criado com sucesso no banco Neon.`,
  );
});

Then('fecho a confirmação do cadastro', async ({ page }) => {
  const cadastroPage = new CadastroPage(page);
  await cadastroPage.fecharConfirmacao();
  await expect(cadastroPage.mensagemConfirmacao).not.toBeVisible();
});
''', 'javascript'),
F('support/bdd.js', '''
import { test as base, createBdd } from 'playwright-bdd';

// "ctx" é a mochila do cenário: um step guarda dados nela e outro step usa.
// Cada cenário começa com uma mochila nova e vazia.
export const test = base.extend({
  ctx: async ({}, use) => {
    await use({});
  },
});

export const { Given, When, Then } = createBdd(test);
''', 'javascript'),
F('support/dados.js', '''
// Gera os dados de um usuário fictício e único (nunca use dados reais!)
export function gerarUsuario() {
  const numero = `${Date.now()}${Math.floor(Math.random() * 100)}`;

  return {
    nome: 'Aluno',
    sobrenome: 'Academia',
    email: `academia.${numero}@example.com`,
    senha: 'Senha@123',
    cpf: numero.slice(-11),
    dataNascimento: '2000-01-15',
    telefone: '11000000000',
    cep: '01001000',
    rua: 'Rua da Academia',
    numero: '100',
    complemento: 'Sala 1',
    bairro: 'Centro',
    cidade: 'São Paulo',
    estado: 'São Paulo',
  };
}
''', 'javascript'),
F('package.json', '''
{
  "name": "academia-playwright",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "test": "bddgen && playwright test",
    "test:headed": "bddgen && playwright test --headed",
    "test:debug": "bddgen && playwright test --debug",
    "test:ui": "bddgen && playwright test --ui",
    "report": "playwright show-report"
  },
  "devDependencies": {
    "@playwright/test": "1.66.0",
    "playwright-bdd": "9.2.1"
  }
}
''', 'json'),
F('playwright.config.js', '''
import { defineConfig } from '@playwright/test';
import { defineBddConfig } from 'playwright-bdd';

try {
  process.loadEnvFile();
} catch {
  // Sem .env: testes que não precisam de login rodam normalmente
}

const testDir = defineBddConfig({
  features: 'features/**/*.feature',
  steps: ['steps/**/*.js', 'support/**/*.js'],
  language: 'pt',
});

export default defineConfig({
  testDir,
  workers: 2,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never', noCopyPrompt: true }]],
  use: {
    baseURL: 'https://projeto-front-automacao.vercel.app',
    actionTimeout: 20_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
});
''', 'javascript'),
]

PROJ = [
 ('05', 's13', 'aula-05-projeto.json', 'gorest-bruno-modelo', '1 Criar usuario.bru', A5, 'Modelo de collection do Bruno: criar, buscar, atualizar, apagar (GoRest)'),
 ('07', 's12', 'aula-07-projeto.json', 'agente-analista-modelo', 'agente.md', A7, 'Esqueleto do workspace do agente (sem a solução do desafio)'),
 ('09', 's10', 'aula-09-projeto.json', 'academia-playwright', 'pages/LoginPage.js', A9, 'Projeto completo da Aula 09 — academia-playwright (dia2-fim)'),
 ('10', 's11', 'aula-10-projeto.json', 'academia-playwright', 'pages/CadastroPage.js', A10, 'Projeto completo da Aula 10 — academia-playwright (7 passed + README + .gitignore)'),
 ('11', 's11', 'aula-11-projeto.json', 'academia-playwright', 'api/UsuariosApi.js', [f for f in A10 if f['path'] != 'steps/login.steps.js'] + [
F('steps/login.steps.js', '''
import { expect } from '@playwright/test';
import { When, Then } from '../support/bdd.js';
import { LoginPage } from '../pages/LoginPage.js';
import { HomePage } from '../pages/HomePage.js';

When('faço login com credenciais válidas', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.fazerLogin(process.env.USUARIO_EMAIL, process.env.USUARIO_SENHA);
});

When('faço login com e-mail {string} e senha {string}', async ({ page }, email, senha) => {
  const loginPage = new LoginPage(page);
  await loginPage.fazerLogin(email, senha);
});

When('faço login com o usuário criado', async ({ page, ctx }) => {
  const loginPage = new LoginPage(page);
  await loginPage.fazerLogin(ctx.usuario.email, ctx.usuario.senha);
});

Then('vejo a página inicial da plataforma', async ({ page }) => {
  const homePage = new HomePage(page);
  await expect(homePage.titulo).toBeVisible();
});
''', 'javascript'),
F('features/front-api.feature', '''
# language: pt
@front-api
Funcionalidade: Massa de teste criada pela API
  Como QA
  Quero criar o usuário pela API e usar pela tela
  Para preparar os dados de forma rápida

  Cenário: Usuário criado pela API entra pela tela
    Dado que cadastrei um novo usuário pela API
    E que acesso a plataforma
    Quando faço login com o usuário criado
    Então vejo a saudação com o meu nome
''', 'gherkin'),
F('api/UsuariosApi.js', '''
export class UsuariosApi {
  constructor(request) {
    this.request = request;
  }

  async cadastrar(usuario) {
    return await this.request.post('/api/users', {
      data: {
        firstName: usuario.nome,
        lastName: usuario.sobrenome,
        email: usuario.email,
        password: usuario.senha,
        cpf: usuario.cpf,
        birthDate: usuario.dataNascimento,
        phone: usuario.telefone,
        gender: 'masculino',
        treatment: 'sr',
        zipCode: usuario.cep,
        street: usuario.rua,
        number: usuario.numero,
        complement: usuario.complemento,
        neighborhood: usuario.bairro,
        city: usuario.cidade,
        state: 'SP',
        acceptTerms: true,
      },
    });
  }

  async login(email, senha) {
    return await this.request.post('/api/login', {
      data: { email: email, password: senha },
    });
  }
}
''', 'javascript'),
F('api/ContaApi.js', '''
export class ContaApi {
  constructor(request) {
    this.request = request;
  }

  async consultar(token) {
    return await this.request.get('/api/banking/account', {
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async consultarSemToken() {
    return await this.request.get('/api/banking/account');
  }
}
''', 'javascript'),
F('features/api.feature', '''
# language: pt
@api
Funcionalidade: API da plataforma Testa aí QA
  Como QA
  Quero testar a API sem abrir navegador
  Para validar as regras de negócio diretamente

  Cenário: Cadastrar um usuário pela API
    Quando cadastro um novo usuário pela API
    Então a API responde com o status 201
    E a resposta traz a mensagem "Usuário cadastrado com sucesso. Agora faça login."

  Cenário: Não cadastrar o mesmo e-mail duas vezes
    Dado que cadastrei um novo usuário pela API
    Quando cadastro o mesmo usuário novamente pela API
    Então a API responde com o status 409
    E a resposta traz a mensagem "Já existe um usuário cadastrado com este e-mail."

  Cenário: Login pela API devolve um token
    Dado que cadastrei um novo usuário pela API
    Quando faço login pela API
    Então a API responde com o status 200
    E a resposta traz um token de acesso

  Cenário: Consultar a conta com token
    Dado que cadastrei um novo usuário pela API
    E faço login pela API
    Quando consulto a minha conta pela API
    Então a API responde com o status 200
    E o saldo da conta é 5000

  Cenário: Consultar a conta sem token
    Quando consulto a conta pela API sem token
    Então a API responde com o status 401
    E a resposta traz a mensagem "Token ausente, inválido ou expirado."
''', 'gherkin'),
F('steps/api.steps.js', '''
import { expect } from '@playwright/test';
import { Given, When, Then } from '../support/bdd.js';
import { UsuariosApi } from '../api/UsuariosApi.js';
import { ContaApi } from '../api/ContaApi.js';
import { gerarUsuario } from '../support/dados.js';

Given('que cadastrei um novo usuário pela API', async ({ request, ctx }) => {
  ctx.usuario = gerarUsuario();
  const usuariosApi = new UsuariosApi(request);
  const resposta = await usuariosApi.cadastrar(ctx.usuario);
  expect(resposta.status()).toBe(201);
});

When('cadastro um novo usuário pela API', async ({ request, ctx }) => {
  ctx.usuario = gerarUsuario();
  const usuariosApi = new UsuariosApi(request);
  ctx.resposta = await usuariosApi.cadastrar(ctx.usuario);
  ctx.corpo = await ctx.resposta.json();
});

When('cadastro o mesmo usuário novamente pela API', async ({ request, ctx }) => {
  const usuariosApi = new UsuariosApi(request);
  ctx.resposta = await usuariosApi.cadastrar(ctx.usuario);
  ctx.corpo = await ctx.resposta.json();
});

When('faço login pela API', async ({ request, ctx }) => {
  const usuariosApi = new UsuariosApi(request);
  ctx.resposta = await usuariosApi.login(ctx.usuario.email, ctx.usuario.senha);
  ctx.corpo = await ctx.resposta.json();
  ctx.token = ctx.corpo.accessToken;
});

When('consulto a minha conta pela API', async ({ request, ctx }) => {
  const contaApi = new ContaApi(request);
  ctx.resposta = await contaApi.consultar(ctx.token);
  ctx.corpo = await ctx.resposta.json();
});

When('consulto a conta pela API sem token', async ({ request, ctx }) => {
  const contaApi = new ContaApi(request);
  ctx.resposta = await contaApi.consultarSemToken();
  ctx.corpo = await ctx.resposta.json();
});

Then('a API responde com o status {int}', async ({ ctx }, status) => {
  expect(ctx.resposta.status()).toBe(status);
});

Then('a resposta traz a mensagem {string}', async ({ ctx }, mensagem) => {
  expect(ctx.corpo.message).toBe(mensagem);
});

Then('a resposta traz um token de acesso', async ({ ctx }) => {
  expect(ctx.corpo.accessToken).toBeTruthy();
});

Then('o saldo da conta é {int}', async ({ ctx }, saldo) => {
  expect(ctx.corpo.account.balance).toBe(saldo);
});
''', 'javascript'),
 ], 'Projeto completo da Aula 11 — academia-playwright (dia4-fim: 7 web + 5 API + 1 bônus @front-api)'),
]
def dump(p, d): p.write_text(json.dumps(d, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')

for n, sid, fname, proj, default, files, title in PROJ:
    if n == '05': default = 'usuarios/1 Criar usuario.bru'
    dump(D / fname, {'project_name': proj, 'default_file': default, 'files': files})
    p = D / ('aula-%s.json' % n)
    d = json.loads(p.read_text(encoding='utf-8'))
    s = next(x for x in d['sections'] if x['id'] == sid)
    s['blocks'] = [b for b in s['blocks'] if not (b.get('type') == 'ide')]
    s['blocks'].append({'type': 'ide', 'origin': 'aula' if n in ('09', '10', '11') else 'complemento', 'title': title, 'project_name': proj, 'files_src': 'data/' + fname, 'default_file': default})
    dump(p, d)
    print(n, sid, fname, len(files), 'arquivos')
