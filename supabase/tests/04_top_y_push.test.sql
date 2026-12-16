-- Pruebas: top del mes por cajas compradas y notificación push a quien tiene el local en favoritos.
begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

-- Registro de lo que se enviaría a Expo (en la prueba no sale nada a internet).
create table pg_temp.enviados (url text, body jsonb);
create or replace function net.http_post(url text, headers jsonb default null, body jsonb default null, timeout_milliseconds integer default null)
returns bigint language plpgsql as $$
begin
  insert into pg_temp.enviados values (url, body);
  return 1;
end $$;

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000e1', 'dueno4@prueba.test', '{"full_name":"Dueño Cuatro"}'),
  ('00000000-0000-0000-0000-0000000000e2', 'fan4@prueba.test', '{"full_name":"Fan Cuatro"}'),
  ('00000000-0000-0000-0000-0000000000e3', 'otro4@prueba.test', '{"full_name":"Otro Cuatro"}');
insert into public.locales (id, nombre, tipo, categoria, zona, direccion, estado)
values ('00000000-0000-0000-0000-00000000f004', 'Panadería Cuatro', 'Panadería', 'Panaderías', 'Chacao', 'Calle 4', 'activo');
insert into public.local_miembros (local_id, user_id, rol)
values ('00000000-0000-0000-0000-00000000f004', '00000000-0000-0000-0000-0000000000e1', 'dueno');
insert into public.plantillas (id, local_id, nombre, descripcion, precio, precio_vitrina, inicio, fin) values
  ('00000000-0000-0000-0000-00000000e004', '00000000-0000-0000-0000-00000000f004', 'Caja de pan', 'Pan dulce y algo de la vitrina', 3, 10, '23:00', '23:59');
insert into public.favoritos (user_id, local_id) values
  ('00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-00000000f004');

create function pg_temp.como(p uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  perform set_config('role', 'authenticated', true);
end $$;

select pg_temp.como('00000000-0000-0000-0000-0000000000e2');
select lives_ok($$ select public.guardar_push_token('ExponentPushToken[abc123]', 'ios') $$, 'el cliente guarda su token');
select throws_ok($$ select public.guardar_push_token('cualquier cosa', 'ios') $$, 'P0001', 'Token de notificaciones no válido.',
  'un token raro se rechaza');
select throws_ok($$ select * from public.push_tokens $$, '42501', null, 'nadie lee los tokens directamente');
reset role;

-- El local publica (insert directo: las reglas de publicar ya tienen sus pruebas).
insert into public.publicaciones (local_id, plantilla_id, fecha, nombre, descripcion, precio, precio_vitrina, retiro_inicio, retiro_fin, cantidad)
values ('00000000-0000-0000-0000-00000000f004', '00000000-0000-0000-0000-00000000e004', public.hoy_caracas() + 1, 'Caja de pan', 'Pan dulce',
        3, 10, now() + interval '1 day', now() + interval '1 day 1 hour', 3);
select is((select count(*)::int from pg_temp.enviados), 1, 'se envía una notificación al publicar');
select is((select body -> 0 ->> 'to' from pg_temp.enviados), 'ExponentPushToken[abc123]', 'va al teléfono de quien lo tiene en favoritos');
select ok((select body -> 0 ->> 'title' from pg_temp.enviados) like 'Panadería Cuatro publicó una caja', 'el título nombra al local');

update public.publicaciones set cantidad = 5 where plantilla_id = '00000000-0000-0000-0000-00000000e004';
select is((select count(*)::int from pg_temp.enviados), 1, 'cambiar la cantidad no repite la notificación');

-- Top del mes: cuenta cajas compradas.
insert into public.ordenes (local_id, publicacion_id, cliente_id, cantidad, estado, precio_unitario, subtotal, total, total_bs, tasa_bcv, tasa_fecha, pagada_en, codigo_retiro, apartada_hasta)
select '00000000-0000-0000-0000-00000000f004', id, '00000000-0000-0000-0000-0000000000e3', 2, 'entregada', 3, 6, 6, 600, 100, public.hoy_caracas(), now(), '1234', now()
  from public.publicaciones where plantilla_id = '00000000-0000-0000-0000-00000000e004';
select is((select puesto from public.top_del_mes() where local_id = '00000000-0000-0000-0000-00000000f004'), 1, 'el local con compras sale en el top');
select is((select cajas from public.top_del_mes() where local_id = '00000000-0000-0000-0000-00000000f004'), 2, 'el top cuenta las cajas compradas');

select * from finish();
rollback;
