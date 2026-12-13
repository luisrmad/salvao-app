-- Pruebas: no se publica sin descripción ni datos de pago; fotos del local solo desde su carpeta.
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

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
  ('00000000-0000-0000-0000-00000000e002', '00000000-0000-0000-0000-00000000f001', 'Caja de café', 'Pan dulce y algo de la vitrina', 3, 10, '23:00', '23:59');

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
  'Antes de publicar, agrega en "Datos del local" dónde te pagan los clientes: Pago Móvil o Zelle, y el titular.',
  'sin datos de pago no se publica');

select lives_ok($$ select public.actualizar_local('00000000-0000-0000-0000-00000000f001',
  '{"zelle_correo":"pagos@cafetres.test","titular":"Café Tres C.A."}') $$, 'el dueño agrega Zelle y titular');
select throws_ok($$ select public.publicar('00000000-0000-0000-0000-00000000e002', public.hoy_caracas() + 1, 2) $$, 'P0001',
  'Antes de publicar, sube el logo y una foto del local por fuera en "Datos del local".', 'sin fotos no se publica');
select lives_ok($$ select public.actualizar_local('00000000-0000-0000-0000-00000000f001',
  '{"logo_url":"https://abc.supabase.co/storage/v1/object/public/locales/00000000-0000-0000-0000-00000000f001/logo-0.jpg","foto_url":"https://abc.supabase.co/storage/v1/object/public/locales/00000000-0000-0000-0000-00000000f001/fachada-0.jpg"}') $$,
  'el dueño sube logo y fachada');
select lives_ok($$ select public.publicar('00000000-0000-0000-0000-00000000e002', public.hoy_caracas() + 1, 2) $$,
  'con descripción, Zelle y fotos sí publica');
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
