import { Alert, Linking, Platform } from 'react-native';

import type { Local } from '@/data';

// Abre WhatsApp con el local (C31). Usamos wa.me, que funciona con o sin la app instalada.
export function escribirAlLocal(local: Pick<Local, 'whatsapp' | 'nombre'>, mensaje: string) {
  if (!local.whatsapp) return false;
  const numero = local.whatsapp.replace(/\D/g, '');
  abrir(`https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`);
  return true;
}

export function comoLlegar(local: Pick<Local, 'lat' | 'lng' | 'direccion' | 'nombre'>) {
  const destino =
    local.lat != null && local.lng != null ? `${local.lat},${local.lng}` : encodeURIComponent(`${local.nombre}, ${local.direccion}`);
  const url =
    Platform.OS === 'ios'
      ? `https://maps.apple.com/?daddr=${destino}`
      : `https://www.google.com/maps/dir/?api=1&destination=${destino}`;
  abrir(url);
}

// Abre un enlace sin que la app falle si el teléfono no lo puede abrir.
export function abrir(url: string) {
  Linking.openURL(url).catch(() => Alert.alert('No pudimos abrir el enlace', 'Inténtalo de nuevo en un momento.'));
}

// Abre el correo para escribirle a alguien. En iPhone falla si la app Mail no está instalada:
// probamos Gmail y, si tampoco, mostramos la dirección para que la copien.
export async function abrirCorreo(correo: string, asunto: string) {
  const s = encodeURIComponent(asunto);
  const intentos = [`mailto:${correo}?subject=${s}`];
  if (Platform.OS === 'ios') intentos.push(`googlegmail://co?to=${correo}&subject=${s}`);
  for (const url of intentos) {
    try {
      await Linking.openURL(url);
      return;
    } catch {
      // probamos la siguiente
    }
  }
  Alert.alert('Escríbenos a este correo', correo);
}
