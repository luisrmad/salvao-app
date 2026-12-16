import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import type { Database, Tables } from '@/lib/database.types';
import { useAuth } from '@/lib/auth';
import { registrarPush } from '@/lib/push';
import { supabase } from '@/lib/supabase';

export type Orden = Tables<'ordenes'>;
export type MetodoPago = Database['public']['Enums']['metodo_pago'];
export type EstadoOrden = Database['public']['Enums']['estado_orden'];

export const NOMBRE_METODO: Record<MetodoPago, string> = { pago_movil: 'Pago Móvil', zelle: 'Zelle' };

// Órdenes del cliente, con su caja. Se actualizan solas cuando el local confirma (tiempo real).
export type OrdenConCaja = Orden & {
  publicaciones: { nombre: string; retiro_inicio: string; retiro_fin: string; fecha: string } | null;
};

export function useMisOrdenes() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!userId) return;
    const canal = supabase
      // Nombre único por pantalla: supabase.channel() reutiliza un canal con el mismo nombre ya suscrito y falla.
      .channel(`ordenes-cliente-${userId}-${Math.random().toString(36).slice(2)}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'ordenes', filter: `cliente_id=eq.${userId}` },
        () => queryClient.invalidateQueries({ queryKey: ['mis-ordenes', userId] })
      )
      .subscribe();
    return () => {
      supabase.removeChannel(canal);
    };
  }, [userId, queryClient]);

  return useQuery({
    queryKey: ['mis-ordenes', userId],
    enabled: !!userId,
    refetchInterval: 30_000, // respaldo por si el tiempo real se corta
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ordenes')
        .select('*, publicaciones(nombre, retiro_inicio, retiro_fin, fecha)')
        .eq('cliente_id', userId!)
        .order('creado_en', { ascending: false })
        .limit(100);
      if (error) throw error;
      return data as OrdenConCaja[];
    },
  });
}

export function useOrden(id: string | undefined) {
  const { data, ...resto } = useMisOrdenes();
  return { orden: data?.find((o) => o.id === id), ...resto };
}

export type DatosPago = {
  pago_movil: { banco: string | null; telefono: string; rif: string | null; titular: string | null } | null;
  zelle: { correo: string; titular: string | null } | null;
};

export function useDatosPago(ordenId: string | undefined, activo: boolean) {
  return useQuery({
    queryKey: ['datos-pago', ordenId],
    enabled: !!ordenId && activo,
    staleTime: Infinity,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('datos_pago_de_orden', { p_orden: ordenId! });
      if (error) throw error;
      return data as unknown as DatosPago;
    },
  });
}

function useInvalidarOrdenes() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['mis-ordenes'] }),
      queryClient.invalidateQueries({ queryKey: ['catalogo'] }),
      queryClient.invalidateQueries({ queryKey: ['mi-resumen'] }),
    ]);
}

export function useReservar() {
  const invalidar = useInvalidarOrdenes();
  return useMutation({
    mutationFn: async (v: { publicacion: string; cantidad: number; usarCredito: boolean }) => {
      const { data, error } = await supabase.rpc('reservar', {
        p_publicacion: v.publicacion,
        p_cantidad: v.cantidad,
        p_usar_credito: v.usarCredito,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: invalidar,
  });
}

export function useReportarPago() {
  const invalidar = useInvalidarOrdenes();
  return useMutation({
    mutationFn: async (v: { orden: string; metodo: MetodoPago; referencia: string }) => {
      const { data, error } = await supabase.rpc('reportar_pago', {
        p_orden: v.orden,
        p_metodo: v.metodo,
        p_referencia: v.referencia,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: invalidar,
  });
}

export function useCancelarApartado() {
  const invalidar = useInvalidarOrdenes();
  return useMutation({
    mutationFn: async (orden: string) => {
      const { error } = await supabase.rpc('cancelar_apartado', { p_orden: orden });
      if (error) throw error;
    },
    onSuccess: invalidar,
  });
}

export function useCalificar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (v: { orden: string; estrellas: number; texto: string }) => {
      const { error } = await supabase.rpc('calificar', {
        p_orden: v.orden,
        p_estrellas: v.estrellas,
        p_texto: v.texto,
      });
      if (error) throw error;
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['mis-resenas'] }),
        queryClient.invalidateQueries({ queryKey: ['resenas'] }),
      ]),
  });
}

export function useMisResenas() {
  const { session } = useAuth();
  return useQuery({
    queryKey: ['mis-resenas', session?.user.id],
    enabled: !!session,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('resenas')
        .select('orden_id, estrellas')
        .eq('cliente_id', session!.user.id);
      if (error) throw error;
      return new Map(data.map((r) => [r.orden_id, r.estrellas]));
    },
  });
}

export function useReportarProblema() {
  return useMutation({
    mutationFn: async (v: { orden: string; motivo: string; texto: string; fotoUri: string | null; userId: string }) => {
      let fotoPath: string | null = null;
      if (v.fotoUri) {
        const respuesta = await fetch(v.fotoUri);
        const archivo = await respuesta.arrayBuffer();
        fotoPath = `${v.userId}/${v.orden}-${Date.now()}.jpg`;
        const { error: errorFoto } = await supabase.storage
          .from('reportes')
          .upload(fotoPath, archivo, { contentType: 'image/jpeg', upsert: false });
        if (errorFoto) throw errorFoto;
      }
      const { error } = await supabase.rpc('reportar_problema', {
        p_orden: v.orden,
        p_motivo: v.motivo,
        p_texto: v.texto,
        p_foto_path: fotoPath ?? undefined,
      });
      if (error) throw error;
    },
  });
}

// ---------- Favoritos ----------
export function useFavoritos() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['favoritos', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from('favoritos').select('local_id').eq('user_id', userId!);
      if (error) throw error;
      return data.map((f) => f.local_id);
    },
  });
  const alternar = useMutation({
    mutationFn: async (localId: string) => {
      const yaEs = query.data?.includes(localId);
      const { error } = yaEs
        ? await supabase.from('favoritos').delete().eq('user_id', userId!).eq('local_id', localId)
        : await supabase.from('favoritos').insert({ user_id: userId!, local_id: localId });
      if (error) throw error;
      // Al guardar un favorito pedimos permiso para avisarle al celular cuando publique.
      if (!yaEs) void registrarPush(true);
    },
    onMutate: async (localId) => {
      // Respuesta inmediata en pantalla; si falla, se corrige al recargar.
      queryClient.setQueryData<string[]>(['favoritos', userId], (actual = []) =>
        actual.includes(localId) ? actual.filter((id) => id !== localId) : [...actual, localId]
      );
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['favoritos', userId] }),
  });
  const favoritos = query.data ?? [];
  return {
    favoritos,
    esFavorito: (localId: string) => favoritos.includes(localId),
    alternarFavorito: (localId: string) => alternar.mutate(localId),
  };
}

// ---------- Perfil: impacto, racha, créditos ----------
export type Resumen = {
  cajas: number;
  ahorro: number;
  racha_semanas: number;
  credito_disponible: number;
  panas: number;
};

export function useMiResumen() {
  const { session } = useAuth();
  return useQuery({
    queryKey: ['mi-resumen', session?.user.id],
    enabled: !!session,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('mi_resumen');
      if (error) throw error;
      return data as unknown as Resumen;
    },
  });
}
