#!/usr/bin/env python3
"""Grava o campo `quiz` nas aulas 1 a 7 (data/aula-NN.json). Rode: python3 tools/gen_quiz.py
Origem de cada item: 'tela' (visto no Kahoot), 'fala' (dito em aula), 'gabarito' (tabela do caderno).
Tudo que eu completei e não apareceu em aula leva `inv: true` (enunciado) ou `inv` na alternativa: o site mostra * vermelho."""
import json, pathlib
D = pathlib.Path(__file__).resolve().parent.parent / 'data'

def opts(lst):
    out = []
    for s in lst:
        ok = inv = False
        while s[:1] in '+*':
            ok = ok or s[0] == '+'; inv = inv or s[0] == '*'; s = s[1:]
        o = {'t': s}
        if ok: o['ok'] = True
        if inv: o['inv'] = True
        out.append(o)
    return out

def mc(q, lst, why, src, inv=False):
    d = {'q': q, 'opts': opts(lst), 'why': why, 'src': src}
    if inv: d['inv'] = True
    return d

def tf(q, ans, why, src, inv=False):
    return mc(q, ['+Verdadeiro' if ans else 'Verdadeiro', 'Falso' if ans else '+Falso'], why, src, inv)

Q = {}

Q['01'] = ('Kahoot da Aula 1 (10 perguntas, com o texto que apareceu na tela).', [
 tf('Sobre a definição de testes de software: é a maneira de avaliar a qualidade e eliminar todos os defeitos do sistema.', False, 'Teste mostra a presença de defeitos, mas não elimina todos nem prova que o sistema está livre deles.', 'tela'),
 tf('O QA é responsável por realizar alterações no documento funcional quando ajustes forem necessários.', False, 'O QA aponta falhas e desvios; quem corrige o documento é o time funcional. O QA ajusta só os próprios artefatos (evidências, caderno de teste, scripts).', 'tela'),
 mc('Quais são as principais atividades do QA referente aos testes?', ['Planejar, executar, reportar e corrigir os defeitos encontrados', 'Apenas executar', '+Planejar, executar, reportar e gerenciar os defeitos', 'Executar e gerenciar os defeitos'], 'O QA planeja, executa, reporta e gerencia; quem corrige o defeito é o dev.', 'tela'),
 tf('Encontrar defeitos é importante para diminuição do custo do projeto.', True, 'Quanto mais tarde o defeito aparece, mais caro é corrigir.', 'tela'),
 mc('É o artefato que comprova o teste realizado, evidenciando o sucesso ou o erro do teste executado:', ['Caso de teste', '+Evidência de Testes', 'Cenário de Testes', 'Plano de Testes do projeto'], 'A evidência registra o resultado do teste executado.', 'tela'),
 mc('Quantos são os princípios de testes?', ['3', '8', '6', '+7'], 'A aula apresentou 7 princípios.', 'tela'),
 tf('Um dos princípios de testes é garantir que não existem defeitos no sistema.', False, 'Os princípios dizem o contrário: o teste não garante ausência de defeitos.', 'tela'),
 tf('Testar tudo (todas as combinações de entradas e pré-condições) não é viável.', True, 'Teste exaustivo é impossível; por isso priorizamos por risco.', 'tela'),
 mc('Encontramos na base da pirâmide de testes:', ['Testes de API', 'Testes de Interface', '+Testes Unitários', 'Testes de Integração'], 'A base da pirâmide são os testes unitários: muitos, rápidos e baratos.', 'tela'),
 mc('É um caso comum de cobertura de testes de integração:', ['+Comunicação com bancos de dados', 'Gerar massa de dados', 'Validação de tela', 'Abertura de defeitos'], 'Integração verifica a comunicação entre módulos e sistemas, como o banco de dados.', 'tela'),
])

