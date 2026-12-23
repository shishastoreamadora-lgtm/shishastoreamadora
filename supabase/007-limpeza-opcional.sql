-- SHISHA STORE — OPCIONAL, AINDA NÃO EXECUTADO
-- Apaga para sempre as encomendas com mais de 2 anos (prazo da Política de privacidade).
-- Só correr depois de o dono confirmar com o contabilista quanto tempo tem de as guardar.

-- Limpeza automática (todos os dias às 04:10)
create extension if not exists pg_cron;
create or replace function public.limpar_dados_antigos()
returns void language sql security definer set search_path = public as $$
  delete from public.orders where created_at < now() - interval '2 years';
  update public.reviews set ip_hash = null where ip_hash is not null and created_at < now() - interval '2 years';
$$;
revoke all on function public.limpar_dados_antigos() from public, anon, authenticated;
select cron.schedule('limpar-dados-antigos', '10 4 * * *', 'select public.limpar_dados_antigos()');
