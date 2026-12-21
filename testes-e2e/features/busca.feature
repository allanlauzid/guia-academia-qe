# language: pt
@busca
Funcionalidade: Busca global
  Como aluno da academia
  Quero buscar um conceito
  Para achar rápido onde ele foi explicado

  Cenário: Buscar um conceito das aulas
    Dado que acesso o guia
    Quando busco por "pirâmide de testes"
    Então vejo um resultado com "Pirâmide de testes"
