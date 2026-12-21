import { expect } from '@playwright/test';
import { When, Then } from '../support/bdd.js';
import { InicioPage } from '../pages/InicioPage.js';

When('busco por {string}', async ({ page }, termo) => {
  const inicio = new InicioPage(page);
  await inicio.buscar(termo);
});

Then('vejo um resultado com {string}', async ({ page }, texto) => {
  const resultados = page.getByRole('listbox', { name: 'Resultados' });
  await expect(resultados.getByRole('option', { name: texto }).first()).toBeVisible();
});
