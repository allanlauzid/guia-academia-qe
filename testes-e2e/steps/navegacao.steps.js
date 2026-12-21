import { expect } from '@playwright/test';
import { Given, When, Then } from '../support/bdd.js';
import { InicioPage } from '../pages/InicioPage.js';
import { AulaPage } from '../pages/AulaPage.js';

Given('que acesso o guia', async ({ page }) => {
  const inicio = new InicioPage(page);
  await inicio.acessar();
});

When('abro {string} no menu', async ({ page }, item) => {
  const inicio = new InicioPage(page);
  await inicio.abrirNoMenu(item);
});

When('abro a aula {string}', async ({ page }, aula) => {
  await page.getByRole('link', { name: aula }).click();
});

Then('vejo o título da aula {string}', async ({ page }, titulo) => {
  const aula = new AulaPage(page);
  await expect(aula.titulo).toHaveText(titulo);
});
