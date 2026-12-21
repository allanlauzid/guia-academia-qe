import { expect } from '@playwright/test';
import { Given, When, Then } from '../support/bdd.js';
import { AulaPage } from '../pages/AulaPage.js';

Given('que abro o quiz da aula {string}', async ({ page }, aula) => {
  const aulaPage = new AulaPage(page);
  await page.goto(`/index.html#academy/${aula}`);
  await aulaPage.abrirParte('Quiz');
});

When('respondo {string}', async ({ page }, alternativa) => {
  const aulaPage = new AulaPage(page);
  await aulaPage.responderQuiz(alternativa);
});

Then('vejo a mensagem {string}', async ({ page }, mensagem) => {
  const aulaPage = new AulaPage(page);
  await expect(aulaPage.quiz.getByText(mensagem)).toBeVisible();
});