Q['02'] = ('Quiz da Aula 2 (reconstruído pela fala; a transcrição desta aula não traz as telas).', [
 tf('Só é possível realizar o teste de regressão de forma automatizada.', False, 'Dá para fazer regressão de forma manual; a automação ajuda, mas não é obrigatória.', 'fala'),
 mc('São tipos de testes não funcionais:', ['*Teste de aceitação', '*Teste positivo e teste negativo', '+Teste de carga e teste de estresse', '*Teste de regressão e teste de fumaça'], 'A pegadinha era o teste de aceitação, que é funcional. Carga e estresse são não funcionais.', 'fala', True),
 mc('Qual tipo de teste valida que o software está de acordo com os critérios estabelecidos pelo usuário?', ['Teste sanitário', 'Teste mutante', 'Teste de integração', '+Teste de aceitação'], 'O de aceitação fica no topo, perto da entrega final.', 'fala'),
 tf('Testes unitários garantem a correta integração e comunicação entre os diferentes componentes, sistemas e módulos.', False, 'Unitário é a base da pirâmide. Quem verifica a comunicação entre módulos é o teste de integração.', 'fala'),
 mc('Verificar conformidade como capacidade, tempo de resposta, processamento e consumo de recursos são características de:', ['Teste unitário', 'Teste exploratório', 'Teste de integração contínua', '+Teste de performance'], 'Capacidade, tempo de resposta e consumo de recursos são medidas de performance.', 'fala'),
 mc('Qual é a finalidade do teste exploratório?', ['Testar os requisitos do sistema', '+Explorar o sistema sem depender de um requisito formal', '*Medir o tempo de resposta sob carga', '*Validar a entrega final com o usuário'], 'No exploratório não há requisito formal a seguir: exploramos o sistema para achar o que o requisito não cobre.', 'fala', True),
])

Q['03'] = ('Os dois Kahoots da Aula 3: papel do QA, risco e gerenciamento de testes.', [
 tf('O analista de QA é o único responsável pela qualidade.', False, 'Qualidade é de todos; o QA dissemina a importância dela.', 'gabarito'),
 tf('O QA deve colaborar ativamente com devs e partes interessadas para esclarecer requisitos.', True, 'Ele garante que o dev entendeu o que vai entregar e como será testado.', 'gabarito'),
 mc('Princípios e Habilidades do QA', ['Auto-organização, Melhoria contínua e Reativo', 'Entregar Valor ao Cliente, Flexível e desorganizado', '+Auto-organização, Melhoria contínua, interação', 'Prestativo, Corajoso, Flexível e Reativo'], 'Ser reativo ou desorganizado não combina com o papel.', 'tela'),
 tf('O analista de QA é responsável por encontrar bugs.', False, 'Gerou debate: o QA também acha bugs, mas o papel é garantir a qualidade. Limitar o QA a "achar bug" é o erro.', 'gabarito'),
 mc('QA e PO, juntos, são responsáveis por:', ['+Levantamento de requisitos e Priorização de cenários', 'Definição de Escopo e Automação', 'Automação e Priorização de cenários', 'Levantamento de requisitos e Execução de teste'], 'O PO não automatiza nem executa teste; o QA conhece as regras e ajuda a priorizar.', 'tela'),
 mc('QA e dev são responsáveis por:', ['Análise de defeitos', 'Cultura ágil', 'Uso de ferramentas de KPI', '+Todas as opções'], 'Análise de defeitos, cultura ágil e KPIs são trabalho conjunto.', 'gabarito'),
 mc('Em qual momento o risco deve ser avaliado?', ['Planejamento e Desenvolvimento', 'Desenvolvimento e Testes', 'Testes e Delivery', '+Todas as etapas'], 'Não existe fase específica: planejamento, desenvolvimento, teste e entrega.', 'tela'),
 mc('Qual atividade não faz parte do gerenciamento de testes?', ['Planejamento', 'Preparação do ambiente e dos dados', 'Execução', '+Desenvolvimento'], 'Planejar, preparar e executar fazem parte; desenvolver, não.', 'gabarito'),
 mc('Parte fundamental do gerenciamento de testes:', ['+Documentar e manter o plano de teste (escopo, abordagem, recursos)', 'Definir requisitos de hardware e licenças de software do ambiente', 'Desenvolver recursos', 'Fazer análise de mercado'], 'O plano de teste documenta escopo, abordagem e recursos.', 'gabarito'),
 tf('Na fase de planejamento são executados os casos de teste.', False, 'A execução vem depois do planejamento.', 'gabarito'),
 mc('São atividades da etapa de Especificação:', ['+Elaborar/Revisar casos de testes / Revisar BDDs', 'Preparar o Ambiente de Teste', 'Estratégia de Teste / Plano de Teste do projeto inteiro', 'Execução do UAT'], 'Preparar ambiente é da execução; UAT é o fim do fluxo; estratégia vem antes.', 'tela'),
 tf('Todo defeito será encontrado.', False, 'Teste exaustivo é impossível; sempre pode escapar algo.', 'gabarito'),
 tf('Erro é o impacto visível do defeito com o software em uso.', False, 'Isso é a falha. Erro é a ação humana que introduz o defeito.', 'gabarito'),
])

