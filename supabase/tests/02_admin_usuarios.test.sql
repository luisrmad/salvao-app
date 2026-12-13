-- Pruebas: el admin ve usuarios, los suspende o reactiva con motivo, y queda registro.
begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a1', 'admin2@salvao.test', '{"full_name":"Admin Dos"}'),
  ('00000000-0000-0000-0000-0000000000c1', 'cliente1@prueba.test', '{"full_name":"Cliente Uno"}'),
  ('00000000-0000-0000-0000-0000000000c2', 'cliente2@prueba.test', '{"full_name":"Cliente Dos"}');
update public.perfiles set es_admin = true where id = '00000000-0000-0000-0000-0000000000a1';

create function pg_temp.como(p uuid, aal text default 'aal1') returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated', 'aal', aal)::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
create function pg_temp.sistema() returns void language plpgsql as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', '', true);
end $$;

-- Un cliente no puede ver ni suspender a nadie.
select pg_temp.como('00000000-0000-0000-0000-0000000000c1', 'aal2');
select throws_ok($$ select * from public.admin_usuarios('') $$, 'P0001', 'Solo el equipo de Salvao puede hacer esto.',
  'un cliente no puede listar usuarios');
select throws_ok($$ select public.admin_suspender_usuario('00000000-0000-0000-0000-0000000000c2', true, 'prueba de abuso') $$,
  'P0001', 'Solo el equipo de Salvao puede hacer esto.', 'un cliente no puede suspender');
select throws_ok($$ update public.perfiles set suspendido_en = null where id = auth.uid() $$, '42501', null,
  'nadie puede quitarse la suspensión editando su perfil');

-- El admin con segundo factor.
select pg_temp.como('00000000-0000-0000-0000-0000000000a1', 'aal2');
select is((select count(*)::int from public.admin_usuarios('cliente1')), 1, 'el admin busca por correo');
select throws_ok($$ select public.admin_suspender_usuario('00000000-0000-0000-0000-0000000000c1', true, 'no') $$,
  'P0001', 'Escribe el motivo (al menos 5 letras).', 'el motivo es obligatorio');
select throws_ok($$ select public.admin_suspender_usuario('00000000-0000-0000-0000-0000000000a1', true, 'me suspendo') $$,
  'P0001', 'No puedes suspender tu propia cuenta.', 'no se suspende a sí mismo');
select lives_ok($$ select public.admin_suspender_usuario('00000000-0000-0000-0000-0000000000c1', true, 'Comprobantes de pago falsos') $$,
  'el admin suspende a un cliente');
select is((select suspendido_en is not null from public.admin_usuarios('cliente1')), true, 'aparece suspendido');
select is((select count(*)::int from public.admin_historial('usuario', '00000000-0000-0000-0000-0000000000c1')), 1,
  'la suspensión queda en el registro');

-- La cuenta suspendida no puede crear órdenes ni reseñas (el bloqueo vive en la base de datos).
select pg_temp.sistema();
select throws_ok($$
  insert into public.ordenes (local_id, publicacion_id, cliente_id, cantidad, precio_unitario, subtotal, total, total_bs, tasa_bcv, tasa_fecha)
  values (gen_random_uuid(), gen_random_uuid(), '00000000-0000-0000-0000-0000000000c1', 1, 1, 1, 1, 1, 1, current_date) $$,
  'P0001', 'Tu cuenta está suspendida. Si crees que es un error, escríbenos a soporte.',
  'una cuenta suspendida no puede reservar');

select pg_temp.como('00000000-0000-0000-0000-0000000000a1', 'aal2');
select lives_ok($$ select public.admin_suspender_usuario('00000000-0000-0000-0000-0000000000c1', false, 'Aclaró el pago con el local') $$,
  'el admin reactiva');
select is((select suspendido_en is null from public.admin_usuarios('cliente1')), true, 'ya no está suspendido');
select is((select count(*)::int from public.admin_historial('usuario', '00000000-0000-0000-0000-0000000000c1')), 2,
  'la reactivación también queda en el registro');

select * from finish();
rollback;
