import { expect } from '@playwright/test';
import { Given, When, Then } from '../support/bdd.js';
import { AulaPage } from '../pages/AulaPage.js';

Given('que estou na seção {string} da aula {string}', async ({ page }, secao, aula) => {
  const aulaPage = new AulaPage(page);
  await aulaPage.acessarSecao(aula, secao);
});

When('marco a seção como estudada', async ({ page }) => {
  const aulaPage = new AulaPage(page);
  await aulaPage.botaoMarcarEstudada.click();
});

When('recarrego a página', async ({ page }) => {
  await page.reload();
});

Then('a seção continua marcada como estudada', async ({ page }) => {
  const aulaPage = new AulaPage(page);
  await expect(aulaPage.botaoSecaoEstudada).toBeVisible();
});

Then('vejo {string} na aula', async ({ page }, texto) => {
  await expect(page.getByRole('list', { name: texto })).toBeVisible();
});
