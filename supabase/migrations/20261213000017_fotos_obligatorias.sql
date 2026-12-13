-- =====================================================================
-- Logo y foto de la fachada obligatorios para publicar (Andrea, 13 dic 2026):
-- con fotos reales la app se ve apetecible y el cliente reconoce el local.
-- =====================================================================

-- Publicar: igual que en la migración 16, más la exigencia de fotos.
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
         and ((l.pago_movil_banco is not null and l.pago_movil_telefono is not null and l.pago_movil_rif is not null)
              or l.zelle_correo is not null)
    ) then
      perform public._error('Antes de publicar, agrega en "Datos del local" dónde te pagan los clientes: Pago Móvil o Zelle, y el titular.');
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
