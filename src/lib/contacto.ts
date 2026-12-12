import { Linking, Platform } from 'react-native';

import type { Local } from '@/data';

// Abre WhatsApp con el local (C31). Usamos wa.me, que funciona con o sin la app instalada.
export function escribirAlLocal(local: Pick<Local, 'whatsapp' | 'nombre'>, mensaje: string) {
  if (!local.whatsapp) return false;
  const numero = local.whatsapp.replace(/\D/g, '');
  Linking.openURL(`https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`);
  return true;
}

export function comoLlegar(local: Pick<Local, 'lat' | 'lng' | 'direccion' | 'nombre'>) {
  const destino =
    local.lat != null && local.lng != null ? `${local.lat},${local.lng}` : encodeURIComponent(`${local.nombre}, ${local.direccion}`);
  const url =
    Platform.OS === 'ios'
      ? `https://maps.apple.com/?daddr=${destino}`
      : `https://www.google.com/maps/dir/?api=1&destination=${destino}`;
  Linking.openURL(url);
}
