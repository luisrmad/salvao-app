-- =====================================================================
-- Salvao: esquema base
--
-- Reglas de seguridad de este archivo y de los siguientes:
--  * Todas las tablas tienen Row Level Security (RLS) activado.
--  * Los clientes (app y web) solo LEEN a través de políticas RLS.
--  * Todo lo que cambia dinero, inventario o estados se hace con
--    funciones RPC `security definer` que validan quién llama y qué
--    puede hacer. Las tablas no tienen políticas de INSERT/UPDATE
--    directas salvo los casos simples marcados (favoritos, perfil...).
--  * Los precios, montos y la tasa BCV los calcula siempre el servidor.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- Zona horaria del negocio: todas las fechas "del día" son de Caracas.
create or replace function public.hoy_caracas()
returns date
language sql
stable
set search_path = ''
as $$ select (now() at time zone 'America/Caracas')::date $$;

-- ---------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------
create type public.metodo_pago as enum ('pago_movil', 'zelle');
create type public.membresia as enum ('mensual', 'anual');
create type public.ciclo_cobro as enum ('quincenal', 'mensual');
create type public.estado_local as enum ('activo', 'oculto_por_pago', 'suspendido');
create type public.rol_local as enum ('dueno', 'empleado');
create type public.estado_solicitud as enum ('pendiente', 'aprobada', 'rechazada');
create type public.estado_orden as enum (
  'apartada',        -- el cliente tiene 10 minutos para pagar
  'por_confirmar',   -- el cliente reportó el pago; el local debe confirmarlo
  'pagada',          -- el local confirmó el pago; tiene código de retiro
  'entregada',       -- el local validó el código y entregó la caja
  'rechazada',       -- el local no encontró el pago
  'expirada',        -- no pagó a tiempo
  'no_retirada',     -- pagó pero no retiró dentro del horario
  'cancelada_local'  -- el local canceló (no le sobró comida) y devuelve el dinero
);
create type public.estado_cuenta_estado as enum ('abierto', 'por_pagar', 'pago_reportado', 'pagado', 'vencido');
create type public.estado_reporte as enum ('abierto', 'repuesta', 'reembolsada', 'en_revision', 'cerrado');

-- ---------------------------------------------------------------------
-- Configuración del negocio (una sola fila). Solo el servidor la cambia.
-- ---------------------------------------------------------------------
create table public.config (
  id boolean primary key default true check (id),
  comision numeric(5,4) not null default 0.15 check (comision >= 0 and comision < 1),
  membresia_mensual numeric(10,2) not null default 4.99,
  membresia_anual numeric(10,2) not null default 49.00,
  dias_para_pagar int not null default 3 check (dias_para_pagar between 0 and 30),
  minutos_apartado int not null default 10 check (minutos_apartado between 1 and 60),
  credito_referido numeric(10,2) not null default 1.00,
  intentos_codigo_max int not null default 5,
  bloqueo_codigo_minutos int not null default 10,
  terminos_version text not null default '2026-12-11'
);
insert into public.config default values;

create or replace function public.cfg()
returns public.config
language sql
stable
security definer
set search_path = ''
as $$ select * from public.config where id $$;

-- ---------------------------------------------------------------------
-- Tasa BCV del día (la llena la función programada `tasa-bcv`).
-- ---------------------------------------------------------------------
create table public.tasas_bcv (
  fecha date primary key,
  valor numeric(14,4) not null check (valor > 0),
  fuente text not null,
  obtenida_en timestamptz not null default now()
);

-- Última tasa conocida (la de hoy o, si aún no se publicó, la más reciente).
create or replace function public.tasa_vigente()
returns public.tasas_bcv
language sql
stable
security definer
set search_path = ''
as $$
  select * from public.tasas_bcv
  where fecha <= public.hoy_caracas()
  order by fecha desc
  limit 1
$$;

-- ---------------------------------------------------------------------
-- Perfiles (uno por usuario de auth.users)
-- ---------------------------------------------------------------------
create table public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text check (char_length(nombre) between 1 and 80),
  telefono text check (telefono ~ '^\+58[0-9]{10}$'),
  telefono_verificado boolean not null default false,
  avatar text not null default 'chiguire' check (avatar ~ '^[a-z_]{2,30}$'),
  avatar_color text not null default '#FFB400' check (avatar_color ~ '^#[0-9A-Fa-f]{6}$'),
  codigo_referido text not null unique default upper(substr(md5(gen_random_uuid()::text), 1, 6)),
  referido_por uuid references public.perfiles (id) on delete set null,
  terminos_version text,
  terminos_aceptados_en timestamptz,
  es_admin boolean not null default false,
  creado_en timestamptz not null default now()
);
create unique index perfiles_telefono_verificado_unico on public.perfiles (telefono) where telefono_verificado;

-- Crear el perfil automáticamente cuando alguien se registra.
create or replace function public.crear_perfil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfiles (id, nombre)
  values (new.id, nullif(left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), 80), ''));
  return new;
end;
$$;
create trigger al_crear_usuario
  after insert on auth.users
  for each row execute function public.crear_perfil();

