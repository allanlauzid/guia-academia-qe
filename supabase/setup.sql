-- Guia Academia QE: analytics no Supabase.
-- Cole este arquivo inteiro em Supabase > SQL Editor > New query > Run. Pode rodar de novo sem perder dados.
--
-- O que ele cria:
--   analytics_events   um registro por evento (só-inserção: o público grava, ninguém lê)
--   analytics_config   guarda o hash do código do #admin
--   analytics_dashboard(código, fuso)        devolve todos os números do painel
--   analytics_clicks(código, página, fuso)   devolve o mapa de cliques de uma página
-- O público (chave "anon") só consegue INSERIR eventos. Ler exige o código do admin, que é conferido aqui no servidor.

------------------------------------------------------------------------------------------------
-- 1. Eventos
------------------------------------------------------------------------------------------------
create table if not exists public.analytics_events (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  vid         text not null check (char_length(vid) between 8 and 64),   -- visitante anônimo (sorteado no navegador)
  sid         text not null check (char_length(sid) between 8 and 64),   -- sessão
  ev          text not null check (char_length(ev) between 1 and 24),    -- tipo do evento
  path        text check (char_length(path) <= 160),                     -- rota do app, por exemplo academy/qe-aula-03/s2
  who         text check (char_length(who) <= 32),                       -- só se a pessoa abriu um link ?u=nome
  country     text check (char_length(country) <= 2),                    -- país vindo do cabeçalho da rede; o IP nunca é guardado
  p           jsonb not null default '{}'::jsonb check (pg_column_size(p) < 4096)
);

create index if not exists analytics_events_created_idx on public.analytics_events (created_at);
create index if not exists analytics_events_ev_idx      on public.analytics_events (ev, created_at);
create index if not exists analytics_events_vid_idx     on public.analytics_events (vid, created_at);
create index if not exists analytics_events_pg_idx      on public.analytics_events ((p ->> 'pg')) where ev in ('hb', 'leave');

alter table public.analytics_events enable row level security;

drop policy if exists "publico so insere" on public.analytics_events;
create policy "publico so insere" on public.analytics_events for insert to anon, authenticated with check (true);

revoke all on public.analytics_events from anon, authenticated;
grant insert on public.analytics_events to anon, authenticated;

-- A hora e o país são do servidor: o navegador não consegue falsificar.
create or replace function public.analytics_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare h json;
begin
  begin h := current_setting('request.headers', true)::json; exception when others then h := null; end;
  new.created_at := now();
  new.country := nullif(upper(left(coalesce(h ->> 'cf-ipcountry', ''), 2)), '');
  if new.country in ('XX', 'T1') then new.country := null; end if;
  return new;
end $$;

drop trigger if exists analytics_before_insert on public.analytics_events;
create trigger analytics_before_insert before insert on public.analytics_events
  for each row execute function public.analytics_before_insert();

------------------------------------------------------------------------------------------------
-- 2. Código do admin (guardado só como hash)
------------------------------------------------------------------------------------------------
create table if not exists public.analytics_config (key text primary key, value text not null);
alter table public.analytics_config enable row level security;
revoke all on public.analytics_config from anon, authenticated;

-- Código atual: 000000. Para trocar: rode  select public.analytics_set_code('novo codigo');  e depois
-- atualize ADMIN_HASH em src/analytics-config.mjs com o valor que a função devolve.
create or replace function public.analytics_set_code(p_code text) returns text
language plpgsql security definer set search_path = public as $$
declare v text := encode(sha256(convert_to('guia-qe-adm:' || p_code, 'utf8')), 'hex');
begin
  insert into analytics_config (key, value) values ('admin_hash', v)
  on conflict (key) do update set value = excluded.value;
  return v;
end $$;
revoke all on function public.analytics_set_code(text) from public, anon, authenticated;

insert into public.analytics_config (key, value)
values ('admin_hash', 'a573c70b081dfb19d132d4bf9b4d73516a2f013bae6a3f626f33bdb76593a78f')   -- 000000
on conflict (key) do nothing;

