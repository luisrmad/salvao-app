-- Pruebas del backend: flujo completo de una caja y reglas de seguridad.
-- Se corren con: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(73);

-- ---------- Datos de prueba (como superusuario) ----------
-- Se parte de cero, sin los datos de ejemplo de seed.sql (todo se deshace al final).
truncate public.ordenes, public.publicaciones, public.plantillas, public.local_miembros, public.locales,
  public.tasas_bcv, public.solicitudes_aliado cascade;
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'admin@salvao.test', '{"full_name":"Admin Salvao"}'),
  ('00000000-0000-0000-0000-00000000000b', 'dueno@local.test', '{"full_name":"Dueño Panadería"}'),
  ('00000000-0000-0000-0000-00000000000c', 'mariana@cliente.test', '{"full_name":"Mariana Silva"}'),
  ('00000000-0000-0000-0000-00000000000d', 'jose@cliente.test', '{"full_name":"José Ramírez"}'),
  ('00000000-0000-0000-0000-00000000000e', 'otro@local.test', '{"full_name":"Otro Local"}');
update public.perfiles set es_admin = true where id = '00000000-0000-0000-0000-00000000000a';
insert into public.tasas_bcv (fecha, valor, fuente) values (public.hoy_caracas(), 41.5, 'prueba');

-- Atajo para actuar como un usuario.
-- aal2 = la sesión ya pasó el segundo factor (app de autenticación).
create function pg_temp.como(p uuid, aal text default 'aal1') returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated', 'aal', aal)::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
create function pg_temp.anonimo() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  perform set_config('role', 'anon', true);
end $$;
create function pg_temp.sistema() returns void language plpgsql as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', '', true);
end $$;

-- ---------- Alta de un local ----------
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select lives_ok($$ select public.enviar_solicitud('Panadería Prueba', 'Panadería', 'Chacao', '+584140000000', 'mensual', 'quincenal') $$,
  'un usuario envía la solicitud de aliado');
select throws_ok($$ select public.aprobar_solicitud((select id from public.solicitudes_aliado limit 1), 'Panaderías', 'Calle 1, Chacao') $$,
  'P0001', 'Solo el equipo de Salvao puede hacer esto.', 'un usuario normal no puede aprobar solicitudes');

select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select throws_ok($$ select public.aprobar_solicitud((select id from public.solicitudes_aliado limit 1), 'Panaderías', 'Calle 1, Chacao') $$,
  'P0001', 'Confirma el código de tu app de autenticación para continuar.',
  'un admin sin segundo factor no puede aprobar');
select pg_temp.como('00000000-0000-0000-0000-00000000000a', 'aal2');
select lives_ok($$ select public.aprobar_solicitud((select id from public.solicitudes_aliado limit 1), 'Panaderías', 'Calle 1, Chacao') $$,
  'el admin aprueba la solicitud');

select pg_temp.sistema();
create temp table t (k text primary key, v uuid);
grant all on t to authenticated, anon;
insert into t select 'local', id from public.locales limit 1;
-- El local "existe" desde hace 40 días (para probar estados de cuenta).
update public.locales set creado_en = now() - interval '40 days' where id = (select v from t where k = 'local');

select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select lives_ok($$ select public.actualizar_local((select v from t where k='local'),
  '{"pago_movil_banco":"0102 Banco de Venezuela","pago_movil_telefono":"+584140000000","pago_movil_rif":"J-12345678-9","titular":"Panadería Prueba C.A."}') $$,
  'el dueño guarda sus datos de pago');
select lives_ok($$ select public.actualizar_local(v, jsonb_build_object(
    'logo_url', 'https://abc.supabase.co/storage/v1/object/public/locales/' || v || '/logo-1.jpg',
    'foto_url', 'https://abc.supabase.co/storage/v1/object/public/locales/' || v || '/fachada-1.jpg'))
  from (select v from t where k='local') s $$, 'el dueño sube logo y foto del local');
