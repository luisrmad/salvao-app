-- =====================================================================
-- Funciones RPC: todo lo que cambia datos pasa por aquí.
-- Cada función es `security definer`, valida quién llama (auth.uid())
-- y bloquea las filas que toca para evitar carreras (dos clientes
-- comprando la última caja al mismo tiempo, por ejemplo).
-- =====================================================================

-- Pana invita pana con crédito de $1: apagado al lanzar (decisión 11/12/2026).
-- Se enciende con: update public.config set referidos_activos = true;
alter table public.config add column referidos_activos boolean not null default false;
alter table public.config add column referidos_requieren_telefono boolean not null default true;

-- Errores con mensajes en español que la app puede mostrar tal cual.
create or replace function public._error(p_mensaje text)
returns void
language plpgsql
set search_path = ''
as $$
begin
  raise exception using message = p_mensaje, errcode = 'P0001';
end;
$$;

create or replace function public._requiere_usuario()
returns uuid
language plpgsql
stable
set search_path = ''
as $$
declare
  v uuid := auth.uid();
begin
  if v is null then
    perform public._error('Tienes que iniciar sesión.');
  end if;
  return v;
end;
$$;

create or replace function public._requiere_miembro(p_local uuid)
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v uuid := public._requiere_usuario();
begin
  if not exists (select 1 from public.local_miembros where local_id = p_local and user_id = v) then
    perform public._error('No tienes acceso a este local.');
  end if;
  return v;
end;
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
  if not public.es_admin() then
    perform public._error('Solo el equipo de Salvao puede hacer esto.');
  end if;
  return v;
end;
$$;

-- Devuelve cajas al inventario y libera el crédito de una orden que no se concretó.
create or replace function public._liberar_orden(p_orden public.ordenes)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.publicaciones
     set reservadas = greatest(reservadas - p_orden.cantidad, 0)
   where id = p_orden.publicacion_id;
  update public.creditos set orden_uso = null where orden_uso = p_orden.id;
end;
$$;

-- =====================================================================
-- CLIENTE
-- =====================================================================

