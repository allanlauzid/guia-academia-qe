export class InicioPage {
  constructor(page) {
    this.page = page;
    // O menu lateral do computador tem o nome "Navegação principal"
    this.menu = page.getByRole('navigation', { name: 'Navegação principal' });
    this.botaoBuscar = page.getByRole('button', { name: 'Buscar conceitos, aulas, módulos…' });
  }

  async acessar() {
    await this.page.goto('/index.html#home');
  }

  async abrirNoMenu(item) {
    await this.menu.getByRole('link', { name: item }).click();
  }

  async buscar(termo) {
    await this.botaoBuscar.click();
    await this.page.getByRole('combobox', { name: 'Buscar' }).fill(termo);
  }
}
