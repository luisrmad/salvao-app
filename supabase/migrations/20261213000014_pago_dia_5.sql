-- Los locales pagan su estado de cuenta hasta el día 5 del mes siguiente (Andrea, 13 dic 2026).
-- El período es el mes calendario (cobro solo mensual, migración 13), así que
-- vence = último día del mes + 1 + dias_para_pagar = día 5.
alter table public.config alter column dias_para_pagar set default 4;
update public.config set dias_para_pagar = 4;
update public.estados_cuenta set vence = hasta + 5 where estado = 'por_pagar';
