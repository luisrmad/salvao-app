-- Decisión del equipo (12 dic 2026): membresía de $6,99 al mes o $69 al año
-- (el anual sale más barato que 12 meses: $83,88).
alter table public.config alter column membresia_mensual set default 6.99;
alter table public.config alter column membresia_anual set default 69.00;
update public.config set membresia_mensual = 6.99, membresia_anual = 69.00;
