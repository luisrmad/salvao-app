// Condiciones del Plan aliado. Es el único lugar de la app con estos números:
// si cambian, se cambian aquí y en la tabla `config` del backend.

export const COMISION = 0.15; // 15% del precio Salvao de cada caja vendida

export type Membresia = 'mensual' | 'anual';
export const MEMBRESIA: Record<Membresia, { precio: number; etiqueta: string }> = {
  mensual: { precio: 4.99, etiqueta: 'al mes' },
  anual: { precio: 49, etiqueta: 'al año' },
};

export type CicloCobro = 'quincenal' | 'mensual';
export const CICLOS_COBRO: Record<CicloCobro, string> = {
  quincenal: 'Cada 15 días',
  mensual: 'Cada mes',
};

export const DIAS_PARA_PAGAR = 3;

export function precioMembresia(membresia: Membresia): string {
  const { precio } = MEMBRESIA[membresia];
  return `$${Number.isInteger(precio) ? precio : precio.toFixed(2).replace('.', ',')}`;
}
