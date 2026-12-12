import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import type { Database } from '@/lib/database.types';

// Solo claves PÚBLICAS: la URL del proyecto y la clave anon/publishable.
// La seguridad está en la base de datos (RLS y funciones), no en esconder esta clave.
// Nunca pongas aquí la service_role.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  throw new Error(
    'Faltan EXPO_PUBLIC_SUPABASE_URL y EXPO_PUBLIC_SUPABASE_ANON_KEY. Copia .env.example a .env y complétalo.'
  );
}

export const supabase = createClient<Database>(url, anonKey, {
  auth: {
    storage: Platform.OS === 'web' && typeof window === 'undefined' ? undefined : AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: Platform.OS === 'web',
    flowType: 'pkce',
  },
});

// En el teléfono, renovar la sesión solo mientras la app está abierta.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (estado) => {
    if (estado === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

// Mensaje entendible para mostrar al usuario a partir de un error de Supabase.
export function mensajeDeError(error: unknown): string {
  const e = error as { code?: string; message?: string } | null;
  if (e?.code === 'P0001' && e.message) return e.message; // errores escritos en español en el servidor
  if (e?.message?.includes('Network request failed') || e?.message?.includes('Failed to fetch')) {
    return 'No hay conexión. Revisa tu internet e intenta de nuevo.';
  }
  // Errores de inicio de sesión (Supabase Auth).
  const espera = e?.message?.match(/after (\d+) seconds?/);
  if (espera) return `Por seguridad, espera ${espera[1]} segundos antes de pedir otro código.`;
  if (e?.code === 'over_email_send_rate_limit' || e?.code === 'over_request_rate_limit') {
    return 'Pediste muchos códigos seguidos. Espera unos minutos e intenta de nuevo.';
  }
  if (e?.code === 'otp_expired') return 'El código venció o no es correcto. Pide uno nuevo.';
  if (e?.code === 'mfa_verification_failed') return 'Ese código no es correcto.';
  return 'Algo salió mal. Intenta de nuevo en un momento.';
}