select throws_ok($$ select public.actualizar_local((select v from t where k='local'), '{"estado":"activo"}') $$,
  'P0001', 'No se puede cambiar "estado".', 'el dueño no puede cambiarse el estado');

select lives_ok($$ insert into t select 'plantilla', (public.guardar_plantilla((select v from t where k='local'), null,
  'Caja de panadería', 'Cachitos y pan del día', 3.99, 12, '23:00', '23:59')).id $$, 'el local crea una caja');
select throws_ok($$ select public.guardar_plantilla((select v from t where k='local'), null, 'Mala', '', 12, 3.99, '18:00', '19:00') $$,
  'P0001', 'El precio Salvao tiene que ser menor que el precio en vitrina.', 'precio Salvao mayor que vitrina se rechaza');
select lives_ok($$ insert into t select 'pub', (public.publicar((select v from t where k='plantilla'), public.hoy_caracas() + 1, 2)).id $$,
  'el local publica 2 cajas para mañana');

-- ---------- Lo que ve alguien sin cuenta ----------
select pg_temp.anonimo();
select is((select count(*) from public.locales)::int, 1, 'sin cuenta se ven los locales activos');
select throws_ok($$ select pago_movil_telefono from public.locales $$, '42501', null,
  'sin cuenta NO se pueden leer los datos bancarios del local');
select is((select count(*) from public.publicaciones)::int, 1, 'sin cuenta se ven las cajas publicadas');
select throws_ok($$ select * from public.ordenes $$, '42501', null, 'sin cuenta no se ven órdenes');
select throws_ok($$ select public.reservar((select v from t where k='pub'), 1) $$, '42501', null,
  'sin cuenta no se puede reservar');

-- ---------- Cliente ----------
select pg_temp.como('00000000-0000-0000-0000-00000000000c');
select throws_ok($$ select pago_movil_telefono from public.locales $$, '42501', null,
  'un cliente tampoco puede leer los datos bancarios directamente');
select throws_ok($$ select public.reservar((select v from t where k='pub'), 1) $$, 'P0001',
  'Antes de reservar tienes que aceptar los términos.', 'sin aceptar términos no se reserva');
select lives_ok($$ select public.aceptar_terminos((select terminos_version from public.config)) $$, 'el cliente acepta los términos');
select throws_ok($$ select public.reservar((select v from t where k='pub'), 3) $$, 'P0001', 'Solo quedan 2.',
  'no se puede apartar más de lo publicado');
select lives_ok($$ insert into t select 'orden', (public.reservar((select v from t where k='pub'), 1)).id $$, 'el cliente aparta 1 caja');
select is((select total_bs from public.ordenes where id = (select v from t where k='orden')), 165.59::numeric(14,2),
  'el monto en bolívares lo calcula el servidor con la tasa BCV');
select is((select reservadas from public.publicaciones where id = (select v from t where k='pub')), 1, 'el inventario baja');
select is((public.datos_pago_de_orden((select v from t where k='orden')) -> 'pago_movil' ->> 'telefono'), '+584140000000',
  'quien tiene una orden abierta sí recibe los datos de pago del local');
select throws_ok($$ update public.perfiles set es_admin = true where id = auth.uid() $$, '42501', null,
  'un cliente no puede hacerse admin');
select throws_ok($$ insert into public.ordenes (publicacion_id, local_id, cliente_id, cantidad, precio_unitario, subtotal, total, tasa_bcv, tasa_fecha, total_bs, apartada_hasta)
  values ((select v from t where k='pub'), (select v from t where k='local'), auth.uid(), 1, 0.01, 0.01, 0.01, 1, current_date, 0.01, now()) $$,
  '42501', null, 'un cliente no puede crear órdenes saltándose las reglas');
select lives_ok($$ select public.reportar_pago((select v from t where k='orden'), 'pago_movil', '5531') $$, 'el cliente reporta su pago');

