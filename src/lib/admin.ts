import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { Database } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';

// Datos del panel de administración. Todo pasa por funciones del servidor que
// exigen ser admin y haber pasado el segundo factor (ver migración 0009).

type Fn = Database['public']['Functions'];
export type ResumenAdmin = Fn['admin_resumen']['Returns'][number];
export type SolicitudAdmin = Fn['admin_solicitudes']['Returns'][number];
export type EstadoCuentaAdmin = Fn['admin_estados_cuenta']['Returns'][number];
export type LocalAdmin = Fn['admin_locales']['Returns'][number];
export type ReporteAdmin = Fn['admin_reportes']['Returns'][number];
export type ResenaAdmin = Fn['admin_resenas_reportadas']['Returns'][number];
export type MiembroEquipo = Fn['admin_equipo']['Returns'][number];
export type UsuarioAdmin = Fn['admin_usuarios']['Returns'][number];
export type EstadoLocal = Database['public']['Enums']['estado_local'];

export const CATEGORIAS = ['Panaderías', 'Pastelerías y dulces', 'Restaurantes', 'Cafés', 'Mercados'] as const;

function useLista<K extends string, T>(clave: K, fn: () => PromiseLike<{ data: T[] | null; error: unknown }>) {
  return useQuery({
    queryKey: ['admin', clave],
    queryFn: async () => {
      const { data, error } = await fn();
      if (error) throw error;
      return data ?? [];
    },
  });
}

function useAccion<V>(fn: (v: V) => PromiseLike<{ error: unknown }>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (v: V) => {
      const { error } = await fn(v);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin'] }),
  });
}

// ---------- Segundo factor (app de autenticación) ----------
export function useNivelSeguridad(token: string | undefined) {
  return useQuery({
    queryKey: ['mfa', token],
    enabled: !!token,
    queryFn: async () => {
      const [nivel, factores] = await Promise.all([
        supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
        supabase.auth.mfa.listFactors(),
      ]);
      if (nivel.error) throw nivel.error;
      if (factores.error) throw factores.error;
      const verificado = factores.data.totp.find((f) => f.status === 'verified') ?? null;
      return { conSegundoFactor: nivel.data.currentLevel === 'aal2', factor: verificado };
    },
  });
}

// ---------- Listas ----------
export function useResumenAdmin() {
  return useQuery({
    queryKey: ['admin', 'resumen'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_resumen');
      if (error) throw error;
      return data[0] as ResumenAdmin;
    },
  });
}

export const useSolicitudesAdmin = () => useLista('solicitudes', () => supabase.rpc('admin_solicitudes'));
export const useEstadosCuentaAdmin = () => useLista('estados-cuenta', () => supabase.rpc('admin_estados_cuenta'));
export const useLocalesAdmin = () => useLista('locales', () => supabase.rpc('admin_locales'));
export const useReportesAdmin = () => useLista('reportes', () => supabase.rpc('admin_reportes'));
export const useResenasAdmin = () => useLista('resenas', () => supabase.rpc('admin_resenas_reportadas'));
export const useEquipoAdmin = () => useLista('equipo', () => supabase.rpc('admin_equipo'));
export const useUsuariosAdmin = (buscar: string) =>
  useQuery({
    queryKey: ['admin', 'usuarios', buscar],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_usuarios', { p_buscar: buscar });
      if (error) throw error;
      return data ?? [];
    },
  });
export const useHistorialAdmin = (tipo: 'usuario' | 'local', id: string, activo: boolean) =>
  useQuery({
    queryKey: ['admin', 'historial', tipo, id],
    enabled: activo,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_historial', { p_tipo: tipo, p_id: id });
      if (error) throw error;
      return data ?? [];
    },
  });

export function useTasasRecientes() {
  return useLista('tasas', () => supabase.from('tasas_bcv').select('*').order('fecha', { ascending: false }).limit(10));
}

export function useFotoReporteAdmin(path: string | null) {
  return useQuery({
    queryKey: ['admin', 'foto', path],
    enabled: !!path,
    staleTime: 50 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from('reportes').createSignedUrl(path!, 60 * 60);
      if (error) throw error;
      return data.signedUrl;
    },
  });
}

// ---------- Acciones ----------
export const useAprobarSolicitud = () =>
  useAccion((v: { id: string; categoria: string; direccion: string }) =>
    supabase.rpc('aprobar_solicitud', { p_solicitud: v.id, p_categoria: v.categoria, p_direccion: v.direccion }),
  );

export const useRechazarSolicitud = () =>
  useAccion((id: string) => supabase.rpc('rechazar_solicitud', { p_solicitud: id }));

export const useConfirmarPagoEstadoCuenta = () =>
  useAccion((id: string) => supabase.rpc('confirmar_pago_estado_cuenta', { p_estado: id }));

export const useSuspenderUsuario = () =>
  useAccion((v: { id: string; suspender: boolean; motivo: string }) =>
    supabase.rpc('admin_suspender_usuario', { p_usuario: v.id, p_suspender: v.suspender, p_motivo: v.motivo }),
  );

export const useCambiarEstadoLocal = () =>
  useAccion((v: { id: string; estado: EstadoLocal }) =>
    supabase.rpc('cambiar_estado_local', { p_local: v.id, p_estado: v.estado }),
  );

export const useResolverReporteAdmin = () =>
  useAccion((v: { id: string; solucion: 'repuesta' | 'reembolsada' | 'cerrado' }) =>
    supabase.rpc('admin_resolver_reporte', { p_reporte: v.id, p_solucion: v.solucion }),
  );

export const useModerarResena = () =>
  useAccion((v: { id: string; ocultar: boolean }) =>
    supabase.rpc('admin_moderar_resena', { p_resena: v.id, p_ocultar: v.ocultar }),
  );

export const useRegistrarTasa = () =>
  useAccion((v: { fecha: string; valor: number }) =>
    supabase.rpc('registrar_tasa_manual', { p_fecha: v.fecha, p_valor: v.valor }),
  );

export const useReiniciarSegundoFactor = () =>
  useAccion((id: string) => supabase.rpc('admin_reiniciar_segundo_factor', { p_admin: id }));

// Logo y foto de fachada de cada local (el admin las ve y puede cambiarlas).
export function useFotosLocales() {
  return useQuery({
    queryKey: ['admin', 'fotos-locales'],
    queryFn: async () => {
      const { data, error } = await supabase.from('locales').select('id, logo_url, foto_url');
      if (error) throw error;
      return new Map((data ?? []).map((l) => [l.id, { logo_url: l.logo_url, foto_url: l.foto_url }]));
    },
  });
}

export function useFotoLocalAdmin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (v: { local: string; campo: 'logo_url' | 'foto_url'; url: string }) => {
      const { error } = await supabase.rpc('admin_fotos_local', { p_local: v.local, p_campo: v.campo, p_url: v.url });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'fotos-locales'] }),
  });
}