Q['04'] = ('Os dois Kahoots da Aula 4: API, REST, HTTP e o que o QA valida.', [
 mc('Qual a função de uma API?', ['API descreve o front end com seus objetos e layout', '+API é a ponte de comunicação entre dois sistemas, serviços ou base de dados', 'API é uma interface para escrita de regras funcionais', 'É responsável pela geração de ordens em sistemas'], 'A API conecta sistemas; não descreve o front-end, não é interface de regras nem gera ordens.', 'tela'),
 mc('Assinale a resposta CORRETA em relação ao REST e o SOAP:', ['Ambos são protocolos que definem a comunicação entre sistemas', 'O desempenho da comunicação REST e SOAP é idêntico', 'O REST suporta apenas XML, enquanto o SOAP aceita todos os conteúdos', '+SOAP suporta apenas XML para retornos, enquanto o REST aceita vários tipos'], 'REST é arquitetura (não protocolo) e o desempenho não é igual.', 'tela'),
 mc('API que funciona por acordo entre empresas, com acesso controlado, é uma API:', ['*Pública, aberta a qualquer desenvolvedor', '*Privada', '+De parceiros', '*Composta'], 'A privada não é disponibilizada a ninguém de fora; a de parceiros tem acesso controlado.', 'gabarito', True),
 tf('API é uma rotina de ações realizadas pelos softwares integrados.', True, 'As ações são processar, limpar e entregar dados a quem consome. A turma sugeriu "serviços" no lugar de "ações".', 'gabarito'),
 mc('Assinale a resposta CORRETA sobre APIs síncronas:', ['Não bloqueiam o processo e são mais complexas', '+Mais simples, bloqueiam o processo e de operação rápida', 'Executam várias chamadas por request e em serviços como o Kafka', 'São APIs consideradas ágeis, mais complexas, utilizadas em operações longas'], 'Não bloquear e operar em segundo plano é característica da assíncrona.', 'tela'),
 mc('Ao fazer uma validação de resultado esperado num cenário de API, o que devemos considerar num teste?', ['+O tempo de resposta do servidor, o response body, o Status Code.', 'O tamanho em KB do payload recebido, o HTTP code recebido.', 'O HTTP code recebido, o payload recebido.', 'O payload recebido.'], 'Era a alternativa mais completa; payload e status sozinhos são só parte dela. A turma achou que deveria ser escolha única.', 'tela'),
 mc('Sobre os códigos HTTP 200 e 201, eles representam qual tipo de retorno?', ['+200 - sucesso; 201 - sucesso na criação de um registro', '200 - sucesso na criação de um registro; 201 - sucesso genérico', '200 - sucesso genérico; 201 - sucesso genérico para métodos PUT', '201 - erro na criação de registro; 200 - sucesso'], '200 é sucesso; 201 é sucesso na criação.', 'tela'),
 mc('Que parte do endpoint indica o dado manipulado?', ['Protocolo de comunicação (http ou https)', 'Domínio', 'Versão', '+O recurso com o identificador'], 'Protocolo, domínio e versão não apontam o dado; o recurso com o identificador, sim.', 'gabarito'),
 mc('Qual código HTTP indica estrutura de requisição inválida?', ['*200', '*401', '+400', '*404'], 'O exemplo foi um endereço com estado no lugar de cidade: 400.', 'gabarito', True),
 tf('A estrutura de response de uma API é sempre igual à estrutura de request?', False, 'O response não tem método nem URI.', 'tela'),
 mc('Sobre POST, PUT e PATCH, assinale a correta:', ['*POST remove, PUT cria e PATCH lê', '*PUT apenas lê dados', 'POST é o método padrão de atualização completa e PUT só consulta registros', '+POST cria; PUT atualiza e pode criar se não existir; PATCH atualiza parte'], 'POST cria; PUT atualiza (e cria se não existir); PATCH atualiza só parte do recurso.', 'gabarito', True),
 mc('Com base no protocolo HTTP, assinale a alternativa CORRETA que corresponde ao retorno 401:', ['Requisição bem-sucedida, com o recurso criado no servidor', 'O recurso solicitado não foi encontrado', '+A requisição falhou por falta de autenticação válida', 'O servidor encontrou um erro interno inesperado'], '401 é falta de autenticação válida; recurso não encontrado é 404; erro interno é 500.', 'tela'),
 tf('É correto validar apenas o código HTTP numa resposta de API.', False, 'O status pode ser 200 com o conteúdo errado.', 'gabarito'),
])

