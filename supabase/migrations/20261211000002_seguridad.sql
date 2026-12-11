-- =====================================================================
-- Row Level Security: quién puede LEER qué.
-- Las escrituras importantes van por las funciones de 0003_funciones.
-- =====================================================================

alter table public.config enable row level security;
alter table public.tasas_bcv enable row level security;
alter table public.perfiles enable row level security;
alter table public.locales enable row level security;
alter table public.local_miembros enable row level security;
alter table public.solicitudes_aliado enable row level security;
alter table public.plantillas enable row level security;
alter table public.publicaciones enable row level security;
alter table public.ordenes enable row level security;
alter table public.intentos_codigo enable row level security;
alter table public.creditos enable row level security;
alter table public.resenas enable row level security;
alter table public.reportes enable row level security;
alter table public.favoritos enable row level security;
alter table public.estados_cuenta enable row level security;

-- Por defecto nadie toca nada: quitamos los permisos amplios que Supabase
-- da a anon/authenticated y luego damos solo lo necesario.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, authenticated, public;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated, public;

-- ---------- Lectura pública (sin cuenta) ----------
grant select on public.config, public.tasas_bcv to anon, authenticated;
create policy "config visible" on public.config for select using (true);
create policy "tasas visibles" on public.tasas_bcv for select using (true);

-- Locales: cualquiera ve los activos; los miembros y admins ven el suyo siempre.
-- Solo se dan permisos sobre las columnas públicas. Los datos de pago del
-- local (banco, RIF, Zelle) no se leen de la tabla: el cliente los recibe con
-- datos_pago_de_orden() y el local con mi_local().
grant select (id, nombre, tipo, categoria, zona, direccion, lat, lng, horario, whatsapp, foto_url, estado, creado_en)
  on public.locales to anon, authenticated;
create policy "locales activos visibles" on public.locales for select
  using (estado = 'activo' or public.es_miembro(id) or public.es_admin());

-- Publicaciones de locales activos.
grant select on public.publicaciones to anon, authenticated;
create policy "publicaciones visibles" on public.publicaciones for select
  using (
    exists (select 1 from public.locales l where l.id = local_id and l.estado = 'activo')
    or public.es_miembro(local_id)
    or public.es_admin()
  );

-- Reseñas visibles (las ocultas por moderación no).
grant select on public.resenas to anon, authenticated;
create policy "resenas visibles" on public.resenas for select
  using (not oculta or cliente_id = auth.uid() or public.es_miembro(local_id) or public.es_admin());

-- ---------- Usuario con cuenta ----------
grant select, update (nombre, telefono, avatar, avatar_color) on public.perfiles to authenticated;
create policy "mi perfil" on public.perfiles for select using (id = auth.uid() or public.es_admin());
create policy "editar mi perfil" on public.perfiles for update using (id = auth.uid()) with check (id = auth.uid());

grant select on public.local_miembros to authenticated;
create policy "mis locales" on public.local_miembros for select
  using (user_id = auth.uid() or public.es_dueno(local_id) or public.es_admin());

grant select on public.solicitudes_aliado to authenticated;
create policy "mis solicitudes" on public.solicitudes_aliado for select
  using (user_id = auth.uid() or public.es_admin());

grant select on public.plantillas to authenticated;
create policy "plantillas del local" on public.plantillas for select
  using (public.es_miembro(local_id) or public.es_admin());

-- Órdenes: el cliente ve las suyas; el local ve las de su local.
grant select on public.ordenes to authenticated;
create policy "ordenes propias o del local" on public.ordenes for select
  using (cliente_id = auth.uid() or public.es_miembro(local_id) or public.es_admin());

grant select on public.creditos to authenticated;
create policy "mis creditos" on public.creditos for select using (user_id = auth.uid() or public.es_admin());

grant select on public.reportes to authenticated;
create policy "reportes propios o del local" on public.reportes for select
  using (cliente_id = auth.uid() or public.es_miembro(local_id) or public.es_admin());

grant select, insert, delete on public.favoritos to authenticated;
create policy "mis favoritos" on public.favoritos for select using (user_id = auth.uid());
create policy "agregar favorito" on public.favoritos for insert with check (user_id = auth.uid());
create policy "quitar favorito" on public.favoritos for delete using (user_id = auth.uid());

grant select on public.estados_cuenta to authenticated;
create policy "estados del local" on public.estados_cuenta for select
  using (public.es_miembro(local_id) or public.es_admin());

-- intentos_codigo: sin acceso directo (solo las funciones).
