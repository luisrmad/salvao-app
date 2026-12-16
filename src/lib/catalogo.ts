import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import {
  Caja,
  Categoria,
  colorDeLocal,
  distanciaTexto,
  fechaCaracas,
  horaCaracas,
  Local,
  metrosEntre,
  Tasa,
} from '@/data';
import { supabase } from '@/lib/supabase';
import { useUbicacion } from '@/lib/ubicacion';

// Catálogo público: locales activos y cajas de hoy y mañana con horario vigente.
async function cargarCatalogo() {
  const ahora = new Date().toISOString();
  const [locales, publicaciones, top] = await Promise.all([
    supabase.from('locales_publicos').select('*'),
    supabase
      .from('publicaciones')
      .select('id, local_id, nombre, descripcion, fecha, precio, precio_vitrina, retiro_inicio, retiro_fin, cantidad, reservadas')
      .eq('cancelada', false)
      .gt('retiro_fin', ahora)
      .order('retiro_inicio'),
    supabase.rpc('top_del_mes'),
  ]);
  if (locales.error) throw locales.error;
  if (publicaciones.error) throw publicaciones.error;
  if (top.error) throw top.error;
  return { locales: locales.data, publicaciones: publicaciones.data, top: top.data };
}

export function useCatalogo() {
  const { ubicacion } = useUbicacion();
  const query = useQuery({ queryKey: ['catalogo'], queryFn: cargarCatalogo, refetchInterval: 60_000 });

  const datos = useMemo(() => {
    const hoy = fechaCaracas();
    const puestos = new Map((query.data?.top ?? []).map((t) => [t.local_id, t.puesto]));
    const cajasMes = new Map((query.data?.top ?? []).map((t) => [t.local_id, t.cajas]));
    const locales: Local[] = (query.data?.locales ?? []).flatMap((l) => {
      if (!l.id || !l.nombre) return [];
      const distanciaM =
        ubicacion && l.lat != null && l.lng != null ? metrosEntre(ubicacion, { lat: l.lat, lng: l.lng }) : null;
      return [
        {
          id: l.id,
          nombre: l.nombre,
          inicial: l.nombre.trim()[0]?.toUpperCase() ?? 'S',
          tipo: l.tipo ?? '',
          categoria: (l.categoria ?? 'Restaurantes') as Categoria,
          zona: l.zona ?? '',
          direccion: l.direccion ?? '',
          distancia: distanciaTexto(distanciaM),
          distanciaM,
          rating: l.rating ?? 0,
          resenas: l.resenas ?? 0,
          horario: l.horario ?? '',
          puestoTop: puestos.get(l.id) ?? null,
          cajasMes: cajasMes.get(l.id) ?? null,
          color: colorDeLocal(l.id),
          fotoUrl: l.foto_url,
          logoUrl: l.logo_url,
          whatsapp: l.whatsapp,
          lat: l.lat,
          lng: l.lng,
        },
      ];
    });
    const activos = new Set(locales.map((l) => l.id));
    const cajas: Caja[] = (query.data?.publicaciones ?? [])
      .filter((p) => activos.has(p.local_id))
      .map((p) => ({
        id: p.id,
        localId: p.local_id,
        nombre: p.nombre,
        descripcion: p.descripcion,
        dia: p.fecha === hoy ? 'hoy' : 'manana',
        inicio: horaCaracas(p.retiro_inicio),
        fin: horaCaracas(p.retiro_fin),
        retiroInicio: p.retiro_inicio,
        retiroFin: p.retiro_fin,
        precio: Number(p.precio),
        precioVitrina: Number(p.precio_vitrina),
        quedan: p.cantidad - p.reservadas,
      }));
    const porId = new Map(locales.map((l) => [l.id, l]));
    return {
      locales,
      cajas,
      getLocal: (id: string) => porId.get(id),
      getCaja: (id: string) => cajas.find((c) => c.id === id),
      cajasDeLocal: (localId: string, dia?: Caja['dia']) =>
        cajas.filter((c) => c.localId === localId && (!dia || c.dia === dia)),
    };
  }, [query.data, ubicacion]);

  return { ...datos, cargando: query.isLoading, error: query.error, recargar: () => void query.refetch() };
}

export function useTasa() {
  const query = useQuery({
    queryKey: ['tasa'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('tasa_vigente');
      if (error) throw error;
      return data?.fecha ? ({ valor: Number(data.valor), fecha: data.fecha } satisfies Tasa) : null;
    },
    refetchInterval: 10 * 60_000,
  });
  return { tasa: query.data ?? null, cargando: query.isLoading };
}

export function useResenasLocal(localId: string | undefined) {
  return useQuery({
    queryKey: ['resenas', localId],
    enabled: !!localId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('resenas')
        .select('id, autor, estrellas, texto, respuesta, creado_en')
        .eq('local_id', localId!)
        .eq('oculta', false)
        .order('creado_en', { ascending: false })
        .limit(100);
      if (error) throw error;
      return data;
    },
  });
}