-- Otro cliente no ve la orden ni los datos de pago.
select pg_temp.como('00000000-0000-0000-0000-00000000000d');
select is((select count(*) from public.ordenes)::int, 0, 'un cliente no ve las órdenes de otro');
select throws_ok($$ select public.datos_pago_de_orden((select v from t where k='orden')) $$, 'P0001',
  'Esta orden ya no está esperando pago.', 'un cliente no puede pedir los datos de pago de la orden de otro');

-- Otro local no puede confirmar pagos ajenos.
select pg_temp.como('00000000-0000-0000-0000-00000000000e');
select throws_ok($$ select public.confirmar_pago((select v from t where k='orden')) $$, 'P0001',
  'No tienes acceso a este local.', 'otro local no puede confirmar el pago');

-- ---------- El local confirma y entrega ----------
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select lives_ok($$ select public.confirmar_pago((select v from t where k='orden')) $$, 'el local confirma el pago');
select matches((select codigo_retiro from public.ordenes where id = (select v from t where k='orden')), '^[0-9]{4}$',
  'la orden pagada tiene un código de retiro de 4 números');

-- Probar códigos al azar bloquea la validación.
select pg_temp.sistema();
insert into t values ('codigo_malo', null);
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select is(public.validar_codigo((select v from t where k='local'),
  lpad(((select codigo_retiro::int from public.ordenes where id = (select v from t where k='orden')) + 1) % 10000 || '', 4, '0')) ->> 'resultado',
  'no_existe', 'un código equivocado no existe');
select public.validar_codigo((select v from t where k='local'), '----');
select public.validar_codigo((select v from t where k='local'), lpad(((select codigo_retiro::int from public.ordenes where id = (select v from t where k='orden')) + 2) % 10000 || '', 4, '0'));
select public.validar_codigo((select v from t where k='local'), lpad(((select codigo_retiro::int from public.ordenes where id = (select v from t where k='orden')) + 3) % 10000 || '', 4, '0'));
select public.validar_codigo((select v from t where k='local'), lpad(((select codigo_retiro::int from public.ordenes where id = (select v from t where k='orden')) + 4) % 10000 || '', 4, '0'));
select public.validar_codigo((select v from t where k='local'), lpad(((select codigo_retiro::int from public.ordenes where id = (select v from t where k='orden')) + 5) % 10000 || '', 4, '0'));
select is(public.validar_codigo((select v from t where k='local'), (select codigo_retiro from public.ordenes where id = (select v from t where k='orden'))) ->> 'resultado',
  'bloqueado', 'tras 5 fallos seguidos se bloquea, aunque el siguiente sea el correcto');

select pg_temp.sistema();
delete from public.intentos_codigo;
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select is(public.validar_codigo((select v from t where k='local'), (select codigo_retiro from public.ordenes where id = (select v from t where k='orden'))) ->> 'resultado',
  'ok', 'el código correcto se valida');
select lives_ok($$ select public.entregar((select v from t where k='orden')) $$, 'el local entrega la caja');
select throws_ok($$ select public.entregar((select v from t where k='orden')) $$, 'P0001', 'Esta caja ya se entregó.',
  'no se puede entregar dos veces');
select is(public.validar_codigo((select v from t where k='local'), (select codigo_retiro from public.ordenes where id = (select v from t where k='orden'))) ->> 'resultado',
  'usada', 'el mismo código después de entregado aparece como ya usado');

-- ---------- Reseña ----------
select pg_temp.como('00000000-0000-0000-0000-00000000000c');
select lives_ok($$ select public.calificar((select v from t where k='orden'), 5, 'Todo fresquito') $$, 'el cliente califica');
select is((select autor from public.resenas limit 1), 'Mariana S.', 'la reseña muestra solo nombre e inicial');

