# Material dos alunos: regras de contribuição

1. **Autorização:** só entra material que quem compartilhou autorizou publicar, por escrito.
2. **Crédito:** o campo `shared_by` indica quem compartilhou. Se o autor for outra pessoa, isso fica registrado na descrição.
3. **Revisão antes de publicar:** sem nomes ou dados de clientes, sem dados pessoais, sem credenciais, sem material protegido (apostilas pagas, PDFs do ISTQB/BSTQB) e sem links privados.
4. **Separação:** material dos alunos fica só em `#acervo` (verde-petróleo) e nunca é misturado ao conteúdo das aulas ou do Guia QA.
5. **Formato:** entrada em `data/content-index.json` → `contributions` (`title`, `shared_by`, `category`, `lesson_id`, `description`, `tags`, `href`).
6. **Exportação em PDF:** desativada para este ambiente até haver material autorizado e uma regra de licença por item.

## Modo atual: aberto (09/12/2026)

Por decisão do mantenedor, o `#acervo` lê direto a planilha "Acervo Alunos (Academia QE)" e mostra **tudo** que está nela, sem revisão prévia. Isso substitui, por enquanto, as regras 1, 3 e 5 acima: o `data/content-index.json` não é usado para o material da planilha.

- A planilha precisa continuar compartilhada como "qualquer pessoa com o link" (leitura).
- Só links `http` e `https` viram botão. Outros esquemas (`javascript:`, `data:`) são descartados, porque a planilha aceita edição de terceiros.
- Linhas sem link válido são ignoradas, e links repetidos aparecem uma vez.
- Sem conexão, o site mostra a última cópia lida, guardada no navegador.
- Revisão futura: um script do Google Apps Script que avisa por e-mail e libera por aprovação (ainda não implementado).

