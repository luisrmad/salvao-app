// Condiciones del Plan aliado. Es el único lugar de la app con estos números:
// si cambian, se cambian aquí y en la tabla `config` del backend.

export const COMISION = 0.15; // 15% del precio Salvao de cada caja vendida

export type Membresia = 'mensual' | 'anual';
export const MEMBRESIA: Record<Membresia, { precio: number; etiqueta: string }> = {
  mensual: { precio: 6.99, etiqueta: 'al mes' },
  anual: { precio: 69, etiqueta: 'al año' },
};

export type CicloCobro = 'quincenal' | 'mensual';
export const CICLOS_COBRO: Record<CicloCobro, string> = {
  quincenal: 'Cada 15 días',
  mensual: 'Cada mes',
};

// El período es el mes calendario; se paga hasta este día del mes siguiente.
export const DIA_DE_PAGO = 5;

export function precioMembresia(membresia: Membresia): string {
  const { precio } = MEMBRESIA[membresia];
  return `$${Number.isInteger(precio) ? precio : precio.toFixed(2).replace('.', ',')}`;
}

// Contacto de soporte de Salvao. Mientras no haya un número oficial queda vacío y la app no muestra el botón.
export const SOPORTE = {
  whatsapp: process.env.EXPO_PUBLIC_SOPORTE_WHATSAPP ?? '', // ej. +584141234567
  correo: process.env.EXPO_PUBLIC_SOPORTE_CORREO ?? '',
};

// Google y Apple se muestran solo cuando estén configurados en Supabase (Authentication → Providers).
export const LOGIN_GOOGLE = process.env.EXPO_PUBLIC_LOGIN_GOOGLE === 'si';
export const LOGIN_APPLE = process.env.EXPO_PUBLIC_LOGIN_APPLE === 'si';

// RIF del emprendimiento, se muestra en el pie de la web.
export const RIF = process.env.EXPO_PUBLIC_RIF ?? '';
