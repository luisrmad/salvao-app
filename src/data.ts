// Datos de ejemplo para probar el front. Se reemplazan cuando exista el backend.

export const TASA_BCV = { valor: 41.5, fecha: '26/10' };

export type Categoria = 'Panaderías' | 'Pastelerías y dulces' | 'Restaurantes';

export type Local = {
  id: string;
  nombre: string;
  inicial: string;
  tipo: string;
  categoria: Categoria;
  zona: string;
  direccion: string;
  distancia: string;
  rating: number;
  resenas: number;
  horario: string;
  puestoTop: number;
  color: string;
  lat: number;
  lng: number;
};

export type Caja = {
  id: string;
  localId: string;
  nombre: string;
  descripcion: string;
  dia: 'hoy' | 'manana';
  inicio: string;
  fin: string;
  precio: number;
  precioVitrina: number;
  quedan: number;
};

export const locales: Local[] = [
  {
    id: 'panaderia',
    nombre: 'Panadería Ejemplo',
    inicial: 'P',
    tipo: 'Panadería y repostería',
    categoria: 'Panaderías',
    zona: 'Chacao',
    direccion: 'Calle Ejemplo, Chacao',
    distancia: '500 m',
    rating: 4.5,
    resenas: 29,
    horario: 'Abierto hoy de 8:00 AM a 7:30 PM',
    puestoTop: 6,
    color: '#EFD6AC',
    lat: 10.496,
    lng: -66.853,
  },
  {
    id: 'pasteleria',
    nombre: 'Pastelería Ejemplo',
    inicial: 'P',
    tipo: 'Pastelería',
    categoria: 'Pastelerías y dulces',
    zona: 'Chacao',
    direccion: 'Avenida Ejemplo, Chacao',
    distancia: '650 m',
    rating: 4.8,
    resenas: 41,
    horario: 'Abierto hoy de 9:00 AM a 8:00 PM',
    puestoTop: 2,
    color: '#EACDBF',
    lat: 10.4925,
    lng: -66.858,
  },
  {
    id: 'pizzeria',
    nombre: 'Pizzería Ejemplo',
    inicial: 'P',
    tipo: 'Pizzería',
    categoria: 'Restaurantes',
    zona: 'Chacao',
    direccion: 'Calle Ejemplo 2, Chacao',
    distancia: '1.1 km',
    rating: 4.3,
    resenas: 18,
    horario: 'Abierto hoy de 12:00 PM a 10:00 PM',
    puestoTop: 8,
    color: '#EFD6AC',
    lat: 10.4975,
    lng: -66.8615,
  },
  {
    id: 'cafe',
    nombre: 'Café Ejemplo',
    inicial: 'C',
    tipo: 'Café y pastelería',
    categoria: 'Pastelerías y dulces',
    zona: 'Altamira',
    direccion: 'Avenida Ejemplo, Altamira',
    distancia: '800 m',
    rating: 4.9,
    resenas: 52,
    horario: 'Abierto hoy de 7:00 AM a 7:00 PM',
    puestoTop: 1,
    color: '#DEE7D0',
    lat: 10.5005,
    lng: -66.849,
  },
  {
    id: 'restaurante',
    nombre: 'Restaurante Ejemplo',
    inicial: 'R',
    tipo: 'Restaurante',
    categoria: 'Restaurantes',
    zona: 'Las Mercedes',
    direccion: 'Calle Ejemplo, Las Mercedes',
    distancia: '2.1 km',
    rating: 4.6,
    resenas: 33,
    horario: 'Abierto hoy de 11:00 AM a 9:00 PM',
    puestoTop: 4,
    color: '#DEE7D0',
    lat: 10.4835,
    lng: -66.8595,
  },
  {
    id: 'arepera',
    nombre: 'Arepera Ejemplo',
    inicial: 'A',
    tipo: 'Arepera',
    categoria: 'Restaurantes',
    zona: 'Los Palos Grandes',
    direccion: 'Avenida Ejemplo, Los Palos Grandes',
    distancia: '1.2 km',
    rating: 4.8,
    resenas: 37,
    horario: 'Abierto hoy de 6:30 AM a 3:00 PM',
    puestoTop: 3,
    color: '#DDCFBF',
    lat: 10.499,
    lng: -66.844,
  },
];

