-- =====================================================================
-- Panel de administración del equipo de Salvao (/admin en la web).
--
-- Seguridad: ser admin ya no basta con la marca perfiles.es_admin. La sesión
-- además tiene que haber pasado el segundo factor (código de una app como
-- Google Authenticator), es decir, el token debe ser "aal2". Así, si alguien
-- entra al correo de un admin, igual no puede aprobar locales, confirmar
-- pagos ni leer datos de otros. Esto aplica a TODO lo que usa es_admin():
-- funciones del servidor, reglas de lectura (RLS) y fotos de reportes.
-- =====================================================================

-- Sesión con segundo factor verificado.
create or replace function public._con_segundo_factor()
returns boolean
language sql
stable
set search_path = ''
as $$ select coalesce(auth.jwt() ->> 'aal', '') = 'aal2' $$;

create or replace function public.es_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select es_admin from public.perfiles where id = auth.uid()), false)
     and public._con_segundo_factor()
$$;

create or replace function public._requiere_admin()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v uuid := public._requiere_usuario();
begin
  if not coalesce((select es_admin from public.perfiles where id = v), false) then
    perform public._error('Solo el equipo de Salvao puede hacer esto.');
  end if;
  if not public._con_segundo_factor() then
    perform public._error('Confirma el código de tu app de autenticación para continuar.');
  end if;
  return v;
end;
$$;