create or replace function public.aceptar_terminos(p_version text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := public._requiere_usuario();
begin
  if p_version is distinct from (public.cfg()).terminos_version then
    perform public._error('Esta versión de los términos ya no está vigente. Actualiza la app.');
  end if;
  update public.perfiles
     set terminos_version = p_version, terminos_aceptados_en = now()
   where id = v_user;
end;
$$;

-- Pana invita pana: se usa una sola vez y solo antes del primer rescate.
create or replace function public.usar_codigo_referido(p_codigo text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := public._requiere_usuario();
  v_padrino uuid;
begin
  if not (public.cfg()).referidos_activos then
    perform public._error('Los códigos de pana no están activos por ahora.');
  end if;
  select id into v_padrino from public.perfiles where codigo_referido = upper(trim(p_codigo));
  if v_padrino is null then
    perform public._error('Ese código no existe. Revísalo con tu pana.');
  end if;
  if v_padrino = v_user then
    perform public._error('No puedes usar tu propio código.');
  end if;
  if exists (select 1 from public.perfiles where id = v_user and referido_por is not null) then
    perform public._error('Ya usaste un código de pana.');
  end if;
  if exists (select 1 from public.ordenes where cliente_id = v_user and estado = 'entregada') then
    perform public._error('El código de pana es solo para tu primer rescate.');
  end if;
  update public.perfiles set referido_por = v_padrino where id = v_user;
end;
$$;

-- Apartar cajas: 10 minutos para pagar. Calcula precio, crédito y bolívares en el servidor.
create or replace function public.reservar(p_publicacion uuid, p_cantidad int, p_usar_credito boolean default false)
returns public.ordenes
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := public._requiere_usuario();
  v_cfg public.config := public.cfg();
  v_pub public.publicaciones;
  v_tasa public.tasas_bcv;
  v_credito public.creditos;
  v_subtotal numeric(10,2);
  v_credito_monto numeric(10,2) := 0;
  v_total numeric(10,2);
  v_orden public.ordenes;
begin
  if p_cantidad is null or p_cantidad < 1 or p_cantidad > 5 then
    perform public._error('Puedes apartar de 1 a 5 cajas.');
  end if;
  if (select terminos_version from public.perfiles where id = v_user) is distinct from v_cfg.terminos_version then
    perform public._error('Antes de reservar tienes que aceptar los términos.');
  end if;
  if (select count(*) from public.ordenes where cliente_id = v_user and estado = 'apartada') >= 2 then
    perform public._error('Ya tienes cajas apartadas sin pagar. Págalas o cancélalas primero.');
  end if;

  select * into v_pub from public.publicaciones where id = p_publicacion for update;
  if v_pub.id is null or v_pub.cancelada then
    perform public._error('Esta caja ya no está disponible.');
  end if;
  if not exists (select 1 from public.locales where id = v_pub.local_id and estado = 'activo') then
    perform public._error('Este local no está recibiendo reservas ahora.');
  end if;
  if v_pub.retiro_fin <= now() then
    perform public._error('El horario de retiro de esta caja ya pasó.');
  end if;
  if exists (select 1 from public.local_miembros where local_id = v_pub.local_id and user_id = v_user) then
    perform public._error('No puedes comprar cajas de tu propio local.');
  end if;
  if v_pub.cantidad - v_pub.reservadas < p_cantidad then
    perform public._error(case when v_pub.cantidad - v_pub.reservadas <= 0
      then '¡Se agotó! Alguien la rescató primero.'
      else format('Solo quedan %s.', v_pub.cantidad - v_pub.reservadas) end);
  end if;

  v_tasa := public.tasa_vigente();
  if v_tasa.fecha is null then
    perform public._error('Todavía no tenemos la tasa BCV de hoy. Intenta en unos minutos.');
  end if;

  v_subtotal := v_pub.precio * p_cantidad;

  if p_usar_credito then
    select * into v_credito from public.creditos
     where user_id = v_user and orden_uso is null
     order by creado_en
     limit 1
     for update skip locked;
    if v_credito.id is not null then
      v_credito_monto := least(v_credito.monto, v_subtotal);
    end if;
  end if;

  v_total := v_subtotal - v_credito_monto;

  update public.publicaciones set reservadas = reservadas + p_cantidad where id = v_pub.id;

  insert into public.ordenes (
    publicacion_id, local_id, cliente_id, cantidad, precio_unitario, subtotal, credito_usado, total,
    tasa_bcv, tasa_fecha, total_bs, apartada_hasta)
  values (
    v_pub.id, v_pub.local_id, v_user, p_cantidad, v_pub.precio, v_subtotal, v_credito_monto, v_total,
    v_tasa.valor, v_tasa.fecha, round(v_total * v_tasa.valor, 2), now() + make_interval(mins => v_cfg.minutos_apartado))
  returning * into v_orden;

  if v_credito.id is not null then
    update public.creditos set orden_uso = v_orden.id where id = v_credito.id;
  end if;

  return v_orden;
end;
$$;

-- Datos para pagarle al local: solo para quien tiene una orden abierta allí.
create or replace function public.datos_pago_de_orden(p_orden uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user uuid := public._requiere_usuario();
  v_orden public.ordenes;
  v_local public.locales;
begin
  select * into v_orden from public.ordenes where id = p_orden and cliente_id = v_user;
  if v_orden.id is null or v_orden.estado not in ('apartada', 'por_confirmar', 'rechazada') then
    perform public._error('Esta orden ya no está esperando pago.');
  end if;
  select * into v_local from public.locales where id = v_orden.local_id;
  return jsonb_build_object(
    'pago_movil', case when v_local.pago_movil_telefono is null then null else jsonb_build_object(
      'banco', v_local.pago_movil_banco,
      'telefono', v_local.pago_movil_telefono,
      'rif', v_local.pago_movil_rif,
      'titular', v_local.titular) end,
    'zelle', case when v_local.zelle_correo is null then null else jsonb_build_object(
      'correo', v_local.zelle_correo,
      'titular', v_local.titular) end
  );
end;
$$;

create or replace function public.reportar_pago(p_orden uuid, p_metodo public.metodo_pago, p_referencia text)
returns public.ordenes
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := public._requiere_usuario();
  v_orden public.ordenes;
begin
  if p_referencia !~ '^[0-9]{4}$' then
    perform public._error('Escribe los 4 últimos números de la referencia.');
  end if;
  select * into v_orden from public.ordenes where id = p_orden and cliente_id = v_user for update;
  if v_orden.id is null then
    perform public._error('No encontramos esta orden.');
  end if;
  if v_orden.estado = 'rechazada' then
    -- El local no encontró el pago: el cliente puede corregir la referencia mientras dure el nuevo plazo.
    if v_orden.apartada_hasta < now() or v_orden.cerrada_en is not null then
      perform public._error('Se acabó el tiempo para corregir el pago. Vuelve a reservar.');
    end if;
  elsif v_orden.estado <> 'apartada' then
    perform public._error('Esta orden ya no está esperando pago.');
  elsif v_orden.apartada_hasta < now() then
    perform public._error('Se acabaron los 10 minutos para pagar. Vuelve a reservar.');
  end if;
  if v_orden.total > 0 and p_metodo = 'pago_movil'
     and not exists (select 1 from public.locales where id = v_orden.local_id and pago_movil_telefono is not null) then
    perform public._error('Este local no recibe Pago Móvil.');
  end if;
  if v_orden.total > 0 and p_metodo = 'zelle'
     and not exists (select 1 from public.locales where id = v_orden.local_id and zelle_correo is not null) then
    perform public._error('Este local no recibe Zelle.');
  end if;
  update public.ordenes
     set estado = 'por_confirmar', metodo = p_metodo, referencia = p_referencia, pago_reportado_en = now()
   where id = v_orden.id
  returning * into v_orden;
  return v_orden;
end;
$$;

create or replace function public.cancelar_apartado(p_orden uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := public._requiere_usuario();
  v_orden public.ordenes;
begin
  select * into v_orden from public.ordenes where id = p_orden and cliente_id = v_user for update;
  if v_orden.id is null or v_orden.estado <> 'apartada' then
    perform public._error('Solo puedes cancelar una caja apartada que aún no pagaste.');
  end if;
  update public.ordenes set estado = 'expirada', cerrada_en = now() where id = v_orden.id;
  perform public._liberar_orden(v_orden);
end;
$$;

create or replace function public.calificar(p_orden uuid, p_estrellas int, p_texto text default null)
returns public.resenas
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := public._requiere_usuario();
  v_orden public.ordenes;
  v_resena public.resenas;
  v_autor text;
begin
  select * into v_orden from public.ordenes where id = p_orden and cliente_id = v_user;
  if v_orden.id is null or v_orden.estado <> 'entregada' then
    perform public._error('Solo puedes calificar cajas que retiraste.');
  end if;
  if v_orden.entregada_en < now() - interval '14 days' then
    perform public._error('Ya pasó el tiempo para calificar esta caja.');
  end if;
  if p_estrellas not between 1 and 5 then
    perform public._error('Elige de 1 a 5 estrellas.');
  end if;
  -- Nombre corto para mostrar: "Mariana R."
  select coalesce(split_part(nombre, ' ', 1) || coalesce(' ' || left(nullif(split_part(nombre, ' ', 2), ''), 1) || '.', ''), 'Cliente')
    into v_autor from public.perfiles where id = v_user;
  insert into public.resenas (orden_id, local_id, cliente_id, autor, estrellas, texto)
  values (v_orden.id, v_orden.local_id, v_user, coalesce(v_autor, 'Cliente'), p_estrellas, nullif(trim(p_texto), ''))
  on conflict (orden_id) do update set estrellas = excluded.estrellas, texto = excluded.texto
  returning * into v_resena;
  return v_resena;
end;
$$;

create or replace function public.reportar_problema(p_orden uuid, p_motivo text, p_texto text default null, p_foto_path text default null)
returns public.reportes
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := public._requiere_usuario();
  v_orden public.ordenes;
  v_fin timestamptz;
  v_rep public.reportes;
begin
  select * into v_orden from public.ordenes where id = p_orden and cliente_id = v_user;
  if v_orden.id is null or v_orden.estado not in ('pagada', 'entregada', 'cancelada_local') then
    perform public._error('Solo puedes reportar cajas que pagaste.');
  end if;
  select retiro_fin into v_fin from public.publicaciones where id = v_orden.publicacion_id;
  if now() > v_fin + interval '48 hours' then
    perform public._error('Los problemas se reportan dentro de las 48 horas siguientes al retiro.');
  end if;
  if p_foto_path is not null and p_foto_path !~ ('^' || v_user::text || '/[A-Za-z0-9._-]+$') then
    perform public._error('La foto no es válida.');
  end if;
  insert into public.reportes (orden_id, local_id, cliente_id, motivo, texto, foto_path)
  values (v_orden.id, v_orden.local_id, v_user, p_motivo, nullif(trim(p_texto), ''), p_foto_path)
  returning * into v_rep;
  return v_rep;
end;
$$;

-- =====================================================================
-- LOCAL (panel web de comercios)
-- =====================================================================

create or replace function public.enviar_solicitud(
  p_nombre text, p_tipo text, p_zona text, p_whatsapp text,
  p_membresia public.membresia, p_ciclo public.ciclo_cobro)
returns public.solicitudes_aliado
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := public._requiere_usuario();
  v_sol public.solicitudes_aliado;
begin
  if (select count(*) from public.solicitudes_aliado where user_id = v_user and estado = 'pendiente') >= 3 then
    perform public._error('Ya tienes solicitudes pendientes. Te escribiremos pronto.');
  end if;
  insert into public.solicitudes_aliado (user_id, nombre, tipo, zona, whatsapp, membresia, ciclo_cobro)
  values (v_user, trim(p_nombre), trim(p_tipo), trim(p_zona), p_whatsapp, p_membresia, p_ciclo)
  returning * into v_sol;
  return v_sol;
end;
$$;

-- Todos los datos del local, incluidos los de pago, solo para sus miembros.
create or replace function public.mi_local(p_local uuid)
returns public.locales
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_local public.locales;
begin
  perform public._requiere_miembro(p_local);
  select * into v_local from public.locales where id = p_local;
  return v_local;
end;
$$;

-- Solo el dueño cambia los datos del local. Campos permitidos y validados por los CHECK de la tabla.
create or replace function public.actualizar_local(p_local uuid, p_cambios jsonb)
returns public.locales
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_local public.locales;
  v_permitidos text[] := array['nombre', 'direccion', 'horario', 'whatsapp', 'foto_url', 'lat', 'lng',
    'pago_movil_banco', 'pago_movil_telefono', 'pago_movil_rif', 'zelle_correo', 'titular', 'ciclo_cobro', 'membresia'];
  v_clave text;
begin
  perform public._requiere_usuario();
  if not public.es_dueno(p_local) then
    perform public._error('Solo el dueño del local puede cambiar estos datos.');
  end if;
  for v_clave in select jsonb_object_keys(p_cambios) loop
    if not v_clave = any (v_permitidos) then
      perform public._error(format('No se puede cambiar "%s".', v_clave));
    end if;
  end loop;
  update public.locales l set
    nombre = coalesce(p_cambios ->> 'nombre', l.nombre),
    direccion = coalesce(p_cambios ->> 'direccion', l.direccion),
    horario = case when p_cambios ? 'horario' then p_cambios ->> 'horario' else l.horario end,
    whatsapp = case when p_cambios ? 'whatsapp' then p_cambios ->> 'whatsapp' else l.whatsapp end,
    foto_url = case when p_cambios ? 'foto_url' then p_cambios ->> 'foto_url' else l.foto_url end,
    lat = case when p_cambios ? 'lat' then (p_cambios ->> 'lat')::double precision else l.lat end,
    lng = case when p_cambios ? 'lng' then (p_cambios ->> 'lng')::double precision else l.lng end,
    pago_movil_banco = case when p_cambios ? 'pago_movil_banco' then p_cambios ->> 'pago_movil_banco' else l.pago_movil_banco end,
    pago_movil_telefono = case when p_cambios ? 'pago_movil_telefono' then p_cambios ->> 'pago_movil_telefono' else l.pago_movil_telefono end,
    pago_movil_rif = case when p_cambios ? 'pago_movil_rif' then p_cambios ->> 'pago_movil_rif' else l.pago_movil_rif end,
    zelle_correo = case when p_cambios ? 'zelle_correo' then p_cambios ->> 'zelle_correo' else l.zelle_correo end,
    titular = case when p_cambios ? 'titular' then p_cambios ->> 'titular' else l.titular end,
    -- El ciclo y la membresía nuevos se aplican desde el próximo período.
    ciclo_cobro = coalesce((p_cambios ->> 'ciclo_cobro')::public.ciclo_cobro, l.ciclo_cobro),
    membresia = coalesce((p_cambios ->> 'membresia')::public.membresia, l.membresia)
  where l.id = p_local
  returning * into v_local;
  return v_local;
end;
$$;

create or replace function public.guardar_plantilla(
  p_local uuid, p_id uuid, p_nombre text, p_descripcion text,
  p_precio numeric, p_precio_vitrina numeric, p_inicio time, p_fin time)
returns public.plantillas
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pl public.plantillas;
begin
  perform public._requiere_miembro(p_local);
  if p_precio >= p_precio_vitrina then
    perform public._error('El precio Salvao tiene que ser menor que el precio en vitrina.');
  end if;
  if p_fin <= p_inicio then
    perform public._error('La hora de fin del retiro tiene que ser después de la de inicio.');
  end if;
  if p_id is null then
    if (select count(*) from public.plantillas where local_id = p_local and activa) >= 20 then
      perform public._error('Llegaste al máximo de 20 tipos de caja.');
    end if;
    insert into public.plantillas (local_id, nombre, descripcion, precio, precio_vitrina, inicio, fin)
    values (p_local, trim(p_nombre), coalesce(trim(p_descripcion), ''), round(p_precio, 2), round(p_precio_vitrina, 2), p_inicio, p_fin)
    returning * into v_pl;
  else
    update public.plantillas set
      nombre = trim(p_nombre), descripcion = coalesce(trim(p_descripcion), ''),
      precio = round(p_precio, 2), precio_vitrina = round(p_precio_vitrina, 2), inicio = p_inicio, fin = p_fin
    where id = p_id and local_id = p_local
    returning * into v_pl;
    if v_pl.id is null then
      perform public._error('No encontramos esa caja.');
    end if;
  end if;
  return v_pl;
end;
$$;

create or replace function public.archivar_plantilla(p_plantilla uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_local uuid;
begin
  select local_id into v_local from public.plantillas where id = p_plantilla;
  perform public._requiere_miembro(v_local);
  update public.plantillas set activa = false where id = p_plantilla;
end;
$$;

-- Publica (o cambia la cantidad de) una caja para hoy o mañana.
-- El precio, la descripción y el horario se copian de la plantilla en ese momento.
create or replace function public.publicar(p_plantilla uuid, p_fecha date, p_cantidad int)
returns public.publicaciones
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pl public.plantillas;
  v_pub public.publicaciones;
  v_inicio timestamptz;
  v_fin timestamptz;
begin
  select * into v_pl from public.plantillas where id = p_plantilla and activa;
  if v_pl.id is null then
    perform public._error('No encontramos esa caja.');
  end if;
  perform public._requiere_miembro(v_pl.local_id);
  if p_fecha not in (public.hoy_caracas(), public.hoy_caracas() + 1) then
    perform public._error('Solo puedes publicar cajas para hoy o mañana.');
  end if;
  if p_cantidad is null or p_cantidad < 0 or p_cantidad > 200 then
    perform public._error('La cantidad tiene que estar entre 0 y 200.');
  end if;
  v_inicio := (p_fecha + v_pl.inicio) at time zone 'America/Caracas';
  v_fin := (p_fecha + v_pl.fin) at time zone 'America/Caracas';
  if v_fin <= now() then
    perform public._error('El horario de retiro de hoy ya pasó. Publícala para mañana.');
  end if;

  select * into v_pub from public.publicaciones where plantilla_id = v_pl.id and fecha = p_fecha for update;
  if v_pub.id is null then
    insert into public.publicaciones (local_id, plantilla_id, fecha, nombre, descripcion, precio, precio_vitrina,
                                      retiro_inicio, retiro_fin, cantidad)
    values (v_pl.local_id, v_pl.id, p_fecha, v_pl.nombre, v_pl.descripcion, v_pl.precio, v_pl.precio_vitrina,
            v_inicio, v_fin, p_cantidad)
    returning * into v_pub;
  else
    if p_cantidad < v_pub.reservadas then
      perform public._error(format('Ya hay %s reservadas: no puedes publicar menos que eso.', v_pub.reservadas));
    end if;
    -- Si ya hay reservas, el precio y el horario no cambian (el cliente pagó por esas condiciones).
    update public.publicaciones set
      cantidad = p_cantidad,
      cancelada = false,
      nombre = case when reservadas = 0 then v_pl.nombre else nombre end,
      descripcion = case when reservadas = 0 then v_pl.descripcion else descripcion end,
      precio = case when reservadas = 0 then v_pl.precio else precio end,
      precio_vitrina = case when reservadas = 0 then v_pl.precio_vitrina else precio_vitrina end,
      retiro_inicio = case when reservadas = 0 then v_inicio else retiro_inicio end,
      retiro_fin = case when reservadas = 0 then v_fin else retiro_fin end
    where id = v_pub.id
    returning * into v_pub;
  end if;
  return v_pub;
end;
$$;

-- El local no tuvo comida: cancela la publicación. Las órdenes pagadas quedan
-- como "cancelada_local" para que el local le devuelva el dinero al cliente.
create or replace function public.cancelar_publicacion(p_publicacion uuid)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pub public.publicaciones;
  v_orden public.ordenes;
  v_afectadas int := 0;
begin
  select * into v_pub from public.publicaciones where id = p_publicacion for update;
  if v_pub.id is null then
    perform public._error('No encontramos esa publicación.');
  end if;
  perform public._requiere_miembro(v_pub.local_id);
  for v_orden in
    select * from public.ordenes where publicacion_id = v_pub.id and estado in ('apartada', 'por_confirmar', 'pagada') for update
  loop
    if v_orden.estado = 'apartada' then
      update public.ordenes set estado = 'expirada', cerrada_en = now() where id = v_orden.id;
    else
      update public.ordenes set estado = 'cancelada_local', cerrada_en = now() where id = v_orden.id;
      v_afectadas := v_afectadas + 1;
    end if;
    update public.creditos set orden_uso = null where orden_uso = v_orden.id;
  end loop;
  update public.publicaciones set cancelada = true, reservadas = 0 where id = v_pub.id;
  return v_afectadas; -- clientes a los que hay que devolverles el dinero
end;
$$;

-- Código de retiro aleatorio de 4 dígitos, único entre las órdenes pagadas del local.
create or replace function public._nuevo_codigo(p_local uuid)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_codigo text;
  v_bytes bytea;
  v_intentos int := 0;
begin
  loop
    v_bytes := extensions.gen_random_bytes(4);
    v_codigo := lpad(((get_byte(v_bytes, 0)::bigint << 24 | get_byte(v_bytes, 1) << 16
                       | get_byte(v_bytes, 2) << 8 | get_byte(v_bytes, 3)) % 10000)::text, 4, '0');
    exit when not exists (
      select 1 from public.ordenes where local_id = p_local and estado = 'pagada' and codigo_retiro = v_codigo);
    v_intentos := v_intentos + 1;
    if v_intentos > 50 then
      perform public._error('No se pudo generar el código. Intenta de nuevo.');
    end if;
  end loop;
  return v_codigo;
end;
$$;

create or replace function public.confirmar_pago(p_orden uuid)
returns public.ordenes
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_orden public.ordenes;
begin
  select * into v_orden from public.ordenes where id = p_orden for update;
  if v_orden.id is null then
    perform public._error('No encontramos esta orden.');
  end if;
  perform public._requiere_miembro(v_orden.local_id);
  if v_orden.estado <> 'por_confirmar' then
    perform public._error('Esta orden no está esperando confirmación de pago.');
  end if;
  update public.ordenes
     set estado = 'pagada', pagada_en = now(), codigo_retiro = public._nuevo_codigo(v_orden.local_id)
   where id = v_orden.id
  returning * into v_orden;
  return v_orden;
end;
$$;

-- "No lo encuentro": el cliente puede revisar y reenviar la referencia
-- mientras dure el apartado; si no, la caja vuelve al inventario.
create or replace function public.rechazar_pago(p_orden uuid)
returns public.ordenes
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_orden public.ordenes;
begin
  select * into v_orden from public.ordenes where id = p_orden for update;
  if v_orden.id is null then
    perform public._error('No encontramos esta orden.');
  end if;
  perform public._requiere_miembro(v_orden.local_id);
  if v_orden.estado <> 'por_confirmar' then
    perform public._error('Esta orden no está esperando confirmación de pago.');
  end if;
  update public.ordenes
     set estado = 'rechazada',
         -- Le damos al cliente otros minutos para corregir la referencia.
         apartada_hasta = now() + make_interval(mins => (public.cfg()).minutos_apartado)
   where id = v_orden.id
  returning * into v_orden;
  return v_orden;
end;
$$;

-- Validar el código de 4 números que dice el cliente en el mostrador.
-- Bloquea la validación del local tras varios intentos fallidos seguidos.
create or replace function public.validar_codigo(p_local uuid, p_codigo text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := public._requiere_miembro(p_local);
  v_cfg public.config := public.cfg();
  v_fallos int;
  v_orden public.ordenes;
  v_pub public.publicaciones;
  v_cliente text;
begin
  select count(*) into v_fallos from public.intentos_codigo
   where local_id = p_local
     and not exito
     and en > now() - make_interval(mins => v_cfg.bloqueo_codigo_minutos)
     and en > coalesce((select max(en) from public.intentos_codigo where local_id = p_local and exito), '-infinity');
  if v_fallos >= v_cfg.intentos_codigo_max then
    return jsonb_build_object('resultado', 'bloqueado', 'minutos', v_cfg.bloqueo_codigo_minutos);
  end if;
  if p_codigo !~ '^[0-9]{4}$' then
    return jsonb_build_object('resultado', 'no_existe');
  end if;

  select * into v_orden from public.ordenes
   where local_id = p_local and codigo_retiro = p_codigo and estado = 'pagada';
  if v_orden.id is null then
    -- ¿Ya se entregó hoy una orden con ese código?
    select * into v_orden from public.ordenes
     where local_id = p_local and codigo_retiro = p_codigo and estado = 'entregada'
       and entregada_en > now() - interval '24 hours'
     order by entregada_en desc limit 1;
  end if;

  insert into public.intentos_codigo (local_id, user_id, codigo, exito)
  values (p_local, v_user, p_codigo, v_orden.id is not null and v_orden.estado = 'pagada');

  if v_orden.id is null then
    return jsonb_build_object('resultado', 'no_existe',
      'quedan', v_cfg.intentos_codigo_max - v_fallos - 1);
  end if;
  select * into v_pub from public.publicaciones where id = v_orden.publicacion_id;
  select coalesce(nombre, 'Cliente') into v_cliente from public.perfiles where id = v_orden.cliente_id;
  return jsonb_build_object(
    'resultado', case when v_orden.estado = 'entregada' then 'usada' else 'ok' end,
    'orden', jsonb_build_object(
      'id', v_orden.id, 'numero', v_orden.numero, 'cliente', v_cliente, 'caja', v_pub.nombre,
      'cantidad', v_orden.cantidad, 'total', v_orden.total, 'metodo', v_orden.metodo,
      'entregada_en', v_orden.entregada_en));
end;
$$;

create or replace function public.entregar(p_orden uuid)
returns public.ordenes
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cfg public.config := public.cfg();
  v_orden public.ordenes;
  v_perfil public.perfiles;
begin
  select * into v_orden from public.ordenes where id = p_orden for update;
  if v_orden.id is null then
    perform public._error('No encontramos esta orden.');
  end if;
  perform public._requiere_miembro(v_orden.local_id);
  if v_orden.estado = 'entregada' then
    perform public._error('Esta caja ya se entregó.');
  end if;
  if v_orden.estado <> 'pagada' then
    perform public._error('Esta orden no está pagada.');
  end if;
  update public.ordenes set estado = 'entregada', entregada_en = now(), cerrada_en = now()
   where id = v_orden.id
  returning * into v_orden;

  -- Pana invita pana: el primer rescate de un referido le da crédito a quien lo invitó.
  select * into v_perfil from public.perfiles where id = v_orden.cliente_id;
  if v_cfg.referidos_activos
     and v_perfil.referido_por is not null
     and (v_perfil.telefono_verificado or not v_cfg.referidos_requieren_telefono)
     and not exists (select 1 from public.ordenes
                      where cliente_id = v_orden.cliente_id and estado = 'entregada' and id <> v_orden.id) then
    insert into public.creditos (user_id, monto, motivo, referido_id)
    values (v_perfil.referido_por, v_cfg.credito_referido, 'Pana invita pana', v_orden.cliente_id)
    on conflict (referido_id) do nothing;
  end if;
  return v_orden;
end;
$$;

create or replace function public.responder_resena(p_resena uuid, p_texto text)
returns public.resenas
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_res public.resenas;
begin
  select * into v_res from public.resenas where id = p_resena;
  if v_res.id is null then
    perform public._error('No encontramos esa reseña.');
  end if;
  perform public._requiere_miembro(v_res.local_id);
  if char_length(trim(p_texto)) not between 1 and 500 then
    perform public._error('La respuesta tiene que tener entre 1 y 500 caracteres.');
  end if;
  update public.resenas set respuesta = trim(p_texto), respondida_en = now() where id = p_resena
  returning * into v_res;
  return v_res;
end;
$$;

create or replace function public.reportar_resena(p_resena uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_local uuid;
begin
  select local_id into v_local from public.resenas where id = p_resena;
  perform public._requiere_miembro(v_local);
  update public.resenas set reportada = true where id = p_resena;
end;
$$;

create or replace function public.resolver_reporte(p_reporte uuid, p_solucion public.estado_reporte)
returns public.reportes
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rep public.reportes;
begin
  select * into v_rep from public.reportes where id = p_reporte for update;
  if v_rep.id is null then
    perform public._error('No encontramos ese reporte.');
  end if;
  perform public._requiere_miembro(v_rep.local_id);
  if p_solucion not in ('repuesta', 'reembolsada', 'en_revision') then
    perform public._error('Elige reponer la caja, devolver el dinero o pedir que Salvao revise.');
  end if;
  if v_rep.estado <> 'abierto' then
    perform public._error('Este reporte ya tiene una solución.');
  end if;
  update public.reportes
     set estado = p_solucion, resuelto_en = case when p_solucion = 'en_revision' then null else now() end
   where id = p_reporte
  returning * into v_rep;
  return v_rep;
end;
$$;

-- =====================================================================
-- ESTADOS DE CUENTA
-- =====================================================================

-- Inicio del período de cobro que contiene una fecha.
create or replace function public._inicio_periodo(p_fecha date, p_ciclo public.ciclo_cobro)
returns date
language sql
immutable
set search_path = ''
as $$
  select case
    when p_ciclo = 'mensual' or extract(day from p_fecha) <= 15 then date_trunc('month', p_fecha)::date
    else (date_trunc('month', p_fecha) + interval '15 days')::date
  end
$$;

create or replace function public._fin_periodo(p_inicio date, p_ciclo public.ciclo_cobro)
returns date
language sql
immutable
set search_path = ''
as $$
  select case
    when p_ciclo = 'quincenal' and extract(day from p_inicio) = 1 then p_inicio + 14
    else (date_trunc('month', p_inicio) + interval '1 month - 1 day')::date
  end
$$;

-- Calcula lo que el local le debe a Salvao en un rango de fechas.
-- Cuentan como vendidas las cajas entregadas y las pagadas que el cliente no retiró.
-- La membresía se cobra en el período que incluye el día 1 del mes (mensual)
-- o el aniversario del alta (anual); el primer mes incompleto no paga membresía.
create or replace function public._calcular_periodo(p_local uuid, p_desde date, p_hasta date)
returns table (cajas int, vendido numeric, comision numeric, membresia numeric, creditos numeric, total numeric)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_cfg public.config := public.cfg();
  v_local public.locales;
  v_alta date;
  v_aniv date;
begin
  select * into v_local from public.locales where id = p_local;
  v_alta := (v_local.creado_en at time zone 'America/Caracas')::date;

  select coalesce(sum(o.cantidad), 0)::int, coalesce(sum(o.subtotal), 0), coalesce(sum(o.credito_usado), 0)
    into cajas, vendido, creditos
    from public.ordenes o
    join public.publicaciones p on p.id = o.publicacion_id
   where o.local_id = p_local
     and o.estado in ('entregada', 'no_retirada')
     and p.fecha between p_desde and p_hasta
     -- Si el local le devolvió el dinero al cliente por un reporte, esa venta no cuenta.
     and not exists (select 1 from public.reportes r where r.orden_id = o.id and r.estado = 'reembolsada');

  comision := round(vendido * v_cfg.comision, 2);

  if v_local.membresia = 'mensual' then
    membresia := case when exists (
        select 1 from generate_series(p_desde, p_hasta, interval '1 day') d
         where extract(day from d) = 1 and d::date > v_alta)
      then v_cfg.membresia_mensual else 0 end;
  else
    membresia := 0;
    for i in 0 .. 1 loop
      v_aniv := (v_alta + make_interval(years => extract(year from p_desde)::int - extract(year from v_alta)::int + i))::date;
      if v_aniv between p_desde and p_hasta then
        membresia := v_cfg.membresia_anual;
      end if;
    end loop;
  end if;

  total := greatest(comision + membresia - creditos, 0);
  return next;
end;
$$;

-- Lo que lleva acumulado el local en el período en curso (para el panel).
create or replace function public.periodo_actual(p_local uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_local public.locales;
  v_desde date;
  v_hasta date;
  r record;
begin
  perform public._requiere_miembro(p_local);
  select * into v_local from public.locales where id = p_local;
  v_desde := greatest(public._inicio_periodo(public.hoy_caracas(), v_local.ciclo_cobro),
                      (v_local.creado_en at time zone 'America/Caracas')::date);
  v_hasta := public._fin_periodo(public._inicio_periodo(public.hoy_caracas(), v_local.ciclo_cobro), v_local.ciclo_cobro);
  select * into r from public._calcular_periodo(p_local, v_desde, v_hasta);
  return jsonb_build_object('desde', v_desde, 'hasta', v_hasta, 'cajas', r.cajas, 'vendido', r.vendido,
    'comision', r.comision, 'membresia', r.membresia, 'creditos', r.creditos, 'total', r.total);
end;
$$;

-- Tarea diaria: cierra los períodos vencidos, marca los atrasados y oculta
-- de la app a los locales que no pagaron a tiempo.
create or replace function public.cerrar_estados_cuenta()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cfg public.config := public.cfg();
  v_hoy date := public.hoy_caracas();
  v_local public.locales;
  v_desde date;
  v_hasta date;
  v_ultimo date;
  r record;
begin
  for v_local in select * from public.locales where estado <> 'suspendido' loop
    select max(hasta) into v_ultimo from public.estados_cuenta where local_id = v_local.id;
    v_desde := coalesce(v_ultimo + 1, (v_local.creado_en at time zone 'America/Caracas')::date);
    loop
      v_hasta := public._fin_periodo(public._inicio_periodo(v_desde, v_local.ciclo_cobro), v_local.ciclo_cobro);
      exit when v_hasta >= v_hoy; -- el período todavía está en curso
      select * into r from public._calcular_periodo(v_local.id, v_desde, v_hasta);
      insert into public.estados_cuenta (local_id, desde, hasta, cajas, vendido, comision, membresia, creditos, total, vence, estado)
      values (v_local.id, v_desde, v_hasta, r.cajas, r.vendido, r.comision, r.membresia, r.creditos, r.total,
              v_hasta + 1 + v_cfg.dias_para_pagar,
              case when r.total = 0 then 'pagado' else 'por_pagar' end::public.estado_cuenta_estado)
      on conflict (local_id, desde) do nothing;
      v_desde := v_hasta + 1;
    end loop;
  end loop;

  update public.estados_cuenta set estado = 'vencido'
   where estado = 'por_pagar' and vence < v_hoy;

  update public.locales l set estado = 'oculto_por_pago'
   where l.estado = 'activo'
     and exists (select 1 from public.estados_cuenta e where e.local_id = l.id and e.estado = 'vencido');
end;
$$;

-- El local avisa que ya le pagó a Salvao.
create or replace function public.reportar_pago_estado_cuenta(p_estado uuid, p_metodo public.metodo_pago, p_referencia text)
returns public.estados_cuenta
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ec public.estados_cuenta;
begin
  select * into v_ec from public.estados_cuenta where id = p_estado for update;
  if v_ec.id is null then
    perform public._error('No encontramos ese estado de cuenta.');
  end if;
  perform public._requiere_miembro(v_ec.local_id);
  if v_ec.estado not in ('por_pagar', 'vencido') then
    perform public._error('Este estado de cuenta no tiene pagos pendientes.');
  end if;
  if char_length(trim(p_referencia)) not between 4 and 40 then
    perform public._error('Escribe la referencia del pago.');
  end if;
  update public.estados_cuenta
     set estado = 'pago_reportado', pago_metodo = p_metodo, pago_referencia = trim(p_referencia), pago_reportado_en = now()
   where id = p_estado
  returning * into v_ec;
  return v_ec;
end;
$$;

-- =====================================================================
-- ADMIN (equipo de Salvao)
-- =====================================================================

create or replace function public.aprobar_solicitud(p_solicitud uuid, p_categoria text, p_direccion text)
returns public.locales
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sol public.solicitudes_aliado;
  v_local public.locales;
begin
  perform public._requiere_admin();
  select * into v_sol from public.solicitudes_aliado where id = p_solicitud for update;
  if v_sol.id is null or v_sol.estado <> 'pendiente' then
    perform public._error('Esta solicitud ya fue procesada.');
  end if;
  insert into public.locales (nombre, tipo, categoria, zona, direccion, whatsapp, membresia, ciclo_cobro)
  values (v_sol.nombre, v_sol.tipo, p_categoria, v_sol.zona, p_direccion, v_sol.whatsapp, v_sol.membresia, v_sol.ciclo_cobro)
  returning * into v_local;
  insert into public.local_miembros (local_id, user_id, rol) values (v_local.id, v_sol.user_id, 'dueno');
  update public.solicitudes_aliado set estado = 'aprobada', local_id = v_local.id where id = v_sol.id;
  return v_local;
end;
$$;

create or replace function public.rechazar_solicitud(p_solicitud uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public._requiere_admin();
  update public.solicitudes_aliado set estado = 'rechazada' where id = p_solicitud and estado = 'pendiente';
end;
$$;

create or replace function public.confirmar_pago_estado_cuenta(p_estado uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ec public.estados_cuenta;
begin
  perform public._requiere_admin();
  update public.estados_cuenta set estado = 'pagado', pagado_en = now()
   where id = p_estado and estado in ('por_pagar', 'vencido', 'pago_reportado')
  returning * into v_ec;
  if v_ec.id is null then
    perform public._error('Este estado de cuenta no tiene pagos pendientes.');
  end if;
  -- Si ya no debe nada vencido, el local vuelve a aparecer en la app.
  update public.locales l set estado = 'activo'
   where l.id = v_ec.local_id and l.estado = 'oculto_por_pago'
     and not exists (select 1 from public.estados_cuenta e where e.local_id = l.id and e.estado = 'vencido');
end;
$$;

create or replace function public.cambiar_estado_local(p_local uuid, p_estado public.estado_local)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public._requiere_admin();
  update public.locales set estado = p_estado where id = p_local;
end;
$$;

-- =====================================================================
-- TAREAS PROGRAMADAS (solo el servidor; no se exponen a la app)
-- =====================================================================

-- Se acabaron los 10 minutos sin reportar pago (o tras un "no lo encuentro").
create or replace function public.expirar_apartados()
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_orden public.ordenes;
  n int := 0;
begin
  for v_orden in
    select * from public.ordenes
     where estado in ('apartada', 'rechazada') and apartada_hasta < now() and cerrada_en is null
     for update skip locked
  loop
    update public.ordenes set estado = case when estado = 'apartada' then 'expirada'::public.estado_orden else estado end,
                              cerrada_en = now()
     where id = v_orden.id;
    perform public._liberar_orden(v_orden);
    n := n + 1;
  end loop;
  return n;
end;
$$;

-- Pagadas que no se retiraron: 30 minutos después del fin del horario de retiro.
create or replace function public.marcar_no_retiradas()
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  n int;
begin
  update public.ordenes o set estado = 'no_retirada', cerrada_en = now()
    from public.publicaciones p
   where p.id = o.publicacion_id and o.estado = 'pagada' and p.retiro_fin < now() - interval '30 minutes';
  get diagnostics n = row_count;
  return n;
end;
$$;

-- =====================================================================
-- Permisos de ejecución
-- =====================================================================
grant execute on function
  public.hoy_caracas(), public.tasa_vigente(), public.cfg()
  to anon, authenticated;

grant execute on function
  public.es_admin(), public.es_miembro(uuid), public.es_dueno(uuid),
  public.aceptar_terminos(text), public.usar_codigo_referido(text),
  public.reservar(uuid, int, boolean), public.datos_pago_de_orden(uuid),
  public.reportar_pago(uuid, public.metodo_pago, text), public.cancelar_apartado(uuid),
  public.calificar(uuid, int, text), public.reportar_problema(uuid, text, text, text),
  public.enviar_solicitud(text, text, text, text, public.membresia, public.ciclo_cobro),
  public.mi_local(uuid), public.actualizar_local(uuid, jsonb),
  public.guardar_plantilla(uuid, uuid, text, text, numeric, numeric, time, time), public.archivar_plantilla(uuid),
  public.publicar(uuid, date, int), public.cancelar_publicacion(uuid),
  public.confirmar_pago(uuid), public.rechazar_pago(uuid),
  public.validar_codigo(uuid, text), public.entregar(uuid),
  public.responder_resena(uuid, text), public.reportar_resena(uuid), public.resolver_reporte(uuid, public.estado_reporte),
  public.periodo_actual(uuid), public.reportar_pago_estado_cuenta(uuid, public.metodo_pago, text),
  public.aprobar_solicitud(uuid, text, text), public.rechazar_solicitud(uuid),
  public.confirmar_pago_estado_cuenta(uuid), public.cambiar_estado_local(uuid, public.estado_local)
  to authenticated;

-- Las políticas RLS llaman a estas funciones auxiliares.
grant execute on function public.es_miembro(uuid), public.es_dueno(uuid), public.es_admin() to anon;

-- Supabase da permisos por defecto a anon/authenticated sobre funciones nuevas.
-- Los quitamos todos y dejamos solo los de arriba (defensa en profundidad).
revoke execute on all functions in schema public from public, anon;
grant execute on function public.hoy_caracas(), public.tasa_vigente(), public.cfg(),
  public.es_miembro(uuid), public.es_dueno(uuid), public.es_admin() to anon;
revoke execute on function
  public._error(text), public._requiere_usuario(), public._requiere_miembro(uuid), public._requiere_admin(),
  public._liberar_orden(public.ordenes), public._nuevo_codigo(uuid), public._calcular_periodo(uuid, date, date),
  public._inicio_periodo(date, public.ciclo_cobro), public._fin_periodo(date, public.ciclo_cobro),
  public.crear_perfil(), public.proteger_perfil(),
  public.expirar_apartados(), public.marcar_no_retiradas(), public.cerrar_estados_cuenta()
  from authenticated;
