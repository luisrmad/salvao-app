// Tipos que usan las pantallas y funciones para mostrar precios y horarios.
// Los datos vienen del backend (ver src/lib/catalogo.ts).

export type Categoria = 'Panaderías' | 'Pastelerías y dulces' | 'Restaurantes' | 'Cafés' | 'Mercados';
export const CATEGORIAS: Categoria[] = ['Panaderías', 'Pastelerías y dulces', 'Cafés', 'Restaurantes', 'Mercados'];

export type Local = {
  id: string;
  nombre: string;
  inicial: string;
  tipo: string;
  categoria: Categoria;
  zona: string;
  direccion: string;
  distancia: string; // "650 m", "1.2 km" o "" si no sabemos dónde está el usuario
  distanciaM: number | null;
  rating: number;
  resenas: number;
  horario: string;
  puestoTop: number | null;
  cajasMes: number | null; // cajas compradas este mes (para el Top)
  color: string;
  fotoUrl: string | null; // foto de la fachada
  logoUrl: string | null;
  whatsapp: string | null;
  lat: number | null;
  lng: number | null;
};

export type Caja = {
  id: string; // id de la publicación
  localId: string;
  nombre: string;
  descripcion: string;
  dia: 'hoy' | 'manana';
  inicio: string; // "5:30 PM"
  fin: string;
  retiroInicio: string; // ISO
  retiroFin: string;
  precio: number;
  precioVitrina: number;
  quedan: number;
};

export type Tasa = { valor: number; fecha: string }; // fecha ISO (AAAA-MM-DD)

const COLORES_LOCAL = ['#EFD6AC', '#EACDBF', '#DEE7D0', '#DDCFBF', '#F3E2C9', '#E6DDF0'];

export function colorDeLocal(id: string): string {
  const suma = [...id].reduce((total, letra) => total + letra.charCodeAt(0), 0);
  return COLORES_LOCAL[suma % COLORES_LOCAL.length];
}

export function descuento(caja: Pick<Caja, 'precio' | 'precioVitrina'>): number {
  return Math.round((1 - caja.precio / caja.precioVitrina) * 100);
}

export function usd(monto: number): string {
  return `$${monto.toFixed(2)}`;
}

export function formatoBs(montoBs: number): string {
  const [entero, decimales] = montoBs.toFixed(2).split('.');
  return `Bs. ${entero.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${decimales}`;
}

export function bolivares(montoUsd: number, tasa: Tasa): string {
  return formatoBs(montoUsd * tasa.valor);
}

export function fechaCorta(iso: string): string {
  const [, mes, dia] = iso.split('-');
  return `${dia}/${mes}`;
}

export function textoTasa(tasa: Tasa): string {
  return `Tasa BCV del ${fechaCorta(tasa.fecha)}: Bs. ${tasa.valor.toFixed(2).replace('.', ',')} por dólar`;
}

export function ventana(caja: Pick<Caja, 'dia' | 'inicio' | 'fin'>): string {
  // "6:00 PM–7:00 PM" → "6:00–7:00 PM" para que quepa en las tarjetas.
  const sufijo = (h: string) => h.trim().slice(-2).toUpperCase();
  const inicio = sufijo(caja.inicio) === sufijo(caja.fin) ? caja.inicio.replace(/\s?[AP]M$/i, '') : caja.inicio;
  return `${caja.dia === 'hoy' ? 'Hoy' : 'Mañana'} ${inicio}–${caja.fin}`;
}

// Hora de Caracas en formato "5:30 PM", sin depender de la zona del teléfono.
export function horaCaracas(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'America/Caracas',
  });
}

export function fechaCaracas(fecha: Date = new Date()): string {
  return fecha.toLocaleDateString('en-CA', { timeZone: 'America/Caracas' }); // AAAA-MM-DD
}

export function distanciaTexto(metros: number | null): string {
  if (metros == null) return '';
  return metros < 1000 ? `${Math.round(metros / 50) * 50} m` : `${(metros / 1000).toFixed(1)} km`;
}

export function metrosEntre(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = (g: number) => (g * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371000 * 2 * Math.asin(Math.sqrt(h));
}

// "+584141234567" → "0414-123 4567"
export function telefonoLocal(e164: string | null | undefined): string {
  if (!e164) return '';
  const n = e164.replace(/^\+58/, '0');
  return `${n.slice(0, 4)}-${n.slice(4, 7)} ${n.slice(7)}`;
}

// "0414 123 4567" → "+584141234567" (o null si no es un número venezolano válido)
export function telefonoE164(texto: string): string | null {
  const digitos = texto.replace(/\D/g, '').replace(/^58/, '').replace(/^0/, '');
  return /^[24][0-9]{9}$/.test(digitos) ? `+58${digitos}` : null;
}
