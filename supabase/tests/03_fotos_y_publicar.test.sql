-- Pruebas: no se publica sin descripción ni datos de pago; fotos del local solo desde su carpeta.
begin;
create extension if not exists pgtap with schema extensions;
select plan(21);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000d1', 'dueno3@prueba.test', '{"full_name":"Dueño Tres"}'),
  ('00000000-0000-0000-0000-0000000000a3', 'admin3@salvao.test', '{"full_name":"Admin Tres"}');
update public.perfiles set es_admin = true where id = '00000000-0000-0000-0000-0000000000a3';

insert into public.locales (id, nombre, tipo, categoria, zona, direccion)
values ('00000000-0000-0000-0000-00000000f001', 'Café Tres', 'Café', 'Cafés', 'Chacao', 'Calle 3, Chacao');
insert into public.local_miembros (local_id, user_id, rol)
values ('00000000-0000-0000-0000-00000000f001', '00000000-0000-0000-0000-0000000000d1', 'dueno');
insert into public.plantillas (id, local_id, nombre, descripcion, precio, precio_vitrina, inicio, fin) values
  ('00000000-0000-0000-0000-00000000e001', '00000000-0000-0000-0000-00000000f001', 'Sin descripción', '', 3, 10, '23:00', '23:59'),
  ('00000000-0000-0000-0000-00000000e002', '00000000-0000-0000-0000-00000000f001', 'Caja de café', 'Pan dulce y algo de la vitrina', 3, 10, '23:00', '23:59'),
  -- Caja vieja con solo 20% de descuento (de antes de la regla del 30%).
  ('00000000-0000-0000-0000-00000000e003', '00000000-0000-0000-0000-00000000f001', 'Caja vieja', 'Pan dulce y algo de la vitrina', 8, 10, '23:00', '23:59');
insert into public.estados_cuenta (id, local_id, desde, hasta, total, vence, estado)
values ('00000000-0000-0000-0000-00000000c001', '00000000-0000-0000-0000-00000000f001', '2026-11-01', '2026-11-30', 7, '2026-12-05', 'por_pagar');

create function pg_temp.como(p uuid, aal text default 'aal1') returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated', 'aal', aal)::text, true);
  perform set_config('role', 'authenticated', true);
end $$;

select pg_temp.como('00000000-0000-0000-0000-0000000000d1');
select throws_ok($$ select public.publicar('00000000-0000-0000-0000-00000000e001', public.hoy_caracas() + 1, 2) $$, 'P0001',
  'Agrega una descripción a la caja antes de publicarla, para que el cliente sepa qué puede encontrar.',
  'sin descripción no se publica');
select throws_ok($$ select public.publicar('00000000-0000-0000-0000-00000000e002', public.hoy_caracas() + 1, 2) $$, 'P0001',
  'Antes de publicar, agrega en "Datos del local" tu Pago Móvil (banco, teléfono y RIF o cédula) y el titular. Zelle es opcional.',
  'sin datos de pago no se publica');

select lives_ok($$ select public.actualizar_local('00000000-0000-0000-0000-00000000f001',
  '{"zelle_correo":"pagos@cafetres.test","titular":"Café Tres C.A."}') $$, 'el dueño agrega Zelle y titular');
select throws_ok($$ select public.publicar('00000000-0000-0000-0000-00000000e002', public.hoy_caracas() + 1, 2) $$, 'P0001',
  'Antes de publicar, agrega en "Datos del local" tu Pago Móvil (banco, teléfono y RIF o cédula) y el titular. Zelle es opcional.',
  'solo con Zelle no se publica: Pago Móvil es obligatorio');
select lives_ok($$ select public.actualizar_local('00000000-0000-0000-0000-00000000f001',
  '{"pago_movil_banco":"0105 Mercantil","pago_movil_telefono":"+584140000003","pago_movil_rif":"J-30000000-3"}') $$,
  'el dueño agrega su Pago Móvil');
select throws_ok($$ select public.publicar('00000000-0000-0000-0000-00000000e002', public.hoy_caracas() + 1, 2) $$, 'P0001',
  'Antes de publicar, sube el logo y una foto del local por fuera en "Datos del local".', 'sin fotos no se publica');
select lives_ok($$ select public.actualizar_local('00000000-0000-0000-0000-00000000f001',
  '{"logo_url":"https://abc.supabase.co/storage/v1/object/public/locales/00000000-0000-0000-0000-00000000f001/logo-0.jpg","foto_url":"https://abc.supabase.co/storage/v1/object/public/locales/00000000-0000-0000-0000-00000000f001/fachada-0.jpg"}') $$,
  'el dueño sube logo y fachada');