export const cajas: Caja[] = [
  {
    id: 'sorpresa-panaderia',
    localId: 'panaderia',
    nombre: 'Caja sorpresa de panadería',
    descripcion: 'Cachitos, minis y panes del día',
    dia: 'hoy',
    inicio: '5:30',
    fin: '7:00 PM',
    precio: 3.99,
    precioVitrina: 12,
    quedan: 2,
  },
  {
    id: 'reposteria-dulce',
    localId: 'panaderia',
    nombre: 'Caja de repostería dulce',
    descripcion: 'Palmeritas, porciones de torta, galletas',
    dia: 'hoy',
    inicio: '6:00',
    fin: '7:30 PM',
    precio: 2.99,
    precioVitrina: 9,
    quedan: 1,
  },
  {
    id: 'cafe-dia',
    localId: 'cafe',
    nombre: 'Pastelería del día',
    descripcion: 'Dulces y panes del mostrador',
    dia: 'hoy',
    inicio: '5:00',
    fin: '6:30 PM',
    precio: 2.99,
    precioVitrina: 9,
    quedan: 3,
  },
  {
    id: 'reposteria',
    localId: 'pasteleria',
    nombre: 'Caja de repostería',
    descripcion: 'Porciones de torta y dulces del día',
    dia: 'hoy',
    inicio: '6:00',
    fin: '7:30 PM',
    precio: 4.5,
    precioVitrina: 12,
    quedan: 4,
  },
  {
    id: 'pizzas',
    localId: 'pizzeria',
    nombre: 'Caja de pizzas y snacks',
    descripcion: 'Porciones y tequeños del día',
    dia: 'hoy',
    inicio: '8:30',
    fin: '9:30 PM',
    precio: 4.49,
    precioVitrina: 15,
    quedan: 3,
  },
  {
    id: 'restaurante-dia',
    localId: 'restaurante',
    nombre: 'Almuerzo sorpresa',
    descripcion: 'Platos del día, listos para llevar',
    dia: 'hoy',
    inicio: '6:00',
    fin: '7:30 PM',
    precio: 4.5,
    precioVitrina: 14,
    quedan: 1,
  },
  {
    id: 'desayuno',
    localId: 'arepera',
    nombre: 'Desayuno sorpresa',
    descripcion: 'Arepas y rellenos de la mañana',
    dia: 'manana',
    inicio: '7:00',
    fin: '9:00 AM',
    precio: 2.5,
    precioVitrina: 8,
    quedan: 4,
  },
  {
    id: 'pan-manana',
    localId: 'panaderia',
    nombre: 'Pan del día anterior',
    descripcion: 'Campesino, canilla y dulces',
    dia: 'manana',
    inicio: '7:00',
    fin: '8:00 AM',
    precio: 2.99,
    precioVitrina: 9,
    quedan: 5,
  },
];

export const resenas = [
  {
    autor: 'Mariana R.',
    fecha: 'Hace 2 días · 5 de 5',
    texto: 'Los cachitos estaban buenísimos y en caja me atendieron rapidito.',
  },
  {
    autor: 'Carlos M.',
    fecha: 'Hace 4 días · 4 de 5',
    texto: 'Mucha variedad dulce y salada. Llegué a las 6:50 y todavía estaba lista.',
  },
];

export function getLocal(id: string): Local {
  return locales.find((local) => local.id === id) ?? locales[0];
}

export function getCaja(id: string): Caja {
  return cajas.find((caja) => caja.id === id) ?? cajas[0];
}

export function cajasDeLocal(localId: string, dia: Caja['dia'] = 'hoy'): Caja[] {
  return cajas.filter((caja) => caja.localId === localId && caja.dia === dia);
}

export function descuento(caja: Caja): number {
  return Math.round((1 - caja.precio / caja.precioVitrina) * 100);
}

export function usd(monto: number): string {
  return `$${monto.toFixed(2)}`;
}

export function bolivares(montoUsd: number): string {
  const [entero, decimales] = (montoUsd * TASA_BCV.valor).toFixed(2).split('.');
  return `Bs. ${entero.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${decimales}`;
}

export function ventana(caja: Caja): string {
  return `${caja.dia === 'hoy' ? 'Hoy' : 'Mañana'} ${caja.inicio}–${caja.fin}`;
}
