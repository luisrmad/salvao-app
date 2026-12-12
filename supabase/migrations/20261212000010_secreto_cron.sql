-- La función tasa-bcv valida el secreto de pg_cron contra el Vault de la base,
-- así no hace falta copiar la clave a mano en los secretos de las Edge Functions.
-- Solo service_role (la propia función) puede preguntar.
create or replace function public.cron_secreto_valido(p_secreto text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(length(p_secreto) >= 32, false)
     and exists (
       select 1 from vault.decrypted_secrets
       where name = 'cron_secret' and decrypted_secret = p_secreto
     );
$$;
revoke execute on function public.cron_secreto_valido(text) from public, anon, authenticated;
grant execute on function public.cron_secreto_valido(text) to service_role;

-- Crea los dos secretos del Vault si faltan (la URL se pasa como parámetro).
-- Uso, una sola vez por proyecto:
--   select public.preparar_secretos_cron('https://<ref>.supabase.co');
create or replace function public.preparar_secretos_cron(p_project_url text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from vault.secrets where name = 'project_url') then
    perform vault.create_secret(p_project_url, 'project_url');
  end if;
  if not exists (select 1 from vault.secrets where name = 'cron_secret') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'cron_secret');
  end if;
end;
$$;
revoke execute on function public.preparar_secretos_cron(text) from public, anon, authenticated;