Q['05'] = ('O Kahoot da Aula 5 (API, parte 3): Bruno e Swagger.', [
 mc('É possível conectar a collection a um repositório Git no Bruno?', ['Não suporta Git', 'Só se o repositório for local', 'Só funciona com repositórios hospedados no GitHub ou no GitLab', '+Sim, basta o Git instalado e um repositório válido'], 'Vale qualquer repositório Git. O instrutor corrigiu: só não funciona com SVN.', 'gabarito'),
 mc('Qual a principal funcionalidade do Swagger?', ['Fazer chamadas diretas aos servidores de produção', '+Documentar e descrever APIs REST', 'Criar bancos de dados', 'Gerar logs de erro'], 'Ele até executa chamadas, mas o foco é documentar e descrever.', 'gabarito'),
 mc('O que é um contrato de API no contexto do Swagger?', ['Um termo legal entre duas partes', 'Uma lista de servidores e ambientes disponíveis para a equipe usar', '+Uma especificação que define como a API deve ser usada', 'Um protocolo de segurança exclusivo'], 'O contrato é a especificação de como usar a API.', 'tela'),
 tf('É possível exportar uma requisição em vários formatos de cURL pelo Bruno.', True, 'Generate Code: curl, httpie, wget e várias linguagens.', 'gabarito'),
 mc('Para que serve um Environment no Bruno?', ['Para armazenar diferentes versões do código da API', '+Para salvar variáveis que mudam conforme o ambiente (ex: URL, tokens)', 'Para limitar o número de requisições enviadas', 'Para executar requisições apenas no modo offline'], 'Environment guarda variáveis por ambiente, como URL e token.', 'tela'),
 tf('É impossível executar uma collection com várias requisições no Bruno.', False, 'O Runner executa a collection inteira. A palavra "impossível" derrubou parte da turma.', 'gabarito'),
])

Q['06'] = ('Atividade da Aula 6: pode ou não pode colar no assistente de IA aprovado?', [
 mc('US LOJA-142 (material interno do projeto)', ['+Pode', 'Não (LGPD)', 'Não (segredo)'], 'Material interno de trabalho é permitido no assistente aprovado.', 'gabarito'),
 mc('Log com e-mail e CPF de cliente real', ['Pode', '+Não (LGPD)', 'Não (segredo)'], 'Contém dados pessoais reais protegidos pela LGPD.', 'gabarito'),
 mc('Token de acesso da API de HML', ['Pode', 'Não (LGPD)', '+Não (segredo)'], 'Segredo dá acesso a sistema, mesmo em homologação.', 'gabarito'),
 mc('Massa sintética (cliente.qa01@loja-exemplo.test)', ['+Pode', 'Não (LGPD)', 'Não (segredo)'], 'Dado fictício gerado a partir das regras, sem pessoa real.', 'gabarito'),
 mc('Print da tela de checkout de HML com dados fictícios', ['+Pode', 'Não (LGPD)', 'Não (segredo)'], 'Sem dado real nem segredo exposto, no assistente aprovado.', 'gabarito'),
 mc('Planilha dos clientes que usaram o cupom', ['Pode', '+Não (LGPD)', 'Não (segredo)'], 'Lista de clientes reais contém dados pessoais.', 'gabarito'),
 mc('String de conexão do banco de HML', ['Pode', 'Não (LGPD)', '+Não (segredo)'], 'Credencial e endereço sensível de acesso ao banco.', 'gabarito'),
 mc('Arquivo checkout.spec.ts do projeto', ['+Pode', 'Não (LGPD)', 'Não (segredo)'], 'Script de automação sem segredos pode entrar no assistente aprovado.', 'gabarito'),
])