-- ---------------------------------------------------------------------
-- Resumen para la portada del panel
-- ---------------------------------------------------------------------
create or replace function public.admin_resumen()
returns table (
  solicitudes_pendientes int,
  pagos_reportados int,
  estados_vencidos int,
  locales_ocultos int,
  reportes_en_revision int,
  resenas_reportadas int,
  tasa_fecha date,
  tasa_valor numeric,
  tasa_fuente text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_tasa public.tasas_bcv := public.tasa_vigente();
begin
  perform public._requiere_admin();
  return query select
    (select count(*)::int from public.solicitudes_aliado where estado = 'pendiente'),
    (select count(*)::int from public.estados_cuenta where estado = 'pago_reportado'),
    (select count(*)::int from public.estados_cuenta where estado = 'vencido'),
    (select count(*)::int from public.locales where estado = 'oculto_por_pago'),
    (select count(*)::int from public.reportes where estado = 'en_revision'),
    (select count(*)::int from public.resenas where reportada and not oculta),
    v_tasa.fecha, v_tasa.valor, v_tasa.fuente;
end;
$$;

-- ---------------------------------------------------------------------
-- Solicitudes de "Únete como aliado"
-- ---------------------------------------------------------------------
create or replace function public.admin_solicitudes(p_estado public.estado_solicitud default 'pendiente')
returns table (
  id uuid, nombre text, tipo text, zona text, whatsapp text,
  membresia public.membresia, ciclo_cobro public.ciclo_cobro,
  estado public.estado_solicitud, correo text, creado_en timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public._requiere_admin();
  return query
    select s.id, s.nombre, s.tipo, s.zona, s.whatsapp, s.membresia, s.ciclo_cobro, s.estado,
           u.email::text, s.creado_en
      from public.solicitudes_aliado s
      left join auth.users u on u.id = s.user_id
     where s.estado = p_estado
     order by s.creado_en
     limit 200;
end;
$$;

-- ---------------------------------------------------------------------
-- Estados de cuenta que necesitan al admin
-- ---------------------------------------------------------------------
create or replace function public.admin_estados_cuenta()
returns table (
  id uuid, local_id uuid, local_nombre text, local_estado public.estado_local,
  desde date, hasta date, cajas int, comision numeric, membresia numeric, creditos numeric, total numeric,
  vence date, estado public.estado_cuenta_estado,
  pago_metodo public.metodo_pago, pago_referencia text, pago_reportado_en timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public._requiere_admin();
  return query
    select e.id, e.local_id, l.nombre, l.estado, e.desde, e.hasta, e.cajas, e.comision, e.membresia,
           e.creditos, e.total, e.vence, e.estado, e.pago_metodo, e.pago_referencia, e.pago_reportado_en
      from public.estados_cuenta e
      join public.locales l on l.id = e.local_id
     where e.estado in ('pago_reportado', 'vencido', 'por_pagar')
     order by case e.estado when 'pago_reportado' then 0 when 'vencido' then 1 else 2 end, e.vence nulls last;
end;
$$;

-- ---------------------------------------------------------------------
-- Locales
-- ---------------------------------------------------------------------
create or replace function public.admin_locales()
returns table (
  id uuid, nombre text, tipo text, categoria text, zona text, whatsapp text,
  estado public.estado_local, membresia public.membresia, ciclo_cobro public.ciclo_cobro,
  correo_dueno text, deuda numeric, ventas_30d int, creado_en timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public._requiere_admin();
  return query
    select l.id, l.nombre, l.tipo, l.categoria, l.zona, l.whatsapp, l.estado, l.membresia, l.ciclo_cobro,
           (select u.email::text from public.local_miembros m join auth.users u on u.id = m.user_id
             where m.local_id = l.id and m.rol = 'dueno' order by u.created_at limit 1),
           coalesce((select sum(e.total) from public.estados_cuenta e
                      where e.local_id = l.id and e.estado in ('por_pagar', 'vencido', 'pago_reportado')), 0),
           (select count(*)::int from public.ordenes o
             where o.local_id = l.id and o.estado = 'entregada' and o.creado_en > now() - interval '30 days'),
           l.creado_en
      from public.locales l
     order by l.nombre;
end;
$$;

-- ---------------------------------------------------------------------
-- Reportes que el local mandó a revisión de Salvao
-- ---------------------------------------------------------------------
create or replace function public.admin_reportes()
returns table (
  id uuid, orden_id uuid, local_id uuid, local_nombre text, cliente text, correo_cliente text,
  motivo text, texto text, foto_path text, estado public.estado_reporte, total_usd numeric, creado_en timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public._requiere_admin();
  return query
    select r.id, r.orden_id, r.local_id, l.nombre, public._nombre_corto(r.cliente_id), u.email::text,
           r.motivo, r.texto, r.foto_path, r.estado, o.total, r.creado_en
      from public.reportes r
      join public.locales l on l.id = r.local_id
      join public.ordenes o on o.id = r.orden_id
      left join auth.users u on u.id = r.cliente_id
     where r.estado = 'en_revision'
     order by r.creado_en;
end;
$$;

-- El admin decide un reporte en revisión: el local repone, el local devuelve
-- el dinero (la venta deja de cobrar comisión) o se cierra sin cambios.
create or replace function public.admin_resolver_reporte(p_reporte uuid, p_solucion public.estado_reporte)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public._requiere_admin();
  if p_solucion not in ('repuesta', 'reembolsada', 'cerrado') then
    perform public._error('Elige reponer la caja, devolver el dinero o cerrar el reporte.');
  end if;
  update public.reportes set estado = p_solucion, resuelto_en = now()
   where id = p_reporte and estado = 'en_revision';
  if not found then
    perform public._error('Este reporte ya no está en revisión.');
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- Reseñas que un local denunció
-- ---------------------------------------------------------------------
create or replace function public.admin_resenas_reportadas()
returns table (
  id uuid, local_nombre text, autor text, estrellas int, texto text, respuesta text, creado_en timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public._requiere_admin();
  return query
    select r.id, l.nombre, r.autor, r.estrellas, r.texto, r.respuesta, r.creado_en
      from public.resenas r
      join public.locales l on l.id = r.local_id
     where r.reportada and not r.oculta
     order by r.creado_en;
end;
$$;

create or replace function public.admin_moderar_resena(p_resena uuid, p_ocultar boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public._requiere_admin();
  update public.resenas set oculta = p_ocultar, reportada = false where id = p_resena;
end;
$$;

-- ---------------------------------------------------------------------
-- Equipo: lista de admins y reinicio del segundo factor de otro admin
-- (por si alguien pierde o cambia el teléfono).
-- ---------------------------------------------------------------------
create or replace function public.admin_equipo()
returns table (id uuid, nombre text, correo text, con_segundo_factor boolean, soy_yo boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public._requiere_admin();
  return query
    select p.id, p.nombre, u.email::text,
           exists (select 1 from auth.mfa_factors f where f.user_id = p.id and f.status = 'verified'),
           p.id = auth.uid()
      from public.perfiles p
      join auth.users u on u.id = p.id
     where p.es_admin
     order by u.email;
end;
$$;

create or replace function public.admin_reiniciar_segundo_factor(p_admin uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_yo uuid := public._requiere_admin();
begin
  if p_admin = v_yo then
    perform public._error('Pídele a otra persona del equipo que reinicie el tuyo.');
  end if;
  if not exists (select 1 from public.perfiles where id = p_admin and es_admin) then
    perform public._error('Esa persona no es parte del equipo.');
  end if;
  delete from auth.mfa_factors where user_id = p_admin;
  -- Cierra sus sesiones abiertas: tendrá que entrar y configurar el factor de nuevo.
  delete from auth.sessions where user_id = p_admin;
end;
$$;

-- ---------------------------------------------------------------------
-- Permisos: solo usuarios con sesión (y adentro, solo admins con 2FA).
-- ---------------------------------------------------------------------
revoke execute on function
  public._con_segundo_factor(),
  public.admin_resumen(),
  public.admin_solicitudes(public.estado_solicitud),
  public.admin_estados_cuenta(),
  public.admin_locales(),
  public.admin_reportes(),
  public.admin_resolver_reporte(uuid, public.estado_reporte),
  public.admin_resenas_reportadas(),
  public.admin_moderar_resena(uuid, boolean),
  public.admin_equipo(),
  public.admin_reiniciar_segundo_factor(uuid)
from public, anon;

grant execute on function
  public.admin_resumen(),
  public.admin_solicitudes(public.estado_solicitud),
  public.admin_estados_cuenta(),
  public.admin_locales(),
  public.admin_reportes(),
  public.admin_resolver_reporte(uuid, public.estado_reporte),
  public.admin_resenas_reportadas(),
  public.admin_moderar_resena(uuid, boolean),
  public.admin_equipo(),
  public.admin_reiniciar_segundo_factor(uuid)
to authenticated;

-- ---------------------------------------------------------------------
-- Tasa a mano: el control de "salto de más de 30%" existe para atrapar
-- errores de lectura automática. Cuando un admin la carga a mano (por ejemplo
-- tras una devaluación fuerte), se respeta lo que escribió.
-- ---------------------------------------------------------------------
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
  if p_fuente <> 'manual' and v_anterior is not null and abs(p_valor - v_anterior) / v_anterior > 0.30 then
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