-- Un usuario no puede cambiarse a sí mismo los campos protegidos.
create or replace function public.proteger_perfil()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('authenticated', 'anon') then
    new.es_admin := old.es_admin;
    new.telefono_verificado := case when new.telefono is distinct from old.telefono then false else old.telefono_verificado end;
    new.codigo_referido := old.codigo_referido;
    new.referido_por := old.referido_por;
    new.terminos_version := old.terminos_version;
    new.terminos_aceptados_en := old.terminos_aceptados_en;
    new.creado_en := old.creado_en;
  end if;
  return new;
end;
$$;
create trigger proteger_perfil
  before update on public.perfiles
  for each row execute function public.proteger_perfil();

create or replace function public.es_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$ select coalesce((select es_admin from public.perfiles where id = auth.uid()), false) $$;

-- ---------------------------------------------------------------------
-- Locales aliados
-- ---------------------------------------------------------------------
create table public.locales (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 2 and 80),
  tipo text not null check (char_length(tipo) between 2 and 40),
  categoria text not null check (categoria in ('Panaderías', 'Pastelerías y dulces', 'Restaurantes', 'Cafés', 'Mercados')),
  zona text not null check (char_length(zona) between 2 and 60),
  direccion text not null check (char_length(direccion) between 5 and 200),
  lat double precision check (lat between -90 and 90),
  lng double precision check (lng between -180 and 180),
  horario text check (char_length(horario) <= 120),
  whatsapp text check (whatsapp ~ '^\+58[0-9]{10}$'),
  foto_url text,
  estado public.estado_local not null default 'activo',
  membresia public.membresia not null default 'mensual',
  ciclo_cobro public.ciclo_cobro not null default 'quincenal',
  -- Datos que el cliente necesita para pagarle al local. Se muestran solo
  -- a quien tiene una orden apartada en ese local (ver datos_pago_de_orden).
  pago_movil_banco text check (char_length(pago_movil_banco) <= 60),
  pago_movil_telefono text check (pago_movil_telefono ~ '^\+58[0-9]{10}$'),
  pago_movil_rif text check (pago_movil_rif ~ '^[VEJGP]-?[0-9]{6,9}-?[0-9]?$'),
  zelle_correo text check (zelle_correo ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  titular text check (char_length(titular) <= 80),
  creado_en timestamptz not null default now()
);

