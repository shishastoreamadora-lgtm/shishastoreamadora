-- =========================================================
-- SHISHA STORE — Atualização 6: conformidade legal
-- Colar no Supabase → SQL Editor → New query → Run (pode repetir-se)
--  1) Com o botão de emergência ligado, a própria base de dados deixa de mostrar
--     as essências ao público (não só o site). Os produtos ocultos também ficam
--     privados. O painel (dono e equipa) continua a ver tudo. Nada é apagado.
--  2) Dados legais da empresa guardados na base de dados
--  Executado a 23/12/2026.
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