select lives_ok($$ select public.publicar('00000000-0000-0000-0000-00000000e002', public.hoy_caracas() + 1, 2) $$,
  'con descripción, Pago Móvil y fotos sí publica');
select throws_ok($$ select public.publicar('00000000-0000-0000-0000-00000000e003', public.hoy_caracas() + 1, 2) $$, 'P0001',
  'Esta caja tiene menos de 30% de descuento. Edítala y baja el precio antes de publicarla.',
  'una caja vieja con menos de 30% de descuento no se publica');

-- Descuento mínimo de 30% y precio mayor que $0.
select throws_ok($$ select public.guardar_plantilla('00000000-0000-0000-0000-00000000f001', null, 'Poco descuento', 'Pan dulce del mostrador', 7.01, 10, '18:00', '19:00') $$,
  'P0001', 'El descuento tiene que ser de al menos 30%: con $10.00 en vitrina, la caja puede costar hasta $7.00.',
  'menos de 30% de descuento se rechaza');
select lives_ok($$ select public.guardar_plantilla('00000000-0000-0000-0000-00000000f001', null, 'Justo 30', 'Pan dulce del mostrador', 7, 10, '18:00', '19:00') $$,
  'exactamente 30% de descuento sí se guarda');
select throws_ok($$ select public.guardar_plantilla('00000000-0000-0000-0000-00000000f001', null, 'Gratis', 'Pan dulce del mostrador', 0, 10, '18:00', '19:00') $$,
  'P0001', 'La caja no puede costar $0. Escribe un precio mayor que cero.', 'precio $0 se rechaza');
select throws_ok($$ select public.guardar_plantilla('00000000-0000-0000-0000-00000000f001', null, 'Sin vitrina', 'Pan dulce del mostrador', 3, 0, '18:00', '19:00') $$,
  'P0001', 'Escribe el precio en vitrina de lo que trae la caja.', 'sin precio en vitrina se rechaza');

-- El estado de cuenta se paga a Salvao solo por Pago Móvil.
select throws_ok($$ select public.reportar_pago_estado_cuenta('00000000-0000-0000-0000-00000000c001', 'zelle', '123456') $$,
  'P0001', 'El estado de cuenta se paga a Salvao por Pago Móvil.', 'el local no puede pagarle a Salvao por Zelle');
select lives_ok($$ select public.reportar_pago_estado_cuenta('00000000-0000-0000-0000-00000000c001', 'pago_movil', '123456') $$,
  'el local le paga a Salvao por Pago Móvil');
select lives_ok($$ select public.publicar('00000000-0000-0000-0000-00000000e001', public.hoy_caracas() + 1, 0) $$,
  'publicar 0 (quitar de la venta) no exige descripción');

-- Fotos: solo URLs del bucket "locales" dentro de la carpeta del propio local.
select lives_ok($$ select public.actualizar_local('00000000-0000-0000-0000-00000000f001',
  '{"logo_url":"https://abc.supabase.co/storage/v1/object/public/locales/00000000-0000-0000-0000-00000000f001/logo-1.jpg"}') $$,
  'el dueño guarda su logo');
select throws_ok($$ select public.actualizar_local('00000000-0000-0000-0000-00000000f001',
  '{"foto_url":"https://otro-sitio.com/foto.jpg"}') $$, 'P0001', 'La foto del local tiene que subirse desde Salvao.',
  'no se acepta una foto de otro sitio');
select throws_ok($$ select public.actualizar_local('00000000-0000-0000-0000-00000000f001',
  '{"logo_url":"https://abc.supabase.co/storage/v1/object/public/locales/00000000-0000-0000-0000-00000000f999/logo.jpg"}') $$,
  'P0001', 'El logo tiene que subirse desde Salvao.', 'no se acepta el logo de la carpeta de otro local');
select throws_ok($$ select public.admin_fotos_local('00000000-0000-0000-0000-00000000f001', 'foto_url', null) $$, 'P0001',
  'Solo el equipo de Salvao puede hacer esto.', 'un dueño no usa la función del admin');

select pg_temp.como('00000000-0000-0000-0000-0000000000a3', 'aal2');
select lives_ok($$ select public.admin_fotos_local('00000000-0000-0000-0000-00000000f001', 'foto_url',
  'https://abc.supabase.co/storage/v1/object/public/locales/00000000-0000-0000-0000-00000000f001/fachada-1.jpg') $$,
  'el admin pone la foto de la fachada');

select * from finish();
rollback;
