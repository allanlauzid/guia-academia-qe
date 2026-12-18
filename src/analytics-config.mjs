// Configuração da medição de acessos (veja docs/analytics.md).
// Os eventos vão para o Apps Script ligado à planilha da turma (tools/apps-script/analytics.gs), que os guarda numa planilha privada.
// Enquanto ANALYTICS_URL estiver vazio, nada é medido nem enviado.
export const ANALYTICS_URL = '';   // URL do app da Web (termina em /exec). É a mesma do ranking dos minigames, se o script for um só.

// Hash (SHA-256 de 'guia-qe-adm:' + código) do código que abre o #admin. Código atual: 000000.
// Só afasta curiosos: o painel também só recebe dados se o Apps Script reconhecer o mesmo código.
export const ADMIN_HASH = 'a573c70b081dfb19d132d4bf9b4d73516a2f013bae6a3f626f33bdb76593a78f';
export const ADMIN_SALT = 'guia-qe-adm:';

export const TZ = 'America/Fortaleza';
