# language: pt
@navegacao
Funcionalidade: Chegar ao caderno de uma aula
  Como aluno da academia
  Quero abrir uma aula a partir da página inicial
  Para estudar o conteúdo do dia

  Cenário: Abrir a Aula 01 pelo menu da Academia
    Dado que acesso o guia
    Quando abro "Academia QE" no menu
    E abro a aula "Aula 01 · Fundamentos de testes"
    Então vejo o título da aula "Fundamentos de testes"