create or replace function public.analytics_check(p_code text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if encode(sha256(convert_to('guia-qe-adm:' || coalesce(p_code, ''), 'utf8')), 'hex')
     is distinct from (select value from analytics_config where key = 'admin_hash') then
    raise exception 'forbidden' using errcode = '42501';
  end if;
end $$;
revoke all on function public.analytics_check(text) from public, anon, authenticated;

------------------------------------------------------------------------------------------------
-- 3. Apoio (privado)
------------------------------------------------------------------------------------------------
-- Uma linha por visualização de página, com o tempo ativo e a rolagem máxima (os batimentos e o "leave" repetem o mesmo pg).
create or replace view public.analytics_pga as
  select p ->> 'pg'                         as pg,
         min(sid)                           as sid,
         min(vid)                           as vid,
         min(who)                           as who,
         min(path)                          as path,
         min(created_at)                    as t,
         max(coalesce((p ->> 'act')::numeric, 0)) as act,
         max(coalesce((p ->> 'sc')::numeric, 0))  as sc
  from public.analytics_events
  where ev in ('hb', 'leave') and p ? 'pg'
  group by p ->> 'pg';
revoke all on public.analytics_pga from public, anon, authenticated;

-- Distribuição de um campo: quantos eventos de cada valor (top 8).
create or replace function public.analytics_dist(p_ev text, p_key text, p_days int, p_limit int default 8) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]'::jsonb)
  from (
    select coalesce(case when p_key = '@country' then country else p ->> p_key end, '?') as k, count(*) as n
    from analytics_events
    where ev = p_ev and created_at >= now() - make_interval(days => p_days)
    group by 1 order by n desc limit p_limit
  ) t
$$;
revoke all on function public.analytics_dist(text, text, int, int) from public, anon, authenticated;

------------------------------------------------------------------------------------------------
-- 4. Painel
------------------------------------------------------------------------------------------------
create or replace function public.analytics_dashboard(p_code text, p_tz text default 'America/Fortaleza') returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_today date := (now() at time zone p_tz)::date;
  v_from  timestamptz := ((v_today - 59)::timestamp at time zone p_tz);
  r jsonb := '{}'::jsonb;
