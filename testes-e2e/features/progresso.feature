# language: pt
@progresso
Funcionalidade: Progresso salvo no navegador
  Como aluno da academia
  Quero que as seções que estudei continuem marcadas
  Para não perder meu progresso quando fecho ou recarrego a página

  Cenário: Seção estudada continua marcada depois de recarregar a página
    Dado que estou na seção "s02" da aula "qe-aula-01"
    Quando marco a seção como estudada
    E recarrego a página
    Então a seção continua marcada como estudada
    E vejo "1 de 12 seções estudadas" na aula
