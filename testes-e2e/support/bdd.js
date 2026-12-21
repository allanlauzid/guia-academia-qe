import { createBdd } from 'playwright-bdd';

// Cria as palavras Given, When e Then que usamos nos arquivos de steps
export const { Given, When, Then } = createBdd();
