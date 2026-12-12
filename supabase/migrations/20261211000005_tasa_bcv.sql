-- =====================================================================
-- Guardar la tasa BCV (desde la función programada o a mano por un admin)
-- =====================================================================

-- Rechaza saltos absurdos (más de 30% contra la tasa anterior) para que un
-- error al leer la página del BCV no ponga precios locos en la app.
create or replace function public.guardar_tasa_bcv(p_fecha date, p_valor numeric, p_fuente text)
returns public.tasas_bcv
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_anterior numeric;
  v_tasa public.tasas_bcv;
begin
  if p_valor is null or p_valor <= 0 then
    perform public._error('Tasa no válida.');
  end if;
  if p_fecha > public.hoy_caracas() + 7 or p_fecha < public.hoy_caracas() - 30 then
    perform public._error('Fecha de la tasa fuera de rango.');
  end if;
  select valor into v_anterior from public.tasas_bcv where fecha < p_fecha order by fecha desc limit 1;
  if v_anterior is not null and abs(p_valor - v_anterior) / v_anterior > 0.30 then
    perform public._error(format('La tasa %s se aleja más de 30%% de la anterior (%s). Revísala y cárgala a mano.', p_valor, v_anterior));
  end if;
  insert into public.tasas_bcv (fecha, valor, fuente, obtenida_en)
  values (p_fecha, p_valor, p_fuente, now())
  on conflict (fecha) do update set valor = excluded.valor, fuente = excluded.fuente, obtenida_en = now()
  returning * into v_tasa;
  return v_tasa;
end;
$$;

revoke execute on function public.guardar_tasa_bcv(date, numeric, text) from public, anon, authenticated;
grant execute on function public.guardar_tasa_bcv(date, numeric, text) to service_role;

-- Por si el BCV no responde: un admin la carga a mano desde el panel.
create or replace function public.registrar_tasa_manual(p_fecha date, p_valor numeric)
returns public.tasas_bcv
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public._requiere_admin();
  return public.guardar_tasa_bcv(p_fecha, p_valor, 'manual');
end;
$$;
revoke execute on function public.registrar_tasa_manual(date, numeric) from public, anon;
grant execute on function public.registrar_tasa_manual(date, numeric) to authenticated;

-- Programar la función tasa-bcv. Se corre UNA VEZ en el proyecto real, después
-- de guardar en Vault la URL del proyecto y el secreto (ver README-salvao.md):
--   select public.programar_tasa_bcv();
create extension if not exists pg_net with schema extensions;

create or replace function public.programar_tasa_bcv()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- 6:05 PM, 8:05 PM y 10:05 PM de Caracas (el BCV suele publicar en la tarde) y 7:05 AM por si acaso.
  perform cron.schedule('tasa-bcv', '5 22,0,2,11 * * *', $cron$
    select net.http_post(
      url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/tasa-bcv',
      headers := jsonb_build_object(
        'content-type', 'application/json',
        'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
      body := '{}'::jsonb,
      timeout_milliseconds := 30000)
  $cron$);
end;
$$;
revoke execute on function public.programar_tasa_bcv() from public, anon, authenticated;
