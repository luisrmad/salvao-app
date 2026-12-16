-- =====================================================================
-- Pedidos de Andrea (16 dic 2026):
--  * Top del mes: los locales con más cajas compradas en el mes (podio de 3 y lista hasta 10).
--  * Cuando un local favorito publica una caja, le llega una notificación al celular
--    (push de Expo). No se guarda en "Avisos" de la app.
-- =====================================================================

-- Top del mes por cajas compradas (pagadas, retiradas o no retiradas), en hora de Caracas.
-- Empate: mejor calificación del mes.
drop function if exists public.top_del_mes();
create function public.top_del_mes()
returns table (local_id uuid, puesto int, cajas int, rating float8, resenas int)
language sql
stable
security definer
set search_path = ''
as $$
  with compras as (
    select o.local_id, sum(o.cantidad)::int as cajas
      from public.ordenes o
     where o.estado in ('pagada', 'entregada', 'no_retirada')
       and o.pagada_en >= date_trunc('month', now() at time zone 'America/Caracas') at time zone 'America/Caracas'
     group by o.local_id
  ), notas as (
    select r.local_id, round(avg(r.estrellas)::numeric, 1)::float8 as rating, count(*)::int as resenas
      from public.resenas r
     where not r.oculta
       and r.creado_en >= date_trunc('month', now() at time zone 'America/Caracas') at time zone 'America/Caracas'
     group by r.local_id
  )
  select c.local_id,
         (row_number() over (order by c.cajas desc, coalesce(n.rating, 0) desc, l.nombre))::int,
         c.cajas,
         n.rating,
         coalesce(n.resenas, 0)
    from compras c
    join public.locales l on l.id = c.local_id and l.estado = 'activo'
    left join notas n on n.local_id = c.local_id
   order by 2
   limit 10
$$;
grant execute on function public.top_del_mes() to anon, authenticated;

-- Tokens de notificaciones push (uno por teléfono). Solo se manejan con las funciones de abajo.
create table if not exists public.push_tokens (
  token text primary key check (token ~ '^Expo(nent)?PushToken\[[A-Za-z0-9_-]+\]$'),
  user_id uuid not null references auth.users (id) on delete cascade,
  plataforma text check (plataforma in ('ios', 'android')),
  actualizado_en timestamptz not null default now()
);
create index if not exists push_tokens_user on public.push_tokens (user_id);
alter table public.push_tokens enable row level security;
revoke all on public.push_tokens from anon, authenticated;

create or replace function public.guardar_push_token(p_token text, p_plataforma text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := public._requiere_usuario();
begin
  if p_token is null or p_token !~ '^Expo(nent)?PushToken\[[A-Za-z0-9_-]+\]$' then
    perform public._error('Token de notificaciones no válido.');
  end if;
  -- Si el teléfono cambió de cuenta, el token pasa a la cuenta nueva.
  insert into public.push_tokens (token, user_id, plataforma)
  values (p_token, v_user, nullif(p_plataforma, ''))
  on conflict (token) do update set user_id = v_user, plataforma = excluded.plataforma, actualizado_en = now();
end;
$$;
revoke execute on function public.guardar_push_token(text, text) from public, anon;
grant execute on function public.guardar_push_token(text, text) to authenticated;

create or replace function public.borrar_push_token(p_token text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.push_tokens where token = p_token and user_id = auth.uid();
$$;
revoke execute on function public.borrar_push_token(text) from public, anon;
grant execute on function public.borrar_push_token(text) to authenticated;

-- Una sola notificación por publicación: la primera vez que tiene cajas disponibles.
alter table public.publicaciones add column if not exists avisada_en timestamptz;

create or replace function public._avisar_favoritos()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_local public.locales;
  v_mensajes jsonb;
  v_cuando text;
begin
  if new.avisada_en is not null or new.cancelada or new.cantidad <= new.reservadas or new.retiro_fin <= now() then
    return new;
  end if;
  select * into v_local from public.locales where id = new.local_id;
  if v_local.id is null or v_local.estado <> 'activo' then
    return new;
  end if;
  new.avisada_en := now();

  v_cuando := case when new.fecha = public.hoy_caracas() then 'hoy' else 'mañana' end
    || ' de ' || ltrim(to_char(new.retiro_inicio at time zone 'America/Caracas', 'HH12:MI'), '0')
    || ' a ' || ltrim(to_char(new.retiro_fin at time zone 'America/Caracas', 'HH12:MI AM'), '0');

  -- Expo acepta hasta 100 mensajes por envío.
  for v_mensajes in
    select jsonb_agg(jsonb_build_object(
             'to', t.token,
             'sound', 'default',
             'title', v_local.nombre || ' publicó una caja',
             'body', new.nombre || '. Retira ' || v_cuando || '. ¡Apártala antes de que se acabe!',
             'data', jsonb_build_object('url', '/local/' || v_local.id)))
      from (
        select pt.token, (row_number() over ()) / 100 as lote
          from public.favoritos f
          join public.push_tokens pt on pt.user_id = f.user_id
         where f.local_id = new.local_id
      ) t
     group by t.lote
  loop
    perform net.http_post(
      url := 'https://exp.host/--/api/v2/push/send',
      headers := jsonb_build_object('content-type', 'application/json', 'accept', 'application/json'),
      body := v_mensajes,
      timeout_milliseconds := 10000);
  end loop;
  return new;
end;
$$;
revoke execute on function public._avisar_favoritos() from public, anon, authenticated;

drop trigger if exists avisar_favoritos on public.publicaciones;
create trigger avisar_favoritos
  before insert or update of cantidad, cancelada on public.publicaciones
  for each row execute function public._avisar_favoritos();