-- ---------- Apartado que vence ----------
select pg_temp.como('00000000-0000-0000-0000-00000000000d');
select public.aceptar_terminos((select terminos_version from public.config));
insert into t select 'orden2', (public.reservar((select v from t where k='pub'), 1)).id;
select pg_temp.sistema();
update public.ordenes set apartada_hasta = now() - interval '1 minute' where id = (select v from t where k='orden2');
select is(public.expirar_apartados(), 1, 'el apartado sin pagar vence');
select is((select reservadas from public.publicaciones where id = (select v from t where k='pub')), 1,
  'la caja vencida vuelve al inventario (queda solo la entregada)');

-- ---------- Estado de cuenta y local oculto ----------
-- Una venta de hace 20 días para que caiga en un período ya cerrado.
update public.publicaciones set fecha = public.hoy_caracas() - 20 where id = (select v from t where k='pub');
select public.cerrar_estados_cuenta();
select ok((select count(*) from public.estados_cuenta where local_id = (select v from t where k='local') and cajas = 1 and comision = 0.60) = 1,
  'el estado de cuenta cobra el 15% de lo vendido');
update public.estados_cuenta set vence = public.hoy_caracas() - 1 where estado = 'por_pagar';
select public.cerrar_estados_cuenta();
select is((select estado::text from public.locales where id = (select v from t where k='local')), 'oculto_por_pago',
  'si no paga a tiempo, el local se oculta de la app');

-- ---------- Tasa BCV ----------
select pg_temp.como('00000000-0000-0000-0000-00000000000c');
select throws_ok($$ select public.guardar_tasa_bcv(public.hoy_caracas(), 1, 'trampa') $$, '42501', null,
  'un usuario no puede escribir la tasa BCV');
select throws_ok($$ select public.registrar_tasa_manual(public.hoy_caracas(), 42) $$, 'P0001',
  'Solo el equipo de Salvao puede hacer esto.', 'solo un admin carga la tasa a mano');
select pg_temp.sistema();
select throws_ok($$ select public.guardar_tasa_bcv(public.hoy_caracas() + 1, 100, 'prueba') $$, 'P0001', null,
  'una tasa que salta más de 30% se rechaza');
select lives_ok($$ select public.guardar_tasa_bcv(public.hoy_caracas() + 1, 42.1, 'prueba') $$,
  'una tasa razonable se guarda (fecha valor de mañana)');

-- ---------- Pana invita pana (apagado al lanzar) ----------
select pg_temp.como('00000000-0000-0000-0000-00000000000d');
select throws_ok($$ select public.usar_codigo_referido((select codigo_referido from public.perfiles where id = auth.uid())) $$,
  'P0001', 'Los códigos de pana no están activos por ahora.', 'los códigos de pana están apagados');

-- ---------- Panel del comercio ----------
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select ok((select count(*) from public.ordenes_del_local((select v from t where k='local'), now() - interval '60 days')) >= 2,
  'el local ve sus órdenes en el panel');
select is((select cliente from public.ordenes_del_local((select v from t where k='local'), now() - interval '60 days')
            where cliente <> 'Cliente' limit 1), 'Mariana S.',
  'el local ve solo el nombre corto del cliente');
select pg_temp.como('00000000-0000-0000-0000-00000000000e');
select throws_ok($$ select * from public.ordenes_del_local((select v from t where k='local'), now() - interval '60 days') $$,
  'P0001', 'No tienes acceso a este local.', 'otro local no ve las órdenes ajenas');
select throws_ok($$ select public.datos_pago_salvao() $$, 'P0001', null,
  'quien no maneja un local no ve los datos de pago de Salvao');

-- ---------- Borrar la cuenta ----------
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select throws_ok($$ select public.borrar_mi_cuenta() $$, 'P0001', null,
  'quien maneja un local no puede borrar su cuenta sin cerrar el local');
select pg_temp.como('00000000-0000-0000-0000-00000000000c');
select lives_ok($$ select public.borrar_mi_cuenta() $$, 'un cliente puede borrar su cuenta');
select pg_temp.sistema();
select is((select count(*)::int from auth.users where id = '00000000-0000-0000-0000-00000000000c'), 0,
  'la cuenta y el perfil desaparecen');
