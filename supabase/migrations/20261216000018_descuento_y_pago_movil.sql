-- =====================================================================
-- Reglas de Andrea (15 dic 2026):
--  * Descuento mínimo de 30% (exactamente 30% sí se permite) y precio mayor que $0.
--  * Pago Móvil completo + titular obligatorio para publicar; Zelle es opcional.
--  * Los locales le pagan su estado de cuenta a Salvao solo por Pago Móvil.
-- =====================================================================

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
  if p_precio_vitrina is null or p_precio_vitrina <= 0 then
    perform public._error('Escribe el precio en vitrina de lo que trae la caja.');
  end if;
  if p_precio is null or p_precio <= 0 then
    perform public._error('La caja no puede costar $0. Escribe un precio mayor que cero.');
  end if;
  if p_precio >= p_precio_vitrina then
    perform public._error('El precio Salvao tiene que ser menor que el precio en vitrina.');
  end if;
  if round(p_precio, 2) > round(p_precio_vitrina * 0.70, 2) then
    perform public._error(format('El descuento tiene que ser de al menos 30%%: con $%s en vitrina, la caja puede costar hasta $%s.',
                                 to_char(round(p_precio_vitrina, 2), 'FM999990.00'), to_char(round(p_precio_vitrina * 0.70, 2), 'FM999990.00')));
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
  if p_cantidad > 0 then
    if char_length(btrim(coalesce(v_pl.descripcion, ''))) < 10 then
      perform public._error('Agrega una descripción a la caja antes de publicarla, para que el cliente sepa qué puede encontrar.');
    end if;
    if not exists (
      select 1 from public.locales l
       where l.id = v_pl.local_id
         and l.titular is not null
         and l.pago_movil_banco is not null and l.pago_movil_telefono is not null and l.pago_movil_rif is not null
    ) then
      perform public._error('Antes de publicar, agrega en "Datos del local" tu Pago Móvil (banco, teléfono y RIF o cédula) y el titular. Zelle es opcional.');
    end if;
    if v_pl.precio > round(v_pl.precio_vitrina * 0.70, 2) then
      perform public._error('Esta caja tiene menos de 30% de descuento. Edítala y baja el precio antes de publicarla.');
    end if;
    if not exists (
      select 1 from public.locales l where l.id = v_pl.local_id and l.logo_url is not null and l.foto_url is not null
    ) then
      perform public._error('Antes de publicar, sube el logo y una foto del local por fuera en "Datos del local".');
    end if;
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
  if p_metodo is distinct from 'pago_movil' then
    perform public._error('El estado de cuenta se paga a Salvao por Pago Móvil.');
  end if;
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
