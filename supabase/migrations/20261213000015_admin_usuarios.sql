-- =====================================================================
-- Admin: usuarios (ver, suspender, reactivar) y registro de acciones.
-- Pedido de Andrea (13 dic 2026). El admin ve lo mínimo para resolver
-- problemas; no puede editar datos del usuario ni ver su ubicación.
-- =====================================================================

alter table public.perfiles
  add column suspendido_en timestamptz,
  add column motivo_suspension text check (char_length(motivo_suspension) <= 300);

-- Registro de lo que hace el equipo (quién, qué, a quién, por qué).
-- Sin políticas: solo se lee y escribe por funciones del servidor.
create table public.admin_acciones (
  id bigint generated always as identity primary key,
  admin_id uuid references auth.users (id) on delete set null,
  accion text not null,
  objetivo_tipo text not null check (objetivo_tipo in ('usuario', 'local')),
  objetivo_id uuid not null,
  motivo text check (char_length(motivo) <= 300),
  creado_en timestamptz not null default now()
);
create index admin_acciones_objetivo on public.admin_acciones (objetivo_tipo, objetivo_id, creado_en desc);
alter table public.admin_acciones enable row level security;
revoke all on public.admin_acciones from anon, authenticated;

-- ---------------------------------------------------------------------
-- Lista de usuarios (clientes de la app) con búsqueda por correo o nombre
-- ---------------------------------------------------------------------
create or replace function public.admin_usuarios(p_buscar text default '')
returns table (
  id uuid, nombre text, correo text, creado_en timestamptz, ultimo_acceso timestamptz,
  ordenes int, retiradas int, sin_pagar int, resenas int, resenas_ocultas int, reportes int,
  es_admin boolean, es_aliado boolean, suspendido_en timestamptz, motivo_suspension text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  q text := '%' || lower(coalesce(trim(p_buscar), '')) || '%';
begin
  perform public._requiere_admin();
  return query
    select p.id, p.nombre, u.email::text, p.creado_en, u.last_sign_in_at,
           (select count(*)::int from public.ordenes o where o.cliente_id = p.id),
           (select count(*)::int from public.ordenes o where o.cliente_id = p.id and o.estado = 'entregada'),
           (select count(*)::int from public.ordenes o where o.cliente_id = p.id and o.estado = 'expirada'),
           (select count(*)::int from public.resenas r where r.cliente_id = p.id),
           (select count(*)::int from public.resenas r where r.cliente_id = p.id and r.oculta),
           (select count(*)::int from public.reportes r where r.cliente_id = p.id),
           p.es_admin,
           exists (select 1 from public.local_miembros m where m.user_id = p.id),
           p.suspendido_en, p.motivo_suspension
      from public.perfiles p
      join auth.users u on u.id = p.id
     where lower(coalesce(u.email, '')) like q or lower(coalesce(p.nombre, '')) like q
     order by p.suspendido_en desc nulls last, p.creado_en desc
     limit 100;
end;
$$;

-- ---------------------------------------------------------------------
-- Suspender / reactivar (motivo obligatorio, queda en el registro)
-- ---------------------------------------------------------------------
create or replace function public.admin_suspender_usuario(p_usuario uuid, p_suspender boolean, p_motivo text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := public._requiere_admin();
  v_motivo text := trim(coalesce(p_motivo, ''));
  v_perfil public.perfiles;
begin
  if char_length(v_motivo) < 5 then
    perform public._error('Escribe el motivo (al menos 5 letras).');
  end if;
  select * into v_perfil from public.perfiles where id = p_usuario for update;
  if v_perfil.id is null then
    perform public._error('No encontramos a ese usuario.');
  end if;
  if p_usuario = v_admin then
    perform public._error('No puedes suspender tu propia cuenta.');
  end if;
  if v_perfil.es_admin then
    perform public._error('Es parte del equipo de Salvao: quítale el acceso de admin primero.');
  end if;

  if p_suspender then
    update public.perfiles set suspendido_en = now(), motivo_suspension = left(v_motivo, 300) where id = p_usuario;
    -- Las cajas que tenía apartadas sin pagar vuelven a estar disponibles.
    perform public._liberar_orden(o) from public.ordenes o where o.cliente_id = p_usuario and o.estado = 'apartada';
  else
    update public.perfiles set suspendido_en = null, motivo_suspension = null where id = p_usuario;
  end if;

  insert into public.admin_acciones (admin_id, accion, objetivo_tipo, objetivo_id, motivo)
  values (v_admin, case when p_suspender then 'suspender' else 'reactivar' end, 'usuario', p_usuario, left(v_motivo, 300));
end;
$$;

-- Historial de acciones sobre un usuario o local.
create or replace function public.admin_historial(p_tipo text, p_id uuid)
returns table (accion text, motivo text, admin text, creado_en timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public._requiere_admin();
  return query
    select a.accion, a.motivo, coalesce(u.email::text, 'Admin borrado'), a.creado_en
      from public.admin_acciones a
      left join auth.users u on u.id = a.admin_id
     where a.objetivo_tipo = p_tipo and a.objetivo_id = p_id
     order by a.creado_en desc
     limit 20;
end;
$$;

-- Cambios de estado de locales hechos por el equipo también quedan registrados.
create or replace function public._registrar_estado_local()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.estado is distinct from old.estado and auth.uid() is not null and public.es_admin() then
    insert into public.admin_acciones (admin_id, accion, objetivo_tipo, objetivo_id, motivo)
    values (auth.uid(), 'estado_' || new.estado::text, 'local', new.id, null);
  end if;
  return new;
end;
$$;
create trigger locales_registrar_estado after update of estado on public.locales
  for each row execute function public._registrar_estado_local();

-- ---------------------------------------------------------------------
-- Una cuenta suspendida no puede reservar ni escribir reseñas o reportes.
-- ---------------------------------------------------------------------
create or replace function public._bloquear_suspendidos()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.perfiles where id = new.cliente_id and suspendido_en is not null) then
    perform public._error('Tu cuenta está suspendida. Si crees que es un error, escríbenos a soporte.');
  end if;
  return new;
end;
$$;
create trigger ordenes_bloquear_suspendidos before insert on public.ordenes
  for each row execute function public._bloquear_suspendidos();
create trigger resenas_bloquear_suspendidos before insert on public.resenas
  for each row execute function public._bloquear_suspendidos();
create trigger reportes_bloquear_suspendidos before insert on public.reportes
  for each row execute function public._bloquear_suspendidos();


revoke execute on function
  public.admin_usuarios(text),
  public.admin_suspender_usuario(uuid, boolean, text),
  public.admin_historial(text, uuid),
  public._registrar_estado_local(),
  public._bloquear_suspendidos()
from public, anon;

grant execute on function
  public.admin_usuarios(text),
  public.admin_suspender_usuario(uuid, boolean, text),
  public.admin_historial(text, uuid)
to authenticated;

revoke execute on function public._registrar_estado_local(), public._bloquear_suspendidos() from authenticated;
