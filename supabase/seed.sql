-- Datos de ejemplo SOLO para desarrollo local (npx supabase db reset).
-- Nunca se cargan en el proyecto real.
insert into public.tasas_bcv (fecha, valor, fuente) values (public.hoy_caracas(), 939.5581, 'ejemplo');

-- Usuario de ejemplo con las columnas que Supabase Auth necesita para poder entrar con código.
insert into auth.users (instance_id, id, email, raw_user_meta_data, raw_app_meta_data, email_confirmed_at, aud, role,
  confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current,
  phone_change, phone_change_token, reauthentication_token, created_at, updated_at) values
  ('00000000-0000-0000-0000-000000000000', '11111111-1111-1111-1111-111111111111', 'local@ejemplo.com',
   '{"full_name":"Dueña Panadería Ejemplo"}', '{"provider":"email","providers":["email"]}', now(), 'authenticated', 'authenticated',
   '', '', '', '', '', '', '', '', now(), now());
insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at) values
  ('11111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111',
   '{"sub":"11111111-1111-1111-1111-111111111111","email":"local@ejemplo.com","email_verified":true}', 'email', now(), now(), now());

-- Admin de ejemplo (equipo de Salvao). Al entrar a /admin pide configurar el segundo factor.
insert into auth.users (instance_id, id, email, raw_user_meta_data, raw_app_meta_data, email_confirmed_at, aud, role,
  confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current,
  phone_change, phone_change_token, reauthentication_token, created_at, updated_at) values
  ('00000000-0000-0000-0000-000000000000', '22222222-2222-2222-2222-222222222222', 'admin@ejemplo.com',
   '{"full_name":"Equipo Salvao"}', '{"provider":"email","providers":["email"]}', now(), 'authenticated', 'authenticated',
   '', '', '', '', '', '', '', '', now(), now());
insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at) values
  ('22222222-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222',
   '{"sub":"22222222-2222-2222-2222-222222222222","email":"admin@ejemplo.com","email_verified":true}', 'email', now(), now(), now());
update public.perfiles set es_admin = true where id = '22222222-2222-2222-2222-222222222222';

insert into public.locales (id, nombre, tipo, categoria, zona, direccion, lat, lng, horario, whatsapp,
  pago_movil_banco, pago_movil_telefono, pago_movil_rif, zelle_correo, titular, creado_en) values
  ('a0000000-0000-0000-0000-000000000001', 'Panadería Ejemplo', 'Panadería y repostería', 'Panaderías', 'Chacao', 'Calle Ejemplo, Chacao', 10.496, -66.853, 'De 8:00 AM a 7:30 PM', '+584140000001', '0102 Banco de Venezuela', '+584140000001', 'J-00000000-1', 'pagos@panaderia.ejemplo', 'Panadería Ejemplo C.A.', now() - interval '60 days'),
  ('a0000000-0000-0000-0000-000000000002', 'Pastelería Ejemplo', 'Pastelería', 'Pastelerías y dulces', 'Chacao', 'Avenida Ejemplo, Chacao', 10.4925, -66.858, 'De 9:00 AM a 8:00 PM', '+584140000002', '0134 Banesco', '+584140000002', 'J-00000000-2', null, 'Pastelería Ejemplo C.A.', now() - interval '60 days'),
  ('a0000000-0000-0000-0000-000000000003', 'Café Ejemplo', 'Café y pastelería', 'Cafés', 'Altamira', 'Avenida Ejemplo, Altamira', 10.5005, -66.849, 'De 7:00 AM a 7:00 PM', '+584140000003', '0105 Mercantil', '+584140000003', 'J-00000000-3', 'pagos@cafe.ejemplo', 'Café Ejemplo C.A.', now() - interval '60 days'),
  ('a0000000-0000-0000-0000-000000000004', 'Arepera Ejemplo', 'Arepera', 'Restaurantes', 'Los Palos Grandes', 'Avenida Ejemplo, Los Palos Grandes', 10.499, -66.844, 'De 6:30 AM a 3:00 PM', '+584140000004', '0102 Banco de Venezuela', '+584140000004', 'J-00000000-4', null, 'Arepera Ejemplo C.A.', now() - interval '60 days');

insert into public.local_miembros (local_id, user_id, rol) values
  ('a0000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'dueno');

insert into public.plantillas (id, local_id, nombre, descripcion, precio, precio_vitrina, inicio, fin) values
  ('b0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'Caja sorpresa de panadería', 'Cachitos, minis y panes del día', 3.99, 12, '17:30', '23:30'),
  ('b0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', 'Caja de repostería dulce', 'Palmeritas, porciones de torta, galletas', 2.99, 9, '18:00', '23:30'),
  ('b0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000002', 'Caja de repostería', 'Porciones de torta y dulces del día', 4.50, 12, '18:00', '23:30'),
  ('b0000000-0000-0000-0000-000000000004', 'a0000000-0000-0000-0000-000000000003', 'Pastelería del día', 'Dulces y panes del mostrador', 2.99, 9, '17:00', '23:30'),
  ('b0000000-0000-0000-0000-000000000005', 'a0000000-0000-0000-0000-000000000004', 'Desayuno sorpresa', 'Arepas y rellenos de la mañana', 2.50, 8, '07:00', '09:00');

-- Publicaciones de hoy y mañana (hora de Caracas).
insert into public.publicaciones (local_id, plantilla_id, fecha, nombre, descripcion, precio, precio_vitrina, retiro_inicio, retiro_fin, cantidad)
select p.local_id, p.id, d.fecha, p.nombre, p.descripcion, p.precio, p.precio_vitrina,
       (d.fecha + p.inicio) at time zone 'America/Caracas', (d.fecha + p.fin) at time zone 'America/Caracas',
       case when p.id = 'b0000000-0000-0000-0000-000000000005' then 4 else 3 end
from public.plantillas p
cross join (values (public.hoy_caracas()), (public.hoy_caracas() + 1)) d(fecha)
where (d.fecha + p.fin) at time zone 'America/Caracas' > now();