begin
  perform analytics_check(p_code);
  r := r || jsonb_build_object('today', v_today::text, 'generated', now(), 'tz', p_tz);

  -- online agora (últimos 5 min)
  r := r || jsonb_build_object('online', (select count(distinct vid) from analytics_events
            where created_at > now() - interval '5 minutes' and ev in ('pv', 'hb', 'leave', 'click')));

  -- 60 dias: visitas, visitantes, sessões e tempo ativo
  r := r || jsonb_build_object('daily', coalesce((
    with days as (select generate_series(v_today - 59, v_today, interval '1 day')::date as d),
    pv as (select (created_at at time zone p_tz)::date as d, count(*) n, count(distinct vid) v, count(distinct sid) s
           from analytics_events where ev = 'pv' and created_at >= v_from group by 1),
    ac as (select (t at time zone p_tz)::date as d, sum(act) / 1000.0 as s, count(*) as n
           from analytics_pga where t >= v_from group by 1)
    select jsonb_agg(jsonb_build_object('d', days.d, 'pv', coalesce(pv.n, 0), 'v', coalesce(pv.v, 0), 's', coalesce(pv.s, 0),
                                        'act', round(coalesce(ac.s, 0)), 'pages', coalesce(ac.n, 0)) order by days.d)
    from days left join pv on pv.d = days.d left join ac on ac.d = days.d), '[]'::jsonb));

  -- por hora: hoje e ontem
  r := r || jsonb_build_object('hourly', jsonb_build_object(
    'today', (select jsonb_agg(coalesce(x.n, 0) order by g.h) from generate_series(0, 23) g(h)
              left join (select extract(hour from created_at at time zone p_tz)::int hh, count(*) n from analytics_events
                         where ev = 'pv' and (created_at at time zone p_tz)::date = v_today group by 1) x on x.hh = g.h),
    'yesterday', (select jsonb_agg(coalesce(x.n, 0) order by g.h) from generate_series(0, 23) g(h)
              left join (select extract(hour from created_at at time zone p_tz)::int hh, count(*) n from analytics_events
                         where ev = 'pv' and (created_at at time zone p_tz)::date = v_today - 1 group by 1) x on x.hh = g.h)));

  -- novos x recorrentes (hoje e ontem), por visitante
  r := r || jsonb_build_object('newret', (
    select jsonb_build_object(
      'today_new', count(distinct vid) filter (where (created_at at time zone p_tz)::date = v_today and p ->> 'n' = '1'),
      'today_ret', count(distinct vid) filter (where (created_at at time zone p_tz)::date = v_today and coalesce(p ->> 'n', '1') <> '1'),
      'yday_new',  count(distinct vid) filter (where (created_at at time zone p_tz)::date = v_today - 1 and p ->> 'n' = '1'),
      'yday_ret',  count(distinct vid) filter (where (created_at at time zone p_tz)::date = v_today - 1 and coalesce(p ->> 'n', '1') <> '1'))
    from analytics_events where ev = 'session' and created_at >= v_from));

  -- janelas de 7 e 30 dias (visitantes únicos não se somam dia a dia, por isso vêm calculados aqui)
  r := r || jsonb_build_object('win', (
    select jsonb_build_object(
      'v7',  count(distinct vid) filter (where ld > v_today - 7),  'v7p',  count(distinct vid) filter (where ld between v_today - 13 and v_today - 7),
      's7',  count(distinct sid) filter (where ld > v_today - 7),  's7p',  count(distinct sid) filter (where ld between v_today - 13 and v_today - 7),
      'v30', count(distinct vid) filter (where ld > v_today - 30), 'v30p', count(distinct vid) filter (where ld between v_today - 59 and v_today - 30),
      's30', count(distinct sid) filter (where ld > v_today - 30), 's30p', count(distinct sid) filter (where ld between v_today - 59 and v_today - 30))
    from (select vid, sid, (created_at at time zone p_tz)::date ld from analytics_events where ev = 'pv' and created_at >= v_from) t));

  -- histórico completo
  r := r || jsonb_build_object('total', (
    select jsonb_build_object('pv', count(*) filter (where ev = 'pv'), 'v', count(distinct vid), 's', count(distinct sid),
                              'first', min(created_at), 'days', count(distinct (created_at at time zone p_tz)::date))
    from analytics_events));
  r := r || jsonb_build_object('monthly', coalesce((
    select jsonb_agg(jsonb_build_object('m', to_char(m, 'YYYY-MM'), 'pv', pv, 'v', v, 's', s) order by m)
    from (select date_trunc('month', created_at at time zone p_tz) m, count(*) pv, count(distinct vid) v, count(distinct sid) s
          from analytics_events where ev = 'pv' group by 1) t), '[]'::jsonb));

  -- quando acessam (90 dias): dia da semana x hora
  r := r || jsonb_build_object('heat', coalesce((
    select jsonb_agg(jsonb_build_array(dw, hh, n))
    from (select extract(dow from created_at at time zone p_tz)::int dw, extract(hour from created_at at time zone p_tz)::int hh, count(*) n
          from analytics_events where ev = 'pv' and created_at >= now() - interval '90 days' group by 1, 2) t), '[]'::jsonb));

  -- páginas mais vistas (30 dias)
  r := r || jsonb_build_object('pages', coalesce((
    select jsonb_agg(jsonb_build_object('path', path, 'views', views, 'uniq', uniq, 'act', act, 'sc', sc) order by views desc)
    from (select e.path, count(*) views, count(distinct e.vid) uniq,
                 round(avg(g.act) / 1000.0) act, round(avg(g.sc)) sc
          from analytics_events e left join analytics_pga g on g.pg = e.p ->> 'pg'
          where e.ev = 'pv' and e.created_at >= now() - interval '30 days'
          group by e.path order by views desc limit 30) t), '[]'::jsonb));

  -- buscas (30 dias)
  r := r || jsonb_build_object('searches', coalesce((
    select jsonb_agg(jsonb_build_object('q', q, 'n', n, 'avg', avg_n, 'zero', zero) order by n desc)
    from (select lower(p ->> 'q') q, count(*) n, round(avg((p ->> 'n')::numeric), 1) avg_n,
                 count(*) filter (where (p ->> 'n')::numeric = 0) zero
          from analytics_events where ev = 'search' and created_at >= now() - interval '30 days' and length(coalesce(p ->> 'q', '')) > 1
          group by 1 order by n desc limit 20) t), '[]'::jsonb));
  r := r || jsonb_build_object('search_zero', coalesce((
    select jsonb_agg(jsonb_build_object('q', q, 'n', n) order by n desc)
    from (select lower(p ->> 'q') q, count(*) n from analytics_events
          where ev = 'search' and created_at >= now() - interval '30 days' and (p ->> 'n')::numeric = 0 and length(coalesce(p ->> 'q', '')) > 1
          group by 1 order by n desc limit 12) t), '[]'::jsonb));

  -- sessões: origem, aparelho, tela, idioma, versão, país, rede
  r := r || jsonb_build_object(
    'ref',   analytics_dist('session', 'ref', 30),
    'utm',   analytics_dist('session', 'utm', 30),
    'kind',  analytics_dist('session', 'kind', 30),
    'os',    analytics_dist('session', 'os', 30),
    'br',    analytics_dist('session', 'br', 30),
    'vp',    analytics_dist('session', 'vp', 30),
    'theme', analytics_dist('session', 'theme', 30),
    'pwa',   analytics_dist('session', 'pwa', 30),
    'net',   analytics_dist('session', 'net', 30),
    'lang',  analytics_dist('session', 'lang', 30),
    'tzs',   analytics_dist('session', 'tz', 30),
    'ver',   analytics_dist('session', 'v', 30),
    'nav',   analytics_dist('session', 'nav', 30),
    'country', analytics_dist('session', '@country', 30),
    'rm',    analytics_dist('session', 'rm', 30),
    'out',   analytics_dist('out', 'h', 30, 10),
    'dl',    analytics_dist('dl', 'f', 30, 10));

  -- retorno
  r := r || jsonb_build_object('retention', (
    with vd as (select vid, count(distinct (created_at at time zone p_tz)::date) days from analytics_events
                where ev = 'pv' and created_at >= now() - interval '30 days' group by vid),
    pvd as (select distinct vid, (created_at at time zone p_tz)::date d from analytics_events where ev = 'pv'),
    fst as (select vid, min(d) fd from pvd group by vid),
    coh as (select f.vid, f.fd, exists(select 1 from pvd x where x.vid = f.vid and x.d > f.fd and x.d <= f.fd + 7) back
            from fst f where f.fd between v_today - 60 and v_today - 7)
    select jsonb_build_object(
      'd1', (select count(*) from vd where days = 1), 'd2', (select count(*) from vd where days = 2),
      'd3_5', (select count(*) from vd where days between 3 and 5), 'd6p', (select count(*) from vd where days >= 6),
      'cohort', (select count(*) from coh), 'back7', (select count(*) from coh where back))));

  -- ações
  r := r || jsonb_build_object('copy', coalesce((
    select jsonb_agg(jsonb_build_object('path', path, 'n', n, 'code', code) order by n desc)
    from (select path, count(*) n, count(*) filter (where p ->> 'code' = '1') code from analytics_events
          where ev = 'copy' and created_at >= now() - interval '30 days' group by path order by n desc limit 10) t), '[]'::jsonb));
  r := r || jsonb_build_object('counts', (
    select jsonb_build_object('print', count(*) filter (where ev = 'print'), 'sel', count(*) filter (where ev = 'sel'),
                              'copy', count(*) filter (where ev = 'copy'), 'spick', count(*) filter (where ev = 'spick'),
                              'search', count(*) filter (where ev = 'search'), 'click', count(*) filter (where ev = 'click'),
                              'install', count(*) filter (where ev = 'pwa' and p ->> 'k' = 'installed'))
    from analytics_events where created_at >= now() - interval '30 days'));

  -- cliques que não funcionam
  r := r || jsonb_build_object('rage', coalesce((
    select jsonb_agg(jsonb_build_object('path', path, 't', t, 'n', n) order by n desc)
    from (select path, p ->> 't' t, count(*) n from analytics_events where ev = 'rage' and created_at >= now() - interval '30 days'
          group by 1, 2 order by n desc limit 10) x), '[]'::jsonb));
  r := r || jsonb_build_object('dead', coalesce((
    select jsonb_agg(jsonb_build_object('path', path, 't', t, 'n', n) order by n desc)
    from (select path, p ->> 't' t, count(*) n from analytics_events where ev = 'dead' and created_at >= now() - interval '30 days'
          group by 1, 2 order by n desc limit 10) x), '[]'::jsonb));

  -- progresso da turma: última foto de cada visitante. Vetor por aula: [estudadas, seções, conceitos, total, respondidas, certas, total de questões]
  r := r || jsonb_build_object('progress', (
    with last as (select distinct on (vid) vid, p from analytics_events where ev = 'progress' order by vid, created_at desc),
    rows as (select e.key as l, (e.value ->> 0)::numeric st, (e.value ->> 1)::numeric sec, (e.value ->> 2)::numeric co, (e.value ->> 3)::numeric cot,
                    (e.value ->> 4)::numeric an, (e.value ->> 5)::numeric ok, (e.value ->> 6)::numeric qt
             from last cross join lateral jsonb_each(coalesce(last.p -> 'L', '{}'::jsonb)) e)
    select jsonb_build_object(
      'people', (select count(*) from last),
      'lessons', coalesce((select jsonb_agg(jsonb_build_object('l', l, 'active', active, 'sec', sec_pct, 'con', con_pct, 'acc', acc) order by l)
        from (select l, count(*) filter (where st > 0 or co > 0 or an > 0) active,
                     round(100 * avg(st / nullif(sec, 0)) filter (where st > 0 or co > 0 or an > 0)) sec_pct,
                     round(100 * avg(co / nullif(cot, 0)) filter (where st > 0 or co > 0 or an > 0)) con_pct,
                     round(100 * sum(ok) / nullif(sum(an), 0)) acc
              from rows group by l) t), '[]'::jsonb))));

  -- qualidade
  r := r || jsonb_build_object('errors', coalesce((
    select jsonb_agg(jsonb_build_object('m', m, 'n', n, 'v', v, 'last', last_at, 'path', path) order by n desc)
    from (select p ->> 'm' m, count(*) n, count(distinct vid) v, max(created_at at time zone p_tz) last_at, max(path) path
          from analytics_events where ev = 'err' and created_at >= now() - interval '30 days'
          group by 1 order by n desc limit 10) t), '[]'::jsonb));
  r := r || jsonb_build_object('vitals', (
    select jsonb_build_object('n', count(*),
      'lcp', percentile_cont(0.75) within group (order by (p ->> 'lcp')::numeric) filter (where p ? 'lcp'),
      'fcp', percentile_cont(0.75) within group (order by (p ->> 'fcp')::numeric) filter (where p ? 'fcp'),
      'cls', percentile_cont(0.75) within group (order by (p ->> 'cls')::numeric) filter (where p ? 'cls'),
      'inp', percentile_cont(0.75) within group (order by (p ->> 'inp')::numeric) filter (where p ? 'inp'),
      'ttfb', percentile_cont(0.75) within group (order by (p ->> 'ttfb')::numeric) filter (where p ? 'ttfb'))
    from analytics_events where ev = 'vitals' and created_at >= now() - interval '30 days'));
  r := r || jsonb_build_object('notfound', coalesce((
    select jsonb_agg(jsonb_build_object('path', path, 'n', n) order by n desc)
    from (select path, count(*) n from analytics_events where ev = 'nf' and created_at >= now() - interval '30 days'
          group by path order by n desc limit 8) t), '[]'::jsonb));
  r := r || jsonb_build_object('offline', (
    select jsonb_build_object('events', count(*) filter (where p ->> 'on' = '0'), 'people', count(distinct vid) filter (where p ->> 'on' = '0'))
    from analytics_events where ev = 'net' and created_at >= now() - interval '30 days'));

  -- tentativas no #admin
  r := r || jsonb_build_object('admin', (
    select jsonb_build_object('open', count(*) filter (where ev = 'adm_open'), 'fail', count(*) filter (where ev = 'adm_fail'),
      'recent', coalesce(jsonb_agg(jsonb_build_object('t', created_at at time zone p_tz, 'ev', ev, 'c', country, 'k', p ->> 'k') order by created_at desc)
                         filter (where rn <= 10), '[]'::jsonb))
    from (select *, row_number() over (order by created_at desc) rn from analytics_events
          where ev in ('adm_open', 'adm_fail') and created_at >= now() - interval '30 days') t));

  -- pessoas identificadas por link ?u=nome
  r := r || jsonb_build_object('who', coalesce((
    select jsonb_agg(jsonb_build_object('who', who, 'sessions', s, 'pv', pv, 'act', act, 'last', last_at, 'first', first_at) order by last_at desc)
    from (select e.who, count(distinct e.sid) s, count(*) filter (where e.ev = 'pv') pv,
                 coalesce((select round(sum(g.act) / 1000.0) from analytics_pga g where g.who = e.who and g.t >= now() - interval '30 days'), 0) act,
                 max(e.created_at at time zone p_tz) last_at, min(e.created_at at time zone p_tz) first_at
          from analytics_events e where e.who is not null and e.created_at >= now() - interval '30 days'
          group by e.who order by max(e.created_at) desc limit 60) t), '[]'::jsonb));

  return r;
