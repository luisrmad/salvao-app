-- =====================================================================
-- Vistas de lectura para la app del cliente
-- =====================================================================

-- Locales con su calificación (solo reseñas visibles). security_invoker:
-- la vista respeta las políticas RLS de quien consulta.
create view public.locales_publicos with (security_invoker = true) as
select
  l.id, l.nombre, l.tipo, l.categoria, l.zona, l.direccion, l.lat, l.lng, l.horario, l.whatsapp, l.foto_url,
  coalesce(round(avg(r.estrellas)::numeric, 1), 0)::float8 as rating,
  count(r.id)::int as resenas
from public.locales l
left join public.resenas r on r.local_id = l.id and not r.oculta
where l.estado = 'activo'
group by l.id;

grant select on public.locales_publicos to anon, authenticated;

-- Top 10 del mes: mejor promedio con al menos 3 reseñas de cajas retiradas este mes.
create or replace function public.top_del_mes()
returns table (local_id uuid, puesto int, rating float8, resenas int)
language sql
stable
security definer
set search_path = ''
as $$
  select r.local_id,
         (row_number() over (order by avg(r.estrellas) desc, count(*) desc))::int,
         round(avg(r.estrellas)::numeric, 1)::float8,
         count(*)::int
    from public.resenas r
    join public.locales l on l.id = r.local_id and l.estado = 'activo'
   where not r.oculta
     and r.creado_en >= date_trunc('month', now() at time zone 'America/Caracas') at time zone 'America/Caracas'
   group by r.local_id
  having count(*) >= 3
   order by 2
   limit 10
$$;
grant execute on function public.top_del_mes() to anon, authenticated;

-- Resumen de "Mi impacto" y racha semanal para el Perfil.
create or replace function public.mi_resumen()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user uuid := public._requiere_usuario();
  v_cajas int;
  v_ahorro numeric;
  v_racha int := 0;
  v_semana date := date_trunc('week', public.hoy_caracas())::date;
  v_credito numeric;
  v_panas int;
begin
  select coalesce(sum(o.cantidad), 0), coalesce(sum((p.precio_vitrina - p.precio) * o.cantidad), 0)
    into v_cajas, v_ahorro
    from public.ordenes o join public.publicaciones p on p.id = o.publicacion_id
   where o.cliente_id = v_user and o.estado = 'entregada';

  -- Semanas seguidas (hasta esta o la pasada) con al menos una caja retirada.
  if not exists (select 1 from public.ordenes where cliente_id = v_user and estado = 'entregada'
                  and (entregada_en at time zone 'America/Caracas')::date >= v_semana) then
    v_semana := v_semana - 7;
  end if;
  while exists (select 1 from public.ordenes where cliente_id = v_user and estado = 'entregada'
                 and (entregada_en at time zone 'America/Caracas')::date between v_semana and v_semana + 6) loop
    v_racha := v_racha + 1;
    v_semana := v_semana - 7;
  end loop;

  select coalesce(sum(monto), 0) into v_credito from public.creditos where user_id = v_user and orden_uso is null;
  select count(*) into v_panas from public.creditos where user_id = v_user and referido_id is not null;

  return jsonb_build_object('cajas', v_cajas, 'ahorro', v_ahorro, 'racha_semanas', v_racha,
                            'credito_disponible', v_credito, 'panas', v_panas);
end;
$$;
revoke execute on function public.mi_resumen() from public, anon;
grant execute on function public.mi_resumen() to authenticated;
