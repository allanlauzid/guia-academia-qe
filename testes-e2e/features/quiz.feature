# language: pt
@quiz
Funcionalidade: Quiz da aula
  Como aluno da academia
  Quero responder o quiz da aula
  Para saber na hora se acertei ou errei

  Contexto:
    Dado que abro o quiz da aula "qe-aula-01"

  Esquema do Cenário: Responder a primeira pergunta do quiz
    Quando respondo "<alternativa>"
    Então vejo a mensagem "<mensagem>"

    Exemplos:
      | alternativa | mensagem           |
      | Falso       | Acertou!           |
      | Verdadeiro  | Não foi dessa vez. |
