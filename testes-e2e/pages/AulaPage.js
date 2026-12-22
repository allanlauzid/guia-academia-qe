export class AulaPage {
  constructor(page) {
    this.page = page;
    this.titulo = page.getByRole('heading', { level: 1 });
    this.botaoMarcarEstudada = page.getByRole('button', { name: 'Marcar seção como estudada' });
    this.botaoSecaoEstudada = page.getByRole('button', { name: 'Seção estudada' });
    this.quiz = page.getByRole('region', { name: 'Quiz' });
  }

  async acessarSecao(aula, secao) {
    await this.page.goto(`/index.html#academy/${aula}/${secao}`);
  }

  async abrirParte(parte) {
    await this.page.getByRole('navigation', { name: 'Partes da aula' }).getByRole('link', { name: parte }).click();
  }

  async responderQuiz(alternativa) {
    await this.quiz.getByRole('button', { name: alternativa }).click();
  }
}
