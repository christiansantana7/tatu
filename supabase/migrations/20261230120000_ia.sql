-- A IA do Tatu. So a funcao "pesquisa" mexe aqui: RLS ligado e sem nenhuma regra, entao ninguem de fora le nem escreve.
create table public.pessoas (codigo text primary key check (codigo ~ '^\S{8,200}$'), nome text not null unique check (nome <> ''));
create table public.limites (id int primary key default 1 check (id = 1), dia_total_usd numeric not null default 20 check (dia_total_usd >= 0), dia_pessoa_usd numeric not null default 2 check (dia_pessoa_usd >= 0), pesquisa_usd numeric not null default 1 check (pesquisa_usd > 0));
create table public.gastos (dia date not null, pessoa text not null, usd numeric not null default 0, primary key (dia, pessoa));
create table public.reservas (id uuid primary key default gen_random_uuid(), pessoa text not null, usd numeric not null, vale_ate timestamptz not null);
create table public.pesquisas (chave text primary key, dados jsonb not null, em timestamptz not null default now());
insert into public.limites (id) values (1);
comment on table public.pessoas is 'Quem pode usar a IA: o codigo do convite e um nome diferente para cada pessoa. Apagar a linha corta o acesso na hora.';
comment on table public.limites is 'Limites em dolar. O dia vira a meia-noite UTC.';

alter table public.pessoas enable row level security; alter table public.limites enable row level security; alter table public.gastos enable row level security; alter table public.reservas enable row level security; alter table public.pesquisas enable row level security;
revoke all on public.pessoas, public.limites, public.gastos, public.reservas, public.pesquisas from anon, authenticated;
grant select, insert, update, delete on public.pessoas, public.limites, public.gastos, public.reservas, public.pesquisas to service_role;

create function public.ia_quem(p_codigo text) returns text language sql stable set search_path = '' as $$ select nome from public.pessoas where codigo = p_codigo $$;
create function public.ia_guardada(p_chave text) returns jsonb language sql stable set search_path = '' as $$ select dados from public.pesquisas where chave = p_chave $$;
create function public.ia_guarda(p_chave text, p_dados jsonb) returns void language sql set search_path = '' as $$
  delete from public.pesquisas where em < now() - interval '7 days';
  insert into public.pesquisas (chave, dados) values (p_chave, p_dados) on conflict (chave) do update set dados = excluded.dados, em = now();
$$;
-- Reserva antes de comecar, um de cada vez: varias pesquisas juntas nao passam do teto. Devolve null se nao cabe.
create function public.ia_reserva(p_pessoa text, p_valor numeric) returns jsonb language plpgsql set search_path = '' as $$
declare l public.limites; hoje date := (now() at time zone 'utc')::date; total numeric; dela numeric; novo uuid;
begin
  perform pg_advisory_xact_lock(7082026); delete from public.reservas where vale_ate < now(); select * into strict l from public.limites where id = 1;
  select coalesce(sum(usd), 0), coalesce(sum(usd) filter (where pessoa = p_pessoa), 0) into total, dela
    from (select pessoa, usd from public.gastos where dia = hoje union all select pessoa, usd from public.reservas) x;
  if total + p_valor > l.dia_total_usd or dela + p_valor > l.dia_pessoa_usd then return null; end if;
  insert into public.reservas (pessoa, usd, vale_ate) values (p_pessoa, p_valor, now() + interval '5 minutes') returning id into novo;
  return jsonb_build_object('id', novo, 'teto', l.pesquisa_usd);
end $$;
create function public.ia_soma(p_id uuid, p_pessoa text, p_usd numeric) returns void language plpgsql set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(7082026);
  insert into public.gastos as g (dia, pessoa, usd) values ((now() at time zone 'utc')::date, p_pessoa, p_usd) on conflict (dia, pessoa) do update set usd = g.usd + excluded.usd;
  update public.reservas set usd = greatest(0, usd - p_usd) where id = p_id;
end $$;
create function public.ia_solta(p_id uuid) returns void language sql set search_path = '' as $$ delete from public.reservas where id = p_id $$;

revoke execute on function public.ia_quem(text), public.ia_guardada(text), public.ia_guarda(text, jsonb), public.ia_reserva(text, numeric), public.ia_soma(uuid, text, numeric), public.ia_solta(uuid) from public, anon, authenticated;
grant execute on function public.ia_quem(text), public.ia_guardada(text), public.ia_guarda(text, jsonb), public.ia_reserva(text, numeric), public.ia_soma(uuid, text, numeric), public.ia_solta(uuid) to service_role;
