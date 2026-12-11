// Datos de ejemplo del modo comercio. Se reemplazan cuando exista el backend.

import { Metodo } from '@/app-state';
import { Local } from '@/data';
import { MEMBRESIA } from '@/plan';

export { COMISION } from '@/plan';

export const miLocal: Local = {
  id: 'panaderia',
  nombre: 'Panadería La Esquina',
  inicial: 'P',
  tipo: 'Panadería',
  categoria: 'Panaderías',
  zona: 'Chacao',
  direccion: 'Av. Francisco de Miranda',
  distancia: '',
  distanciaM: null,
  rating: 4.7,
  resenas: 26,
  horario: '7:00 AM – 7:00 PM',
  puestoTop: 1,
  color: '#EFD6AC',
  fotoUrl: null,
  whatsapp: null,
  lat: null,
  lng: null,
};

// Tasa de ejemplo para las pantallas de prueba del comercio.
export const TASA_EJEMPLO = { valor: 939.5581, fecha: '2026-12-15' };

export const datosDePago: Record<Metodo, string> = {
  'Pago Móvil': '0102 BDV · J-00000000-0',
  Zelle: 'pagos@ejemplo.com',
};

export type Plantilla = {
  id: string;
  nombre: string;
  precio: number;
  precioVitrina: number;
  dia: 'hoy' | 'manana';
  inicio: string;
  fin: string;
  descripcion: string;
  cantidad: number;
};

export const plantillasIniciales: Plantilla[] = [
  {
    id: 'panaderia',
    nombre: 'Caja de panadería',
    precio: 3.99,
    precioVitrina: 12,
    dia: 'hoy',
    inicio: '5:30 PM',
    fin: '7:00 PM',
    descripcion:
      'Armamos la caja con lo que quede del día: casi siempre cachitos, pan campesino y algo dulce. Todo horneado hoy.',
    cantidad: 5,
  },
  {
    id: 'dulce',
    nombre: 'Caja dulce',
    precio: 2.99,
    precioVitrina: 9,
    dia: 'hoy',
    inicio: '6:00 PM',
    fin: '7:30 PM',
    descripcion: 'Palmeritas, porciones de torta y galletas del mostrador.',
    cantidad: 3,
  },
];

export type EstadoOrden = 'por-confirmar' | 'pagada' | 'entregada' | 'no-retirada' | 'rechazada';

export type OrdenComercio = {
  codigo: string; // los 4 números del ticket: SLV-####
  cliente: string;
  plantillaId: string;
  cantidad: number;
  total: number;
  metodo: Metodo;
  desde: string; // teléfono o cuenta desde la que pagó
  reportado: string; // hora en que el cliente reportó el pago
  llega: string;
  estado: EstadoOrden;
  entregadaA?: string;
};

export const ordenesIniciales: OrdenComercio[] = [
  {
    codigo: '8492',
    cliente: 'Mariana Silva',
    plantillaId: 'panaderia',
    cantidad: 1,
    total: 3.99,
    metodo: 'Pago Móvil',
    desde: '0414-000 0000',
    reportado: '4:12 PM',
    llega: '6:00 PM',
    estado: 'por-confirmar',
  },
  {
    codigo: '8488',
    cliente: 'José Ramírez',
    plantillaId: 'panaderia',
    cantidad: 1,
    total: 3.99,
    metodo: 'Zelle',
    desde: 'jose@ejemplo.com',
    reportado: '3:40 PM',
    llega: '5:45 PM',
    estado: 'pagada',
  },
  {
    codigo: '8490',
    cliente: 'Ana López',
    plantillaId: 'dulce',
    cantidad: 1,
    total: 2.99,
    metodo: 'Zelle',
    desde: 'ana@ejemplo.com',
    reportado: '3:55 PM',
    llega: '6:30 PM',
    estado: 'pagada',
  },
  {
    codigo: '8485',
    cliente: 'Carlos Pérez',
    plantillaId: 'panaderia',
    cantidad: 1,
    total: 3.99,
    metodo: 'Pago Móvil',
    desde: '0412-000 0000',
    reportado: '2:58 PM',
    llega: '5:30 PM',
    estado: 'entregada',
    entregadaA: '5:38 PM',
  },
];

export type Reporte = {
  id: string;
  cliente: string;
  codigo: string;
  total: number;
  motivo: string;
  texto: string;
  cuando: string;
  resuelto?: string;
};

export const reportesIniciales: Reporte[] = [
  {
    id: 'reporte-1',
    cliente: 'Luisa Gómez',
    codigo: '8479',
    total: 3.99,
    motivo: 'La comida estaba en mal estado o dañada',
    texto: '"El pan estaba duro y con moho."',
    cuando: 'entregada ayer 6:02 PM',
  },
];

export type ResenaComercio = {
  id: string;
  autor: string;
  cuando: string;
  caja: string;
  estrellas: number;
  texto: string;
  respuesta?: string;
};

