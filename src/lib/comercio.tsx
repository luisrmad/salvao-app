import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';

import { fechaCaracas } from '@/data';
import { useAuth } from '@/lib/auth';
import type { Database, Tables } from '@/lib/database.types';
import type { DatosPago, MetodoPago } from '@/lib/ordenes';
import { supabase } from '@/lib/supabase';

// Todo lo del panel del comercio (web y teléfono). Cada llamada pasa por las
// funciones del backend, que revisan que la persona sea miembro del local.

export type LocalPropio = Tables<'locales'>;
export type OrdenLocal = Database['public']['Functions']['ordenes_del_local']['Returns'][number];
export type ReporteLocal = Database['public']['Functions']['reportes_del_local']['Returns'][number];
export type Plantilla = Tables<'plantillas'>;
export type Publicacion = Tables<'publicaciones'>;
export type ResenaLocal = Tables<'resenas'>;
export type EstadoCuenta = Tables<'estados_cuenta'>;
export type MiLocal = Database['public']['Functions']['mis_locales']['Returns'][number];

export type Validacion =
  | { resultado: 'ok' | 'usada'; orden: { id: string; numero: number; cliente: string; caja: string; cantidad: number; total: number; metodo: MetodoPago | null; entregada_en: string | null } }
  | { resultado: 'no_existe'; quedan?: number }
  | { resultado: 'bloqueado'; minutos: number };

export type Periodo = {
  desde: string;
  hasta: string;
  cajas: number;
  vendido: number;
  comision: number;
  membresia: number;
  creditos: number;
  total: number;
};

const CLAVE_LOCAL = 'salvao.comercio.local';

// ---------- Locales de la persona ----------
export function useMisLocales() {
  const { session } = useAuth();
  return useQuery({
    queryKey: ['mis-locales', session?.user.id],
    enabled: !!session,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('mis_locales');
      if (error) throw error;
      return data;
    },
  });
}

export function useMiSolicitud() {
  const { session } = useAuth();
  return useQuery({
    queryKey: ['mi-solicitud', session?.user.id],
    enabled: !!session,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('mi_solicitud');
      if (error) throw error;
      return data?.id ? data : null;
    },
  });
}

type Comercio = {
  localId: string;
  local: LocalPropio | undefined;
  locales: MiLocal[];
  cambiarLocal: (id: string) => void;
};

const ComercioContext = createContext<Comercio | null>(null);