PWA = ['+Prompt único', 'Workflow', 'Agente']
Q['07'] = ('Kahoot da Aula 7 (revisão da Aula 6) e mini-exercício "Prompt, workflow ou agente?".', [
 mc('O que é alucinação?', ['Resposta cortada ao atingir o limite máximo de tokens do modelo', '+Resposta plausível e confiante, mas falsa', 'Erro de digitação de quem pergunta', 'Resposta que demora para chegar'], 'O modelo responde com segurança algo que não é verdade.', 'tela'),
 mc('Para que serve um delimitador, como <us>...</us>?', ['Deixar o prompt mais curto', 'Esconder os dados pessoais do usuário do modelo', '+Separar a instrução do material', 'Aumentar a temperatura'], 'O delimitador separa a instrução do material colado.', 'tela'),
 mc('Na prática, um LLM funciona como...', ['Um compilador de linguagem natural', 'Um banco de dados com todas as respostas já escritas por humanos', 'Um buscador que consulta a internet', '+Um autocompletar gigante que prevê o próximo token'], 'O modelo prevê o próximo token, um de cada vez.', 'tela'),
 mc('O que é um token?', ['+Um pedaço de texto: palavra, parte de palavra, número ou símbolo', 'Sempre uma palavra inteira', 'Uma linha inteira do prompt', 'A senha de acesso à API do modelo'], 'Tokens são os pedaços em que o texto é dividido; o custo e o limite contam em tokens.', 'tela'),
 mc('Numa conversa nova, a janela de contexto começa...', ['*Com o histórico de todas as conversas anteriores', '+Vazia: o modelo não lembra de outras conversas', '*Com os dados do usuário já carregados', '*Com as instruções da empresa'], 'Conversa nova começa com janela vazia; o modelo só vê o que está nela.', 'fala', True),
 mc('O que é prompt injection?', ['*Colocar muitos exemplos no prompt', '*Pedir ao modelo para ser mais criativo', '+Instrução escondida num material (PDF, log, página) que tenta mudar o que a IA faz', '*Enviar o prompt por uma API'], 'Texto externo com instruções ocultas pode desviar o modelo: trate o material como dado, não como ordem.', 'fala', True),
 mc('Resumir em 5 linhas a US que o PO mandou.', ['+Prompt único', 'Workflow', 'Agente'], 'Tarefa pontual, simples, resolvida em uma chamada.', 'gabarito'),
 mc('Para toda US nova: cenários → Gherkin → checklist, sempre nessa ordem.', ['Prompt único', '+Workflow', 'Agente'], 'Sequência fixa e repetitiva definida previamente.', 'gabarito'),
 mc('Gerar Gherkin de uma US, conferir se todo critério tem cenário e completar o que faltar.', ['Prompt único', 'Workflow', '+Agente'], 'Envolve laço de conferência e decisão dinâmica conforme o que faltar.', 'gabarito'),
 mc('Traduzir para português as mensagens de erro da API.', ['+Prompt único', 'Workflow', 'Agente'], 'Transformação direta em uma etapa.', 'gabarito'),
 mc('Revisar 30 casos de teste antigos e propor quais apagar.', ['Prompt único', 'Workflow', '+Agente, com aprovação humana'], 'Análise dinâmica com ação destrutiva: deletar nunca fica sem aprovação humana.', 'gabarito'),
 mc('Gerar 50 clientes sintéticos num CSV de colunas fixas.', ['Prompt único', '+Workflow', 'Agente'], 'Etapas previsíveis com estrutura imutável de colunas.', 'gabarito'),
])

