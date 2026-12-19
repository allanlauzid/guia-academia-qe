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

PROJ = [
 ('05', 's13', 'aula-05-projeto.json', 'gorest-bruno-modelo', '1 Criar usuario.bru', A5, 'Modelo de collection do Bruno: criar, buscar, atualizar, apagar (GoRest)'),
 ('07', 's12', 'aula-07-projeto.json', 'agente-analista-modelo', 'agente.md', A7, 'Esqueleto do workspace do agente (sem a solução do desafio)'),
]
def dump(p, d): p.write_text(json.dumps(d, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')

for n, sid, fname, proj, default, files, title in PROJ:
    if n == '05': default = 'usuarios/1 Criar usuario.bru'
    dump(D / fname, {'project_name': proj, 'default_file': default, 'files': files})
    p = D / ('aula-%s.json' % n)
    d = json.loads(p.read_text(encoding='utf-8'))
    s = next(x for x in d['sections'] if x['id'] == sid)
    s['blocks'] = [b for b in s['blocks'] if not (b.get('type') == 'ide')]
    s['blocks'].append({'type': 'ide', 'origin': 'complemento', 'title': title, 'project_name': proj, 'files_src': 'data/' + fname, 'default_file': default})
    dump(p, d)
    print(n, sid, fname, len(files), 'arquivos')
