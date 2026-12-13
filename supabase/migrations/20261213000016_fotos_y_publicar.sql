-- =====================================================================
-- Fotos del local y requisitos para publicar (Andrea, 13 dic 2026)
-- - Cada local tiene logo (su foto de perfil) y foto de la fachada (foto_url),
--   para que el cliente lo reconozca al ir a retirar. Las sube el dueño desde
--   su panel; un admin también puede subirlas o cambiarlas.
-- - No se puede publicar una caja sin descripción ni sin datos de pago
--   (Pago Móvil completo o Zelle), porque el cliente no tendría cómo pagar.
-- =====================================================================

alter table public.locales add column if not exists logo_url text;

grant select (logo_url) on public.locales to anon, authenticated;

create or replace view public.locales_publicos with (security_invoker = true) as
select
  l.id, l.nombre, l.tipo, l.categoria, l.zona, l.direccion, l.lat, l.lng, l.horario, l.whatsapp, l.foto_url,
  coalesce(round(avg(r.estrellas)::numeric, 1), 0)::float8 as rating,
  count(r.id)::int as resenas,
  l.logo_url
from public.locales l
left join public.resenas r on r.local_id = l.id and not r.oculta
where l.estado = 'activo'
group by l.id;

-- Bucket público: las fotos se ven en la app sin sesión. Cada local sube a su carpeta <local_id>/.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('locales', 'locales', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create or replace function public._puede_editar_fotos(p_carpeta text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.es_admin() or exists (
    select 1 from public.local_miembros
     where local_id::text = p_carpeta and user_id = auth.uid() and rol = 'dueno'
  )
$$;

create policy "subir fotos del local" on storage.objects for insert to authenticated
  with check (bucket_id = 'locales' and public._puede_editar_fotos((storage.foldername(name))[1]));
create policy "borrar fotos del local" on storage.objects for delete to authenticated
  using (bucket_id = 'locales' and public._puede_editar_fotos((storage.foldername(name))[1]));

-- Las URLs de fotos solo pueden apuntar a la carpeta del propio local en ese bucket.
create or replace function public._validar_fotos_local()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_patron text := '^https://[a-z0-9.-]+/storage/v1/object/public/locales/' || new.id::text || '/[A-Za-z0-9._-]+$';
begin
  if new.logo_url is not null and new.logo_url is distinct from (case when tg_op = 'UPDATE' then old.logo_url end)
     and new.logo_url !~ v_patron then
    raise exception 'El logo tiene que subirse desde Salvao.' using errcode = 'P0001';
  end if;
  if new.foto_url is not null and new.foto_url is distinct from (case when tg_op = 'UPDATE' then old.foto_url end)
     and new.foto_url !~ v_patron then
    raise exception 'La foto del local tiene que subirse desde Salvao.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger validar_fotos_local before insert or update of logo_url, foto_url on public.locales
  for each row execute function public._validar_fotos_local();

-- Mismo actualizar_local de siempre, ahora también con logo_url.
create or replace function public.actualizar_local(p_local uuid, p_cambios jsonb)
returns public.locales
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_local public.locales;
  v_permitidos text[] := array['nombre', 'direccion', 'horario', 'whatsapp', 'foto_url', 'logo_url', 'lat', 'lng',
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
    logo_url = case when p_cambios ? 'logo_url' then p_cambios ->> 'logo_url' else l.logo_url end,
    lat = case when p_cambios ? 'lat' then (p_cambios ->> 'lat')::double precision else l.lat end,
    lng = case when p_cambios ? 'lng' then (p_cambios ->> 'lng')::double precision else l.lng end,
    pago_movil_banco = case when p_cambios ? 'pago_movil_banco' then p_cambios ->> 'pago_movil_banco' else l.pago_movil_banco end,
    pago_movil_telefono = case when p_cambios ? 'pago_movil_telefono' then p_cambios ->> 'pago_movil_telefono' else l.pago_movil_telefono end,
    pago_movil_rif = case when p_cambios ? 'pago_movil_rif' then p_cambios ->> 'pago_movil_rif' else l.pago_movil_rif end,
    zelle_correo = case when p_cambios ? 'zelle_correo' then p_cambios ->> 'zelle_correo' else l.zelle_correo end,
    titular = case when p_cambios ? 'titular' then p_cambios ->> 'titular' else l.titular end,
    ciclo_cobro = coalesce((p_cambios ->> 'ciclo_cobro')::public.ciclo_cobro, l.ciclo_cobro),
    membresia = coalesce((p_cambios ->> 'membresia')::public.membresia, l.membresia)
  where l.id = p_local
  returning * into v_local;
  return v_local;
end;
$$;

-- El admin pone o cambia el logo o la foto de un local (queda en el registro de acciones).
create or replace function public.admin_fotos_local(p_local uuid, p_campo text, p_url text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.es_admin() then
    perform public._error('Solo el equipo de Salvao puede hacer esto.');
  end if;
  if p_campo = 'logo_url' then
    update public.locales set logo_url = p_url where id = p_local;
  elsif p_campo = 'foto_url' then
    update public.locales set foto_url = p_url where id = p_local;
  else
    perform public._error('Campo no válido.');
  end if;
  if not found then
    perform public._error('No encontramos ese local.');
  end if;
  insert into public.admin_acciones (admin_id, accion, objetivo_tipo, objetivo_id, motivo)
  values (auth.uid(), case when p_campo = 'logo_url' then 'cambiar_logo' else 'cambiar_foto' end, 'local', p_local, null);
end;
$$;
revoke all on function public.admin_fotos_local(uuid, text, text) from public, anon;
grant execute on function public.admin_fotos_local(uuid, text, text) to authenticated;

-- Publicar: igual que antes, pero exige descripción y datos de pago al poner cajas a la venta.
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
