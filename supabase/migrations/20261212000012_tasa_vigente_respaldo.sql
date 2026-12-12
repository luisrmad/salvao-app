-- La tasa vigente es la última publicada con fecha valor de hoy o anterior.
-- Si todavía no hay ninguna así (por ejemplo, el primer día solo existe la que el BCV
-- ya publicó para el próximo día hábil), se usa la más cercana de las publicadas,
-- para que nunca falte una tasa y se pueda comprar.
create or replace function public.tasa_vigente()
returns public.tasas_bcv
language sql
stable
security definer
set search_path = ''
as $$
  select * from public.tasas_bcv
  order by
    (fecha <= public.hoy_caracas()) desc,
    case when fecha <= public.hoy_caracas() then fecha end desc,
    fecha asc
  limit 1
$$;