Q['09'] = ('Quiz da Aula 9 (não houve Kahoot ao vivo; perguntas montadas a partir dos slides, dúvidas e erros depurados em aula).', [
 mc('Qual é a ordem de preferência de locators recomendada na aula para ficar mais próximo do que o usuário vê?', ['*locator CSS → getByTestId → getByText → getByLabel → getByRole', '*getByTestId → getByRole → getByPlaceholder → locator CSS → getByText', '+getByRole → getByLabel → getByText → getByTestId → locator CSS', '*getByText → getByRole → getByLabel → locator CSS → getByTestId'], 'Comece pelo 1º degrau (getByRole) e só desça quando o de cima não resolver.', 'gabarito', True),
 mc('Por que o Playwright falha quando um locator encontra 2 ou mais elementos na tela?', ['+Pelo strict mode: o locator precisa apontar para 1 só elemento', '*Porque o Playwright aceita apenas seletores CSS que usem #id da página', '*Porque o navegador está rodando em modo headless neste momento', '*Porque falta a extensão Cucumber instalada no VS Code do aluno'], 'Na automação, todo locator precisa ser único; com vários botões, refina-se com { name }.', 'fala', True),
 mc('Qual é a diferença entre .env.example e .env no projeto?', ['*Os dois sobem ao GitHub, mas só o .env guarda a senha real', '*Só o .env sobe para o GitHub; o .env.example fica no .gitignore', '*Os dois são gerados sozinhos pelo comando npx bddgen', '+O .env.example sobe como modelo sem segredos; o .env fica local'], 'Senha nunca vai para o código nem para o GitHub: o .env fica no .gitignore.', 'gabarito', True),
 mc('Qual é a causa mais provável de Error: locator.fill: value: expected string, got undefined no login?', ['*O botão Entrar mudou de nome na página de login', '+O .env não existe, virou .env.txt ou a variável tem nome errado', '*O modo headless desativa a leitura das variáveis de ambiente', '*O Playwright precisa da flag --headed para conseguir ler o .env'], 'Destacado no Checkpoint 1: quando process.env retorna undefined, fill() acusa expected string, got undefined.', 'gabarito', True),
 tf('O bloco Contexto: em uma feature executa apenas antes do primeiro cenário do arquivo.', False, 'O Contexto: roda antes de cada cenário e também antes de cada linha da tabela Exemplos: do Esquema do Cenário.', 'gabarito', True),
 mc('Quantos testes independentes o Esquema do Cenário executa quando a tabela Exemplos: tem 3 linhas de dados?', ['+3 testes independentes, um para cada linha de dados da tabela', '*1 teste único que junta as três linhas da tabela de dados', '*2 testes, um positivo e um negativo, repetidos pelo Contexto', '*6 testes, porque cada linha roda duas vezes seguidas no terminal'], 'Cada linha da tabela Exemplos: gera uma execução própria precedida pelo Contexto:.', 'gabarito', True),
 tf('Nos testes de login inválido, o resultado esperado no terminal é 3 passed, pois a mensagem de erro esperada aparece na tela.', True, 'Testes negativos passam (ficam verdes) quando o sistema reage como esperado, mostrando a mensagem de erro; falhar seria sinal de defeito.', 'fala', True),
 mc("Por que Then('vejo a mensagem {string}') foi movido para steps/comum.steps.js?", ['*Porque o Playwright só lê steps que estejam em comum.steps.js', '*Porque o login.steps.js aceita no máximo dois steps por arquivo de teste', '*Porque getByText só funciona dentro do arquivo comum.steps.js', '+Porque validar mensagem visível é um passo genérico e reutilizável'], 'Steps comuns a múltiplas funcionalidades ficam centralizados em comum.steps.js (sem duplicar em login.steps.js).', 'fala', True),
 mc('No Page Object Model (pages/LoginPage.js), por que os locators no constructor não levam await?', ['*Porque o Playwright desativa operações assíncronas dentro de classes', '*Porque o constructor já coloca await sozinho em todas as linhas', '+Porque o locator é só uma receita; a busca ocorre ao usar fill()', '*Porque getByLabel é um comando síncrono que já clica no campo sozinho'], 'Declarar um locator no constructor apenas guarda a receita; o await vai nos métodos assíncronos.', 'gabarito', True),
 mc("Ao mover await page.goto('/') para LoginPage.acessar(), o que causa ReferenceError: page is not defined?", ['*Faltou importar page de @playwright/test no topo da classe', "*Faltou trocar goto('/') pela URL completa do ambiente de teste", '*Faltou rodar npx bddgen antes de executar o npm test de novo', "+Faltou this.page.goto('/'): a página fica guardada na classe"], 'Dentro de métodos da classe, a referência guardada no construtor deve ser chamada com this.page.', 'fala', True),
])

