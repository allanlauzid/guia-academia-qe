import { defineConfig } from '@playwright/test';
import { defineBddConfig } from 'playwright-bdd';

// Onde estão as features (Gherkin) e os steps (JavaScript)
const testDir = defineBddConfig({
  features: 'features/**/*.feature',
  steps: ['steps/**/*.js', 'support/**/*.js'],
  language: 'pt',
});

export default defineConfig({
  testDir,
  workers: 2,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  // No GitHub Actions (CI), tenta de novo uma vez antes de reprovar
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never', noCopyPrompt: true }]],
  use: {
    // O site testado é a cópia local desta pasta, e não o site publicado
    baseURL: 'http://127.0.0.1:4173',
    actionTimeout: 20_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  // Complemento (não visto em aula): sobe o site local antes dos testes e desliga no fim.
  // ".." é a pasta do site, um nível acima de testes-e2e. "-c-1" desliga o cache do servidor.
  webServer: {
    command: 'npx http-server .. -p 4173 -a 127.0.0.1 -c-1 --silent',
    url: 'http://127.0.0.1:4173/index.html',
    reuseExistingServer: !process.env.CI,
  },
});
