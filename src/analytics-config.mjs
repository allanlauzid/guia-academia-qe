// Configuração da medição de acessos (veja docs/analytics.md). A chave "anon" do Supabase é pública por natureza:
// ela só permite INSERIR eventos; ler os números exige o código do admin, conferido no servidor (supabase/setup.sql).
// Enquanto SUPABASE_URL e SUPABASE_KEY estiverem vazios, nada é medido nem enviado.
export const SUPABASE_URL = '';   // exemplo: https://abcdxyz.supabase.co
export const SUPABASE_KEY = '';   // chave "anon public" (Project Settings > API)

// Hash (SHA-256 de 'guia-qe-adm:' + código) do código que abre o #admin. Código atual: 000000.
// Só afasta curiosos: o painel também só devolve dados se o servidor reconhecer o mesmo código.
export const ADMIN_HASH = 'a573c70b081dfb19d132d4bf9b4d73516a2f013bae6a3f626f33bdb76593a78f';
export const ADMIN_SALT = 'guia-qe-adm:';

export const TZ = 'America/Fortaleza';