select ok((select count(*) from public.ordenes where cliente_id is null) >= 1,
  'las ventas quedan para el local, sin datos de la persona');
select pg_temp.anonimo();
select throws_ok($$ select public.borrar_mi_cuenta() $$, '42501', null, 'sin cuenta no se puede llamar');

-- ---------- Panel de administración ----------
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.perfiles where id <> auth.uid()), 0,
  'un admin sin segundo factor no lee perfiles ajenos');
select pg_temp.como('00000000-0000-0000-0000-00000000000a', 'aal2');
select ok((select count(*) from public.perfiles where id <> auth.uid()) > 0,
  'un admin con segundo factor sí los lee');
select lives_ok($$ select * from public.admin_resumen() $$, 'el admin ve el resumen');
select lives_ok($$
  select (select count(*) from public.admin_solicitudes()) + (select count(*) from public.admin_estados_cuenta())
       + (select count(*) from public.admin_reportes()) + (select count(*) from public.admin_resenas_reportadas())
       + (select count(*) from public.admin_equipo())
$$, 'las listas del panel de admin cargan');
select ok((select count(*) from public.admin_locales()) >= 1, 'el admin ve la lista de locales');
select throws_ok($$ select public.admin_reiniciar_segundo_factor(auth.uid()) $$, 'P0001',
  'Pídele a otra persona del equipo que reinicie el tuyo.', 'nadie reinicia su propio segundo factor');
select pg_temp.como('00000000-0000-0000-0000-00000000000c', 'aal2');
select throws_ok($$ select * from public.admin_resumen() $$, 'P0001',
  'Solo el equipo de Salvao puede hacer esto.', 'un cliente con segundo factor no es admin');
select throws_ok($$ select * from public.admin_locales() $$, 'P0001',
  'Solo el equipo de Salvao puede hacer esto.', 'un cliente no ve la lista de locales');

-- Secreto de la tarea programada de la tasa BCV
reset role;
select public.preparar_secretos_cron('http://localhost:54321');
select pg_temp.como('00000000-0000-0000-0000-00000000000c');
select throws_ok($$ select public.cron_secreto_valido('x') $$, '42501', null,
  'un cliente no puede probar secretos del cron');
set local role anon;
select throws_ok($$ select public.cron_secreto_valido('x') $$, '42501', null,
  'un visitante no puede probar secretos del cron');
set local role service_role;
select ok(public.cron_secreto_valido((select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
  'la función de la tasa acepta el secreto del Vault');
select ok(not public.cron_secreto_valido(repeat('b', 64)), 'un secreto inventado no sirve');
reset role;

-- ---------- Tasa BCV vigente ----------
delete from public.tasas_bcv;
insert into public.tasas_bcv (fecha, valor, fuente) values (public.hoy_caracas() + 3, 50, 'prueba');
select is((public.tasa_vigente()).valor, 50::numeric(14,4),
  'si solo hay una tasa con fecha valor futura, se usa esa (nunca falta tasa)');
insert into public.tasas_bcv (fecha, valor, fuente) values (public.hoy_caracas() - 2, 45, 'prueba');
select is((public.tasa_vigente()).valor, 45::numeric(14,4),
  'si hay una tasa de hoy o anterior, se usa la más reciente de esas y no la futura');
insert into public.tasas_bcv (fecha, valor, fuente) values (public.hoy_caracas(), 47, 'prueba');
select is((public.tasa_vigente()).valor, 47::numeric(14,4), 'la tasa de hoy gana sobre la de días anteriores');

-- ---------- Precio de la membresía ----------
select results_eq($$ select membresia_mensual, membresia_anual from public.config $$,
  $$ values (6.99::numeric(10,2), 69.00::numeric(10,2)) $$, 'membresía de $6,99 al mes o $69 al año');

select * from finish();
rollback;