export const resenasIniciales: ResenaComercio[] = [
  {
    id: 'r1',
    autor: 'Mariana Silva',
    cuando: 'Hoy',
    caja: 'Caja de panadería',
    estrellas: 5,
    texto: 'Me tocaron cachitos, pan campesino y dos golfeados. Todo fresquito. ¡Vuelvo el jueves!',
  },
  {
    id: 'r2',
    autor: 'Ana López',
    cuando: 'Ayer',
    caja: 'Caja dulce',
    estrellas: 3,
    texto: 'Rico todo, pero esperé 15 minutos en la fila para retirar.',
  },
  {
    id: 'r3',
    autor: 'José Ramírez',
    cuando: 'Hace 3 días',
    caja: 'Caja de panadería',
    estrellas: 4,
    texto: 'Buena cantidad por el precio.',
    respuesta: '¡Gracias José! Te esperamos pronto.',
  },
];

// Resto de reseñas del local (las que no se muestran en la lista de ejemplo), para el resumen de arriba.
export const distribucionBase: Record<number, number> = { 5: 19, 4: 5, 3: 1, 2: 0, 1: 1 };

export type Periodo = 'hoy' | 'semana' | 'mes';

export type Ventas = {
  rango: string;
  total: number;
  vendidas: number;
  noRetiradas: number;
  barras: { label: string; valor: number }[];
  metodos: { metodo: Metodo; monto: number; cajas: number }[];
  porCaja: { nombre: string; vendidas: number; publicadas: number }[];
  sinVender: number;
};

export const ventas: Record<Periodo, Ventas> = {
  hoy: {
    rango: 'hoy',
    total: 14.96,
    vendidas: 4,
    noRetiradas: 0,
    barras: [
      { label: '9a', valor: 0 },
      { label: '12p', valor: 1 },
      { label: '3p', valor: 2 },
      { label: '6p', valor: 1 },
    ],
    metodos: [
      { metodo: 'Pago Móvil', monto: 7.98, cajas: 2 },
      { metodo: 'Zelle', monto: 6.98, cajas: 2 },
    ],
    porCaja: [
      { nombre: 'Caja de panadería', vendidas: 3, publicadas: 5 },
      { nombre: 'Caja dulce', vendidas: 1, publicadas: 3 },
    ],
    sinVender: 4,
  },
  semana: {
    rango: '19 – 25 oct',
    total: 66.82,
    vendidas: 18,
    noRetiradas: 2,
    barras: [
      { label: 'L', valor: 3 },
      { label: 'M', valor: 2 },
      { label: 'Mi', valor: 2 },
      { label: 'J', valor: 4 },
      { label: 'V', valor: 3 },
      { label: 'S', valor: 3 },
      { label: 'D', valor: 1 },
    ],
    metodos: [
      { metodo: 'Pago Móvil', monto: 36.9, cajas: 10 },
      { metodo: 'Zelle', monto: 29.92, cajas: 8 },
    ],
    porCaja: [
      { nombre: 'Caja de panadería', vendidas: 13, publicadas: 14 },
      { nombre: 'Caja dulce', vendidas: 5, publicadas: 8 },
    ],
    sinVender: 4,
  },
  mes: {
    rango: 'octubre',
    total: 263.47,
    vendidas: 71,
    noRetiradas: 5,
    barras: [
      { label: 'S1', valor: 15 },
      { label: 'S2', valor: 21 },
      { label: 'S3', valor: 17 },
      { label: 'S4', valor: 18 },
    ],
    metodos: [
      { metodo: 'Pago Móvil', monto: 147.63, cajas: 40 },
      { metodo: 'Zelle', monto: 115.84, cajas: 31 },
    ],
    porCaja: [
      { nombre: 'Caja de panadería', vendidas: 50, publicadas: 56 },
      { nombre: 'Caja dulce', vendidas: 21, publicadas: 32 },
    ],
    sinVender: 17,
  },
};

export type Quincena = {
  id: string;
  label: string;
  enCurso: boolean;
  vence?: string;
  cajas: number;
  vendido: number;
  mensualidad: number;
  mesMensualidad: string;
  creditos: number;
};

export const quincenas: Quincena[] = [
  {
    id: 'q1',
    label: '1 – 15 oct',
    enCurso: false,
    vence: '30/10',
    cajas: 36,
    vendido: 143.64,
    mensualidad: MEMBRESIA.mensual.precio,
    mesMensualidad: 'octubre',
    creditos: 2,
  },
  {
    id: 'q2',
    label: '16 – 31 oct',
    enCurso: true,
    cajas: 30,
    vendido: 107.83,
    mensualidad: 0,
    mesMensualidad: 'octubre',
    creditos: 1,
  },
];

export function iniciales(nombre: string): string {
  return nombre
    .split(' ')
    .slice(0, 2)
    .map((parte) => parte[0]?.toUpperCase() ?? '')
    .join('');
}

const fondosAvatar = ['#FFE3A8', '#FBD8D5', '#DEE7D0', '#EFD6AC', '#E6DDF0'];

export function colorAvatar(nombre: string): string {
  const suma = [...nombre].reduce((total, letra) => total + letra.charCodeAt(0), 0);
  return fondosAvatar[suma % fondosAvatar.length];
}

export function parsePrecio(texto: string): number {
  const numero = parseFloat(texto.replace(',', '.').replace(/[^0-9.]/g, ''));
  return Number.isFinite(numero) ? numero : 0;
}
