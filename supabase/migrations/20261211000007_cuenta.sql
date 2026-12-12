-- Borrar la cuenta desde la app (lo exigen Apple y Google, y la ley de datos).
-- Las ventas quedan para la contabilidad del local, pero sin datos de la persona.

create or replace function public.borrar_mi_cuenta()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := public._requiere_usuario();
begin
  if exists (select 1 from public.ordenes
              where cliente_id = v_user and estado in ('apartada', 'por_confirmar', 'pagada')) then
    perform public._error('Tienes una caja en curso. Retírala o espera a que termine antes de borrar tu cuenta.');
  end if;
  if exists (select 1 from public.local_miembros where user_id = v_user) then
    perform public._error('Tu cuenta maneja un local aliado. Escríbenos para cerrarlo antes de borrar tu cuenta.');
  end if;

  -- Perfil, favoritos, créditos, reseñas y reportes se borran en cascada; las órdenes quedan anónimas.
  delete from auth.users where id = v_user;
end;
$$;

revoke all on function public.borrar_mi_cuenta() from public, anon;
grant execute on function public.borrar_mi_cuenta() to authenticated;

-- La app borra las fotos de reportes de la persona (con la API de Storage) antes de borrar la cuenta.
create policy "borrar mis fotos de reporte" on storage.objects for delete to authenticated
  using (bucket_id = 'reportes' and (storage.foldername(name))[1] = auth.uid()::text);