end $$;
revoke all on function public.analytics_dashboard(text, text) from public;
grant execute on function public.analytics_dashboard(text, text) to anon, authenticated;

------------------------------------------------------------------------------------------------
-- 5. Mapa de cliques de uma página (grade de 20 colunas x 40 linhas; x em % da largura, y em % da altura da página)
------------------------------------------------------------------------------------------------
create or replace function public.analytics_clicks(p_code text, p_path text, p_tz text default 'America/Fortaleza') returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform analytics_check(p_code);
  return jsonb_build_object(
    'path', p_path,
    'total', (select count(*) from analytics_events where ev = 'click' and path = p_path),
    'grid', coalesce((select jsonb_agg(jsonb_build_array(gx, gy, n))
      from (select least(19, greatest(0, floor((p ->> 'x')::numeric / 5)))::int gx,
                   least(39, greatest(0, floor((p ->> 'y')::numeric / 2.5)))::int gy, count(*) n
            from analytics_events where ev = 'click' and path = p_path and p ? 'x' and p ? 'y' group by 1, 2) t), '[]'::jsonb),
    'targets', coalesce((select jsonb_agg(jsonb_build_object('t', t, 'n', n) order by n desc)
      from (select p ->> 't' t, count(*) n from analytics_events where ev = 'click' and path = p_path
            group by 1 order by n desc limit 12) x), '[]'::jsonb));
end $$;
revoke all on function public.analytics_clicks(text, text, text) from public;
grant execute on function public.analytics_clicks(text, text, text) to anon, authenticated;