// Se monta dentro del panel, cuando ya sabemos que la persona maneja al menos un local.
export function ComercioProvider({ locales, children }: { locales: MiLocal[]; children: ReactNode }) {
  const [elegido, setElegido] = useState<string | null>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    AsyncStorage.getItem(CLAVE_LOCAL).then((id) => setElegido((actual) => actual ?? id));
  }, []);

  const localId = locales.find((l) => l.id === elegido)?.id ?? locales[0].id;

  const local = useQuery({
    queryKey: ['mi-local', localId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('mi_local', { p_local: localId });
      if (error) throw error;
      return data;
    },
  });

  // Tiempo real: cualquier cambio en órdenes o publicaciones del local refresca el panel.
  useEffect(() => {
    const canal = supabase
      .channel(`panel-${localId}-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ordenes', filter: `local_id=eq.${localId}` }, () =>
        queryClient.invalidateQueries({ queryKey: ['panel', localId] })
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'publicaciones', filter: `local_id=eq.${localId}` },
        () => queryClient.invalidateQueries({ queryKey: ['panel', localId, 'publicaciones'] })
      )
      .subscribe();
    return () => {
      supabase.removeChannel(canal);
    };
  }, [localId, queryClient]);

  const value = useMemo<Comercio>(
    () => ({
      localId,
      local: local.data,
      locales,
      cambiarLocal: (id) => {
        setElegido(id);
        AsyncStorage.setItem(CLAVE_LOCAL, id);
      },
    }),
    [localId, local.data, locales]
  );

  return <ComercioContext.Provider value={value}>{children}</ComercioContext.Provider>;
}

export function useComercio(): Comercio {
  const c = useContext(ComercioContext);
  if (!c) throw new Error('useComercio debe usarse dentro del panel del comercio');
  return c;
}

function useInvalidarPanel() {
  const { localId } = useComercio();
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ['panel', localId] });
}

// ---------- Órdenes ----------
export function useOrdenesLocal(dias = 2) {
  const { localId } = useComercio();
  return useQuery({
    queryKey: ['panel', localId, 'ordenes', dias],
    refetchInterval: 30_000, // respaldo si el tiempo real se corta
    queryFn: async () => {
      const desde = new Date(Date.now() - dias * 86_400_000).toISOString();
      const { data, error } = await supabase.rpc('ordenes_del_local', { p_local: localId, p_desde: desde });
      if (error) throw error;
      return data;
    },
  });
}

export function useAccionOrden(accion: 'confirmar_pago' | 'rechazar_pago' | 'entregar') {
  const invalidar = useInvalidarPanel();
  return useMutation({
    mutationFn: async (orden: string) => {
      const { error } = await supabase.rpc(accion, { p_orden: orden });
      if (error) throw error;
    },
    onSuccess: invalidar,
  });
}

export function useValidarCodigo() {
  const { localId } = useComercio();
  return useMutation({
    mutationFn: async (codigo: string) => {
      const { data, error } = await supabase.rpc('validar_codigo', { p_local: localId, p_codigo: codigo });
      if (error) throw error;
      return data as unknown as Validacion;
    },
  });
}

// ---------- Cajas: plantillas y publicaciones ----------
export function usePlantillas() {
  const { localId } = useComercio();
  return useQuery({
    queryKey: ['panel', localId, 'plantillas'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('plantillas')
        .select('*')
        .eq('local_id', localId)
        .eq('activa', true)
        .order('creado_en');
      if (error) throw error;
      return data;
    },
  });
}

// Publicaciones desde una fecha (por defecto hoy: las de hoy y mañana).
export function usePublicacionesLocal(desde?: string) {
  const { localId } = useComercio();
  return useQuery({
    queryKey: ['panel', localId, 'publicaciones', desde ?? 'hoy'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('publicaciones')
        .select('*')
        .eq('local_id', localId)
        .gte('fecha', desde ?? fechaCaracas())
        .order('retiro_inicio');
      if (error) throw error;
      return data;
    },
  });
}

export function useGuardarPlantilla() {
  const { localId } = useComercio();
  const invalidar = useInvalidarPanel();
  return useMutation({
    mutationFn: async (p: {
      id: string | null;
      nombre: string;
      descripcion: string;
      precio: number;
      precioVitrina: number;
      inicio: string; // "18:00"
      fin: string;
    }) => {
      const { data, error } = await supabase.rpc('guardar_plantilla', {
        p_local: localId,
        p_id: p.id ?? (null as unknown as string), // null = caja nueva
        p_nombre: p.nombre,
        p_descripcion: p.descripcion,
        p_precio: p.precio,
        p_precio_vitrina: p.precioVitrina,
        p_inicio: p.inicio,
        p_fin: p.fin,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: invalidar,
  });
}

export function useArchivarPlantilla() {
  const invalidar = useInvalidarPanel();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc('archivar_plantilla', { p_plantilla: id });
      if (error) throw error;
    },
    onSuccess: invalidar,
  });
}

export function usePublicar() {
  const invalidar = useInvalidarPanel();
  return useMutation({
    mutationFn: async (v: { plantilla: string; fecha: string; cantidad: number }) => {
      const { data, error } = await supabase.rpc('publicar', {
        p_plantilla: v.plantilla,
        p_fecha: v.fecha,
        p_cantidad: v.cantidad,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: invalidar,
  });
}

export function useCancelarPublicacion() {
  const invalidar = useInvalidarPanel();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase.rpc('cancelar_publicacion', { p_publicacion: id });
      if (error) throw error;
      return data; // órdenes pagadas afectadas (hay que devolver el dinero)
    },
    onSuccess: invalidar,
  });
}

// ---------- Reseñas y reportes ----------
export function useResenasDelLocal() {
  const { localId } = useComercio();
  return useQuery({
    queryKey: ['panel', localId, 'resenas'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('resenas')
        .select('*')
        .eq('local_id', localId)
        .order('creado_en', { ascending: false })
        .limit(300);
      if (error) throw error;
      return data;
    },
  });
}

export function useResponderResena() {
  const invalidar = useInvalidarPanel();
  return useMutation({
    mutationFn: async (v: { resena: string; texto: string }) => {
      const { error } = await supabase.rpc('responder_resena', { p_resena: v.resena, p_texto: v.texto });
      if (error) throw error;
    },
    onSuccess: invalidar,
  });
}

export function useReportarResena() {
  const invalidar = useInvalidarPanel();
  return useMutation({
    mutationFn: async (resena: string) => {
      const { error } = await supabase.rpc('reportar_resena', { p_resena: resena });
      if (error) throw error;
    },
    onSuccess: invalidar,
  });
}

export function useReportesDelLocal() {
  const { localId } = useComercio();
  return useQuery({
    queryKey: ['panel', localId, 'reportes'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('reportes_del_local', { p_local: localId });
      if (error) throw error;
      return data;
    },
  });
}

export function useResolverReporte() {
  const invalidar = useInvalidarPanel();
  return useMutation({
    mutationFn: async (v: { reporte: string; solucion: Database['public']['Enums']['estado_reporte'] }) => {
      const { error } = await supabase.rpc('resolver_reporte', { p_reporte: v.reporte, p_solucion: v.solucion });
      if (error) throw error;
    },
    onSuccess: invalidar,
  });
}

export function useFotoReporte(path: string | null) {
  return useQuery({
    queryKey: ['foto-reporte', path],
    enabled: !!path,
    staleTime: 50 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from('reportes').createSignedUrl(path!, 3600);
      if (error) throw error;
      return data.signedUrl;
    },
  });
}

// ---------- Estado de cuenta ----------
export function usePeriodoActual() {
  const { localId } = useComercio();
  return useQuery({
    queryKey: ['panel', localId, 'periodo'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('periodo_actual', { p_local: localId });
      if (error) throw error;
      return data as unknown as Periodo;
    },
  });
}

export function useEstadosCuenta() {
  const { localId } = useComercio();
  return useQuery({
    queryKey: ['panel', localId, 'estados-cuenta'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('estados_cuenta')
        .select('*')
        .eq('local_id', localId)
        .order('desde', { ascending: false })
        .limit(24);
      if (error) throw error;
      return data;
    },
  });
}

export function useReportarPagoEstadoCuenta() {
  const invalidar = useInvalidarPanel();
  return useMutation({
    mutationFn: async (v: { estado: string; metodo: MetodoPago; referencia: string }) => {
      const { error } = await supabase.rpc('reportar_pago_estado_cuenta', {
        p_estado: v.estado,
        p_metodo: v.metodo,
        p_referencia: v.referencia,
      });
      if (error) throw error;
    },
    onSuccess: invalidar,
  });
}

export function useDatosPagoSalvao() {
  return useQuery({
    queryKey: ['datos-pago-salvao'],
    staleTime: 60 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('datos_pago_salvao');
      if (error) throw error;
      return data as unknown as DatosPago & { soporte_whatsapp: string | null };
    },
  });
}

// ---------- Datos del local ----------
export function useActualizarLocal() {
  const { localId } = useComercio();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (cambios: Partial<LocalPropio>) => {
      const { error } = await supabase.rpc('actualizar_local', { p_local: localId, p_cambios: cambios });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['mi-local', localId] }),
  });
}