create table public.local_miembros (
  local_id uuid not null references public.locales (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  rol public.rol_local not null default 'dueno',
  primary key (local_id, user_id)
);
create index local_miembros_user on public.local_miembros (user_id);

create or replace function public.es_miembro(p_local uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.local_miembros where local_id = p_local and user_id = auth.uid())
$$;

create or replace function public.es_dueno(p_local uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.local_miembros where local_id = p_local and user_id = auth.uid() and rol = 'dueno')
$$;

-- Solicitudes de "Únete como aliado". Las aprueba un admin de Salvao.
create table public.solicitudes_aliado (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  nombre text not null check (char_length(nombre) between 2 and 80),
  tipo text not null check (char_length(tipo) between 2 and 40),
  zona text not null check (char_length(zona) between 2 and 60),
  whatsapp text not null check (whatsapp ~ '^\+58[0-9]{10}$'),
  membresia public.membresia not null default 'mensual',
  ciclo_cobro public.ciclo_cobro not null default 'quincenal',
  estado public.estado_solicitud not null default 'pendiente',
  local_id uuid references public.locales (id),
  creado_en timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Cajas: plantillas del local y publicaciones del día
-- ---------------------------------------------------------------------
create table public.plantillas (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales (id) on delete cascade,
  nombre text not null check (char_length(nombre) between 2 and 60),
  descripcion text not null default '' check (char_length(descripcion) <= 200),
  precio numeric(10,2) not null check (precio > 0),
  precio_vitrina numeric(10,2) not null check (precio_vitrina > 0),
  inicio time not null,
  fin time not null,
  activa boolean not null default true,
  creado_en timestamptz not null default now(),
  check (precio < precio_vitrina),
  check (fin > inicio)
);
create index plantillas_local on public.plantillas (local_id);

create table public.publicaciones (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales (id) on delete cascade,
  plantilla_id uuid not null references public.plantillas (id) on delete restrict,
  fecha date not null,
  nombre text not null,
  descripcion text not null,
  precio numeric(10,2) not null check (precio > 0),
  precio_vitrina numeric(10,2) not null check (precio_vitrina > precio),
  retiro_inicio timestamptz not null,
  retiro_fin timestamptz not null,
  cantidad int not null check (cantidad between 0 and 200),
  reservadas int not null default 0 check (reservadas >= 0),
  cancelada boolean not null default false,
  creado_en timestamptz not null default now(),
  check (reservadas <= cantidad),
  check (retiro_fin > retiro_inicio),
  unique (plantilla_id, fecha)
);
create index publicaciones_vigentes on public.publicaciones (retiro_fin) where not cancelada;
create index publicaciones_local on public.publicaciones (local_id, fecha);

-- ---------------------------------------------------------------------
-- Órdenes
-- ---------------------------------------------------------------------
create table public.ordenes (
  id uuid primary key default gen_random_uuid(),
  numero bigint generated always as identity unique,
  publicacion_id uuid not null references public.publicaciones (id),
  local_id uuid not null references public.locales (id),
  cliente_id uuid references auth.users (id) on delete set null, -- null si la persona borró su cuenta (la venta queda para el local)
  cantidad int not null check (cantidad between 1 and 5),
  precio_unitario numeric(10,2) not null,
  subtotal numeric(10,2) not null,
  credito_usado numeric(10,2) not null default 0 check (credito_usado >= 0),
  total numeric(10,2) not null check (total >= 0),
  tasa_bcv numeric(14,4) not null,
  tasa_fecha date not null,
  total_bs numeric(14,2) not null,
  metodo public.metodo_pago,
  referencia text check (referencia ~ '^[0-9]{4}$'),
  codigo_retiro text check (codigo_retiro ~ '^[0-9]{4}$'),
  estado public.estado_orden not null default 'apartada',
  apartada_hasta timestamptz not null,
  pago_reportado_en timestamptz,
  pagada_en timestamptz,
  entregada_en timestamptz,
  cerrada_en timestamptz,
  creado_en timestamptz not null default now()
);
create index ordenes_cliente on public.ordenes (cliente_id, creado_en desc);
create index ordenes_local on public.ordenes (local_id, creado_en desc);
create index ordenes_apartadas on public.ordenes (apartada_hasta) where estado = 'apartada';
-- Un código de retiro no se repite entre las órdenes abiertas de un mismo local.
create unique index ordenes_codigo_unico on public.ordenes (local_id, codigo_retiro)
  where estado = 'pagada';

-- Intentos de validar códigos (para bloquear a quien prueba números al azar).
create table public.intentos_codigo (
  id bigint generated always as identity primary key,
  local_id uuid not null references public.locales (id) on delete cascade,
  user_id uuid not null,
  codigo text not null,
  exito boolean not null,
  en timestamptz not null default now()
);
create index intentos_codigo_reciente on public.intentos_codigo (local_id, en desc);

-- ---------------------------------------------------------------------
-- Referidos (Pana invita pana): créditos de $1 para quien invita
-- ---------------------------------------------------------------------
create table public.creditos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  monto numeric(10,2) not null check (monto > 0),
  motivo text not null,
  referido_id uuid references auth.users (id) on delete set null,
  orden_uso uuid references public.ordenes (id),
  creado_en timestamptz not null default now(),
  unique (referido_id)
);
create index creditos_disponibles on public.creditos (user_id) where orden_uso is null;

-- ---------------------------------------------------------------------
-- Reseñas, reportes y favoritos
-- ---------------------------------------------------------------------
create table public.resenas (
  id uuid primary key default gen_random_uuid(),
  orden_id uuid not null unique references public.ordenes (id),
  local_id uuid not null references public.locales (id) on delete cascade,
  cliente_id uuid not null references auth.users (id) on delete cascade,
  autor text not null,
  estrellas int not null check (estrellas between 1 and 5),
  texto text check (char_length(texto) <= 500),
  respuesta text check (char_length(respuesta) <= 500),
  respondida_en timestamptz,
  reportada boolean not null default false,
  oculta boolean not null default false,
  creado_en timestamptz not null default now()
);
create index resenas_local on public.resenas (local_id, creado_en desc);

create table public.reportes (
  id uuid primary key default gen_random_uuid(),
  orden_id uuid not null unique references public.ordenes (id),
  local_id uuid not null references public.locales (id) on delete cascade,
  cliente_id uuid not null references auth.users (id) on delete cascade,
  motivo text not null check (motivo in ('danada', 'vencida', 'no_entregada', 'incompleta', 'otro')),
  texto text check (char_length(texto) <= 500),
  foto_path text,
  estado public.estado_reporte not null default 'abierto',
  creado_en timestamptz not null default now(),
  resuelto_en timestamptz
);

create table public.favoritos (
  user_id uuid not null references auth.users (id) on delete cascade,
  local_id uuid not null references public.locales (id) on delete cascade,
  creado_en timestamptz not null default now(),
  primary key (user_id, local_id)
);

-- ---------------------------------------------------------------------
-- Estados de cuenta de cada local con Salvao
-- ---------------------------------------------------------------------
create table public.estados_cuenta (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references public.locales (id) on delete cascade,
  desde date not null,
  hasta date not null,
  cajas int not null default 0,
  vendido numeric(12,2) not null default 0,
  comision numeric(12,2) not null default 0,
  membresia numeric(12,2) not null default 0,
  creditos numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  vence date,
  estado public.estado_cuenta_estado not null default 'abierto',
  pago_metodo public.metodo_pago,
  pago_referencia text check (char_length(pago_referencia) <= 40),
  pago_reportado_en timestamptz,
  pagado_en timestamptz,
  unique (local_id, desde),
  check (hasta >= desde)
);