Q['10'] = ('Quiz da Aula 10 (não houve Kahoot ao vivo; perguntas montadas a partir dos slides, perguntas de sala e erros depurados).', [
 mc('No padrão Page Object Model reforçado na aula, onde deve ficar o expect()?', ['*Dentro do constructor da classe da página da aplicação', '*Dentro dos métodos de ação da classe da página', '+No arquivo de steps (geralmente no passo Então)', '*Diretamente nas linhas da feature escrita em Gherkin'], 'A regra de ouro é: a página faz as ações e entrega o locator; o step confere com expect().', 'tela', True),
 mc('Qual asserção confere o texto digitado dentro de um campo input ou textarea?', ['+toHaveValue(\'valor esperado\')', '*toHaveText(\'valor esperado\')', '*toContainText(\'valor esperado\')', '*toBeChecked(\'valor esperado\')'], 'toHaveText() e toContainText() leem texto renderizado; para valor digitado em input/textarea usa-se toHaveValue().', 'tela', True),
 mc('Por que o campo Nome em CadastroPage.js precisou de { exact: true } no getByLabel?', ['*Porque getByLabel só funciona quando recebe o objeto exact no final', '*Porque o campo Nome fica dentro de um modal oculto na tela', '*Porque o Playwright ignora letras maiúsculas sem essa opção', '+Porque getByLabel(\'Nome\') casa com Nome e Sobrenome (2 campos)'], 'Sem { exact: true }, o Playwright acusa strict mode violation por encontrar Nome e Sobrenome.', 'tela', True),
 mc('Qual é o papel da mochila de contexto (ctx) configurada em support/bdd.js?', ['*Salvar o e-mail e a senha do usuário cadastrado dentro do .env', '+Transportar dados entre steps do mesmo cenário, começando vazia', '*Manter o mesmo usuário salvo entre todos os cenários da suíte', '*Substituir o arquivo package.json na hora de rodar o bddgen'], 'A fixture ctx vive apenas durante um cenário: o step Quando grava ctx.usuario e o step Então lê de lá.', 'tela', True),
 tf('Em um cenário negativo (como cadastro sem aceitar os termos), o teste deve terminar failed (vermelho) para provar que o sistema bloqueou o envio.', False, 'Cenário negativo bem validado termina passed (verde): ele comprova que a aplicação bloqueia a ação e exibe a mensagem esperada.', 'fala', True),
 mc('Qual combinação liga corretamente cada tipo de campo do formulário à ação do Playwright?', ['*Texto: check() · Radio/checkbox: selectOption() · Lista: fill()', '*Texto: fill() · Radio/checkbox: selectOption() · Lista: check()', '+Texto: fill() · Radio/checkbox: check() · Lista: selectOption()', '*Texto: click() · Radio/checkbox: fill() · Lista: toBeChecked()'], 'fill() preenche texto, check() marca radio/checkbox e selectOption() escolhe opção em lista suspensa.', 'tela', True),
 mc('No Ritual Quebra e Conserta, o que indica a linha "at ..\\steps\\cadastro.steps.js:31" no erro?', ['+O stack trace com o arquivo exato e a linha onde a falha ocorreu', '*A quantidade de milissegundos que o Playwright aguardou no teste', '*O comando que fecha o servidor local do relatório HTML no terminal', '*O número total de cenários executados naquela rodada da suíte'], 'O stack trace aponta exatamente o arquivo e a linha da falha, facilitando o diagnóstico junto de Expected × Received.', 'tela', True),
 mc('Por que rodar npx playwright test direto após criar um cenário novo pode retornar "no tests found"?', ['*Porque o Playwright bloqueia execuções que não usam --headed no terminal', '*Porque o .gitignore impede o Playwright de ler a pasta features do projeto', '*Porque a tag precisa ficar dentro do arquivo support/dados.js do cenário', '+Porque pula o npx bddgen, que gera .features-gen/'], 'O script npm test executa bddgen && playwright test em sequência; rodar só playwright test pula a geração dos specs.', 'fala', True),
 tf('O arquivo .gitignore deve subir para o GitHub; o que fica de fora do repositório são os arquivos e pastas listados dentro dele (como .env e node_modules/).', True, 'Versionar o .gitignore garante que toda a equipe mantenha .env, node_modules/ e relatórios fora do repositório.', 'fala', True),
 mc('Para que serve a opção -u no comando git push -u origin main?', ['*Apagar o histórico antigo de commits antes de enviar o código novo', '+Vincular a branch local à remota (upstream)', '*Ignorar automaticamente o arquivo .env e a pasta node_modules local', '*Listar todos os commits do repositório em uma linha cada no terminal'], '-u (--set-upstream) associa a branch local à branch remota origin/main; nos envios seguintes basta rodar git push.', 'fala', True),
])

