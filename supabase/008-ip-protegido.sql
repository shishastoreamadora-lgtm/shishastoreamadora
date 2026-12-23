-- =========================================================
-- SHISHA STORE — Atualização 8: endereço IP mais protegido
-- Executado a 23/12/2026. Correr DEPOIS dos ficheiros 002 e 003 (e outra vez, se eles forem repetidos)
--  - O código do IP (anti-spam) passa a usar uma chave secreta aleatória,
--    criada e guardada só na base de dados
--  - Os códigos antigos são apagados já; os novos, ao fim de 2 dias
--  - Não toca em encomendas nem em opiniões: só na coluna ip_hash
-- =========================================================
create table if not exists public.segredos (nome text primary key, valor text not null);
alter table public.segredos enable row level security;
revoke all on public.segredos from public, anon, authenticated;
insert into public.segredos (nome, valor)
values ('ip', encode(extensions.gen_random_bytes(32), 'hex')) on conflict (nome) do nothing;

create or replace function public.ip_codigo(p_ip text)
returns text language sql stable security definer set search_path = public, extensions as $f$
  select encode(extensions.hmac(p_ip, valor, 'sha256'), 'hex') from public.segredos where nome = 'ip'
$f$;
revoke all on function public.ip_codigo(text) from public, anon, authenticated;

-- as duas funções anti-spam passam a usar a chave (o resto delas fica igual)
do $do$
declare f text; d text;
begin
  foreach f in array array['public.orders_before_insert()', 'public.reviews_before_insert()'] loop
    d := pg_get_functiondef(f::regprocedure);
    if d ~ 'md5\(v_ip' then
      execute regexp_replace(d, 'md5\(v_ip[^)]*\)', 'public.ip_codigo(v_ip)');
    elsif d !~ 'ip_codigo\(v_ip\)' then
      raise exception 'Função % inesperada: nada foi alterado', f;
    end if;
  end loop;
end $do$;

update public.orders  set ip_hash = null where ip_hash is not null;
update public.reviews set ip_hash = null where ip_hash is not null;

create extension if not exists pg_cron;
create or replace function public.limpar_ip()
returns void language sql security definer set search_path = public as $f$
  update public.orders  set ip_hash = null where ip_hash is not null and created_at < now() - interval '2 days';
  update public.reviews set ip_hash = null where ip_hash is not null and created_at < now() - interval '2 days';
$f$;
revoke all on function public.limpar_ip() from public, anon, authenticated;
select cron.schedule('limpar-ip', '20 4 * * *', 'select public.limpar_ip()');
