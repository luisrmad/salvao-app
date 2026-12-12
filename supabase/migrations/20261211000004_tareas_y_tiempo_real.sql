-- =====================================================================
-- Tiempo real, fotos de reportes y tareas programadas
-- =====================================================================

-- Tiempo real: el panel del local ve llegar las órdenes y el cliente ve
-- cuando el local confirma su pago. Realtime respeta las políticas RLS,
-- así que cada quien solo recibe sus propias filas.
alter publication supabase_realtime add table public.ordenes, public.publicaciones;

-- Fotos de "Reportar un problema": bucket privado. Cada cliente sube solo a
-- su carpeta (<user_id>/archivo.jpg); el local del reporte puede verla.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('reportes', 'reportes', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "subir foto de reporte" on storage.objects for insert to authenticated
  with check (bucket_id = 'reportes' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "ver foto de reporte" on storage.objects for select to authenticated
  using (
    bucket_id = 'reportes' and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (select 1 from public.reportes r where r.foto_path = name and public.es_miembro(r.local_id))
      or public.es_admin()
    )
  );

-- Tareas programadas (pg_cron). Las horas de cron son UTC: Caracas es UTC-4.
create extension if not exists pg_cron;

select cron.schedule('expirar-apartados', '* * * * *', $$ select public.expirar_apartados() $$);
select cron.schedule('marcar-no-retiradas', '*/10 * * * *', $$ select public.marcar_no_retiradas() $$);
-- 12:15 AM de Caracas
select cron.schedule('cerrar-estados-cuenta', '15 4 * * *', $$ select public.cerrar_estados_cuenta() $$);
-- La tasa BCV se busca con la función `tasa-bcv` (ver supabase/functions/tasa-bcv).
-- Se programa al desplegar, porque necesita la URL del proyecto y un secreto:
-- ver supabase/README-salvao.md, sección "Tasa BCV automática".
