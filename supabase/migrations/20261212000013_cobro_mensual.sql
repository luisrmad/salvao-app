-- Decisión de Andrea (12 dic 2026): el estado de cuenta a los locales es siempre mensual.
-- El tipo ciclo_cobro conserva 'quincenal' por si se retoma más adelante.
alter table public.locales alter column ciclo_cobro set default 'mensual';
alter table public.solicitudes_aliado alter column ciclo_cobro set default 'mensual';
update public.locales set ciclo_cobro = 'mensual' where ciclo_cobro <> 'mensual';
update public.solicitudes_aliado set ciclo_cobro = 'mensual' where ciclo_cobro <> 'mensual' and estado = 'pendiente';