Q['11'] = ('Quiz da Aula 11 (não houve Kahoot ao vivo; perguntas montadas a partir dos slides, dúvidas e depurações da aula).', [
 mc('Qual fixture nativa do Playwright dispara chamadas HTTP sem abrir navegador?', ['*page, abrindo uma aba oculta no Chromium', '+request, funcionando como cliente HTTP no teste', '*ctx, criada dentro do arquivo support/dados.js', '*browser, disparando chamadas via DevTools local'], 'A fixture request funciona como um cliente de API dentro do teste e não abre janela de navegador.', 'tela', True),
 mc('Qual status HTTP a plataforma devolve ao tentar cadastrar um e-mail que já existe?', ['*201 Created, confirmando a nova conta', '*401 Unauthorized, pedindo novo token', '+409 Conflict, indicando e-mail já cadastrado', '*429 Too Many Requests, bloqueando o IP'], '409 indica conflito (recurso já existente); 201 é criação, 401 falta de token e 429 excesso de tentativas.', 'tela', True),
 mc('Na analogia "Token = Crachá", como api/ContaApi.js envia o token na rota protegida?', ['+No cabeçalho Authorization: Bearer ${token}', '*No corpo JSON junto do campo password', '*Na URL da rota depois de um ponto de interrogação', '*Dentro do arquivo .env.example na raiz'], 'Rotas protegidas esperam headers: { Authorization: `Bearer ${token}` }; sem isso, devolvem 401.', 'tela', True),
 mc('Por que "Então a API responde com o status 201" não leva aspas em volta de 201?', ['*Porque o Gherkin proíbe aspas em frases de API', '*Porque 201 é uma variável lida do arquivo .env', '*Porque o Playwright converte texto em número sozinho', '+Porque o step usa o parâmetro {int} (inteiro)'], 'No playwright-bdd, {string} exige aspas duplas e {int} captura números inteiros sem aspas.', 'fala', True),
 tf('Testes de API rodados com --debug abrem o navegador Chromium passo a passo da mesma forma que os testes de tela.', False, 'Como os testes de API usam request (sem page), --debug não abre navegador; use npm run report para inspecionar os detalhes.', 'fala', True),
 mc('Por que expect(ctx.corpo.accessToken).toBeTruthy() é usado para validar o token do login?', ['*Porque o token devolvido é sempre a palavra true', '+Porque confirma valor preenchido sem fixar texto', '*Porque salva o token direto no arquivo .env', '*Porque força o teste a esperar 10 segundos na tela'], 'O token muda a cada login; toBeTruthy() garante que veio preenchido (não null, undefined, vazio ou false).', 'fala', True),
 mc('Sem data-testid, qual locator substitui o frágil .nth(2) num card com botão Acessar?', ['*page.locator("div > button").nth(2) fixo', '*page.getByText("Acessar").first() sem filtro', '+page.locator(".module-card", { hasText }).getByRole(...)', '*page.waitForTimeout(5000) antes do clique'], 'Filtrar o card pai pela classe + texto com hasText e encadear getByRole evita quebrar se a ordem dos cards mudar.', 'fala', True),
 mc('Ao rodar vários logins seguidos e receber HTTP 429, qual é a atitude correta?', ['*Trocar todos os locators da classe LoginPage', '*Adicionar waitForTimeout(30000) em cada step', '*Apagar a pasta node_modules e rodar npm install', '+Ler a mensagem, aguardar e filtrar com --grep'], 'O site limita 8 logins seguidos por IP (depois 1 a cada 15 s); 429 não é bug no seu código.', 'tela', True),
 tf('A classe api/UsuariosApi.js dispara as requisições e devolve a resposta; as verificações com expect() ficam nos arquivos de steps.', True, 'Vale a mesma separação do Page Object: a classe de API chama e o step confere.', 'tela', True),
 mc('Por que waitForTimeout() é considerado uma má prática nos testes com Playwright?', ['*Porque o Playwright bloqueia sua execução no Node.js', '+Porque trava tempo fixo mesmo com a tela pronta', '*Porque apaga automaticamente a pasta .features-gen/', '*Porque impede o envio do cabeçalho Authorization'], 'O Playwright já tem auto-wait em ações e asserções; esperas fixas desperdiçam tempo e tornam a suíte lenta.', 'tela', True),
])

def main():
    for n, (intro, items) in Q.items():
        p = D / ('aula-%s.json' % n)
        d = json.loads(p.read_text(encoding='utf-8'))
        for i, it in enumerate(items, 1):
            it['id'] = 'q%02d' % i
            assert sum(1 for o in it['opts'] if o.get('ok')) == 1, (n, i, it['q'])
        d['quiz'] = {'intro': intro, 'items': items}
        p.write_text(json.dumps(d, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')
        inv = sum(1 for it in items if it.get('inv') or any(o.get('inv') for o in it['opts']))
        print('aula', n, len(items), 'itens;', inv, 'com asterisco')

if __name__ == '__main__':
    main()
