-- =========================================================
-- SHISHA STORE — Atualização 6: conformidade legal
-- Colar no Supabase → SQL Editor → New query → Run (pode repetir-se)
--  1) Com o botão de emergência ligado, a própria base de dados deixa de mostrar
--     as essências ao público (não só o site). Os produtos ocultos também ficam
--     privados. O painel (dono e equipa) continua a ver tudo. Nada é apagado.
--  2) Dados legais da empresa guardados na base de dados
--  3) Encomendas com mais de 2 anos apagadas sozinhas (prazo da Política de
--     privacidade); o IP codificado das opiniões também
-- =========================================================

-- 1) Leitura do catálogo
drop policy if exists "catalog_read" on public.catalog;
drop policy if exists catalog_read_publico on public.catalog;
drop policy if exists catalog_read_painel on public.catalog;
create policy catalog_read_publico on public.catalog for select to anon
  using ((cat <> 'essencias' or not exists (select 1 from public.settings s where s.id = 1 and s.store ->> 'ocultarEssencias' = 'true'))
    and coalesce(data ->> 'oculto', 'false') <> 'true');
create policy catalog_read_painel on public.catalog for select to authenticated
  using (public.papel() in ('dono', 'equipa'));

-- 2) Empresa (só preenche o que estiver vazio)
update public.settings set store = store
  || case when coalesce(store ->> 'empresa', '') = '' then '{"empresa":"Espirito Mourisco Unipessoal, Lda."}'::jsonb else '{}'::jsonb end
  || case when coalesce(store ->> 'nif', '') = '' then '{"nif":"508646812"}'::jsonb else '{}'::jsonb end
  || case when coalesce(store ->> 'sede', '') = '' then '{"sede":"Praceta João Villaret, 2A, Loja, 2620-149 Póvoa de Santo Adrião"}'::jsonb else '{}'::jsonb end
  || case when coalesce(store ->> 'capital', '') = '' then '{"capital":"130 000,00"}'::jsonb else '{}'::jsonb end
  || case when coalesce(store ->> 'conservatoria', '') = '' then '{"conservatoria":"Loures"}'::jsonb else '{}'::jsonb end
  || case when coalesce(store ->> 'email', '') = '' then '{"email":"shishastoreamadora@gmail.com"}'::jsonb else '{}'::jsonb end
where id = 1;

-- 3) Limpeza automática (todos os dias às 04:10)
create extension if not exists pg_cron;
create or replace function public.limpar_dados_antigos()
returns void language sql security definer set search_path = public as $$
  delete from public.orders where created_at < now() - interval '2 years';
  update public.reviews set ip_hash = null where ip_hash is not null and created_at < now() - interval '2 years';
$$;
revoke all on function public.limpar_dados_antigos() from public, anon, authenticated;
select cron.schedule('limpar-dados-antigos', '10 4 * * *', 'select public.limpar_dados_antigos()');
