-- =====================================================================
-- Lecturas para el panel web de los comercios
-- =====================================================================

-- Datos de pago de Salvao (para que el local pague su estado de cuenta) y
-- contacto de soporte. Los carga el equipo de Salvao en la tabla config.
alter table public.config
  add column salvao_pago_movil_banco text,
  add column salvao_pago_movil_telefono text check (salvao_pago_movil_telefono ~ '^\+58[0-9]{10}$'),
  add column salvao_pago_movil_rif text,
  add column salvao_zelle_correo text,
  add column salvao_titular text,
  add column soporte_whatsapp text check (soporte_whatsapp ~ '^\+58[0-9]{10}$');

-- Nombre corto del cliente ("Mariana S."): el local no ve el apellido completo,
-- ni el correo, ni el teléfono del cliente.
create or replace function public._nombre_corto(p_user uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select split_part(nombre, ' ', 1) || coalesce(' ' || left(nullif(split_part(nombre, ' ', 2), ''), 1) || '.', '')
       from public.perfiles where id = p_user and nombre is not null),
    'Cliente')
$$;
revoke all on function public._nombre_corto(uuid) from public, anon, authenticated;

-- Órdenes del local desde una fecha, con el nombre corto del cliente.
create or replace function public.ordenes_del_local(p_local uuid, p_desde timestamptz)
returns table (
  id uuid, numero bigint, estado public.estado_orden, cliente text, caja text, cantidad int,
  total numeric, total_bs numeric, tasa_bcv numeric, tasa_fecha date, metodo public.metodo_pago, referencia text,
  retiro_inicio timestamptz, retiro_fin timestamptz, apartada_hasta timestamptz,
  pago_reportado_en timestamptz, pagada_en timestamptz, entregada_en timestamptz, creado_en timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public._requiere_miembro(p_local);
  return query
  select o.id, o.numero, o.estado, public._nombre_corto(o.cliente_id), p.nombre, o.cantidad,
         o.total, o.total_bs, o.tasa_bcv, o.tasa_fecha, o.metodo, o.referencia,
         p.retiro_inicio, p.retiro_fin, o.apartada_hasta,
         o.pago_reportado_en, o.pagada_en, o.entregada_en, o.creado_en
    from public.ordenes o
    join public.publicaciones p on p.id = o.publicacion_id
   where o.local_id = p_local and o.creado_en >= p_desde
   order by o.creado_en desc
   limit 2000;
end;
$$;

-- Reportes de problemas del local.
create or replace function public.reportes_del_local(p_local uuid)
returns table (
  id uuid, orden_id uuid, numero bigint, cliente text, caja text, total numeric, total_bs numeric,
  metodo public.metodo_pago, motivo text, texto text, foto_path text, estado public.estado_reporte,
  creado_en timestamptz, resuelto_en timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public._requiere_miembro(p_local);
  return query
  select r.id, r.orden_id, o.numero, public._nombre_corto(r.cliente_id), p.nombre, o.total, o.total_bs,
         o.metodo, r.motivo, r.texto, r.foto_path, r.estado, r.creado_en, r.resuelto_en
    from public.reportes r
    join public.ordenes o on o.id = r.orden_id
    join public.publicaciones p on p.id = o.publicacion_id
   where r.local_id = p_local
   order by r.creado_en desc
   limit 500;
end;
$$;

-- Locales donde trabaja la persona (para entrar al panel).
create or replace function public.mis_locales()
returns table (id uuid, nombre text, rol public.rol_local, estado public.estado_local)
language sql
stable
security definer
set search_path = ''
as $$
  select l.id, l.nombre, m.rol, l.estado
    from public.local_miembros m
    join public.locales l on l.id = m.local_id
   where m.user_id = auth.uid()
   order by l.nombre
$$;

-- Datos de pago de Salvao: solo para quien maneja un local.
create or replace function public.datos_pago_salvao()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_cfg public.config := public.cfg();
begin
  if not exists (select 1 from public.local_miembros where user_id = public._requiere_usuario()) then
    perform public._error('No tienes acceso a esto.');
  end if;
  return jsonb_build_object(
    'pago_movil', case when v_cfg.salvao_pago_movil_telefono is null then null else jsonb_build_object(
      'banco', v_cfg.salvao_pago_movil_banco, 'telefono', v_cfg.salvao_pago_movil_telefono,
      'rif', v_cfg.salvao_pago_movil_rif, 'titular', v_cfg.salvao_titular) end,
    'zelle', case when v_cfg.salvao_zelle_correo is null then null else jsonb_build_object(
      'correo', v_cfg.salvao_zelle_correo, 'titular', v_cfg.salvao_titular) end,
    'soporte_whatsapp', v_cfg.soporte_whatsapp);
end;
$$;

-- Mi solicitud de aliado más reciente (para mostrar "en revisión").
create or replace function public.mi_solicitud()
returns public.solicitudes_aliado
language sql
stable
security definer
set search_path = ''
as $$
  select * from public.solicitudes_aliado where user_id = auth.uid() order by creado_en desc limit 1
$$;

revoke all on function public.ordenes_del_local(uuid, timestamptz), public.reportes_del_local(uuid),
  public.mis_locales(), public.datos_pago_salvao(), public.mi_solicitud() from public, anon;
grant execute on function public.ordenes_del_local(uuid, timestamptz), public.reportes_del_local(uuid),
  public.mis_locales(), public.datos_pago_salvao(), public.mi_solicitud() to authenticated;

-- La tabla config ahora guarda datos de pago de Salvao: el público solo ve las
-- columnas de reglas, y cfg() (que devuelve la fila entera) queda para uso interno.
revoke select on public.config from anon, authenticated;
grant select (id, comision, membresia_mensual, membresia_anual, dias_para_pagar, minutos_apartado,
  credito_referido, intentos_codigo_max, bloqueo_codigo_minutos, terminos_version,
  referidos_activos, referidos_requieren_telefono) on public.config to anon, authenticated;
revoke execute on function public.cfg() from public, anon, authenticated;
