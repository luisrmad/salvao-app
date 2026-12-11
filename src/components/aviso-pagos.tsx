import { useEffect, useRef } from 'react';
import { Platform, Vibration } from 'react-native';

import { useOrdenesLocal } from '@/lib/comercio';

// Suena un "ding" corto con el audio del navegador (sin archivos externos).
function ding() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [880, 1320].forEach((frecuencia, i) => {
      const osc = ctx.createOscillator();
      const vol = ctx.createGain();
      osc.frequency.value = frecuencia;
      vol.gain.setValueAtTime(0.25, ctx.currentTime + i * 0.18);
      vol.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.18 + 0.35);
      osc.connect(vol).connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.18);
      osc.stop(ctx.currentTime + i * 0.18 + 0.4);
    });
  } catch {
    // Algunos navegadores bloquean el audio hasta que la persona toca la página.
  }
}

// Avisa al local cuando entra un pago por confirmar: sonido, notificación del
// navegador y contador en el título de la pestaña. En el teléfono, vibra.
export function AvisoPagos() {
  const { data } = useOrdenesLocal();
  const vistos = useRef<Set<string> | null>(null);
  const pendientes = (data ?? []).filter((o) => o.estado === 'por_confirmar');

  // Pedir permiso de notificaciones con el primer clic (los navegadores lo exigen así).
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof Notification === 'undefined') return;
    if (Notification.permission !== 'default') return;
    const pedir = () => void Notification.requestPermission();
    window.addEventListener('click', pedir, { once: true });
    return () => window.removeEventListener('click', pedir);
  }, []);

  useEffect(() => {
    if (!data) return;
    const ids = new Set(pendientes.map((o) => o.id));
    if (vistos.current) {
      const nuevos = pendientes.filter((o) => !vistos.current!.has(o.id));
      if (nuevos.length) {
        if (Platform.OS === 'web') {
          ding();
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && document.hidden) {
            new Notification('Salvao: pago por confirmar', {
              body: `${nuevos[0].cliente} reportó un pago (ref. ${nuevos[0].referencia}).`,
            });
          }
        } else {
          Vibration.vibrate([0, 300, 150, 300]);
        }
      }
    }
    vistos.current = ids;
    if (Platform.OS === 'web') {
      document.title = ids.size ? `(${ids.size}) Pagos por confirmar · Salvao` : 'Salvao · Panel de aliados';
    }
  }, [data]); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}
