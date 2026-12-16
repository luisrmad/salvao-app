import { Href, router } from 'expo-router';
import { AlertTriangle, Bell, Check, Star } from 'lucide-react-native';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { Cargando } from '@/components/estado';
import { Header } from '@/components/header';
import { scrollDefaults, Txt } from '@/components/ui';
import { fechaCaracas, horaCaracas } from '@/data';
import { useCatalogo } from '@/lib/catalogo';
import { useMisOrdenes, useMisResenas } from '@/lib/ordenes';
import { colors, radius, screenPadding, sombra } from '@/theme';

type Aviso = { id: string; icono: typeof Bell; color: string; titulo: string; detalle: string; cuando: string; ir: Href };

function haceCuanto(iso: string): string {
  const min = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
  if (min < 1) return 'Ahora';
  if (min < 60) return `Hace ${min} min`;
  const horas = Math.floor(min / 60);
  if (horas < 24) return `Hace ${horas} h`;
  const dias = Math.floor(horas / 24);
  return dias === 1 ? 'Ayer' : `Hace ${dias} días`;
}

// C24 · Avisos: lo que pasó con tus cajas y lo que publicaron tus favoritos.
export default function Notificaciones() {
  const { data: ordenes, isLoading, refetch } = useMisOrdenes();
  const { data: calificadas } = useMisResenas();
  const { getLocal } = useCatalogo();

  if (isLoading) return <Cargando />;

  const avisos: Aviso[] = [];
  for (const o of ordenes ?? []) {
    const local = getLocal(o.local_id)?.nombre ?? 'El local';
    if (o.estado === 'pagada' && o.pagada_en) {
      avisos.push({
        id: `${o.id}-pagada`,
        icono: Check,
        color: colors.verde,
        titulo: `${local} confirmó tu pago`,
        detalle: `Tu código de retiro es ${o.codigo_retiro}.`,
        cuando: o.pagada_en,
        ir: { pathname: '/ticket', params: { orden: o.id } },
      });
    } else if (o.estado === 'rechazada') {
      avisos.push({
        id: `${o.id}-rechazada`,
        icono: AlertTriangle,
        color: colors.rojoPrecio,
        titulo: `${local} no encontró tu pago`,
        detalle: `Revisa la referencia antes de las ${horaCaracas(o.apartada_hasta)}.`,
        cuando: o.pago_reportado_en ?? o.creado_en,
        ir: { pathname: '/pagar', params: { orden: o.id } },
      });
    } else if (o.estado === 'entregada' && o.entregada_en && calificadas && !calificadas.has(o.id)) {
      avisos.push({
        id: `${o.id}-calificar`,
        icono: Star,
        color: colors.mango,
        titulo: `¿Qué tal tu caja de ${local}?`,
        detalle: 'Califícala para ayudar a otros rescatistas.',
        cuando: o.entregada_en,
        ir: { pathname: '/calificar', params: { orden: o.id } },
      });
    }
  }
  // Lo que publican los favoritos llega como notificación al celular, no se queda aquí (Andrea, 16 dic).
  avisos.sort((a, b) => b.cuando.localeCompare(a.cuando));
  const hoy = fechaCaracas();
  const deHoy = avisos.filter((a) => fechaCaracas(new Date(a.cuando)) === hoy);
  const antes = avisos.filter((a) => fechaCaracas(new Date(a.cuando)) !== hoy);

  return (
    <View style={styles.screen}>
      <Header titulo="Avisos" />
      <ScrollView
        {...scrollDefaults}
        refreshControl={<RefreshControl refreshing={false} onRefresh={() => void refetch()} />}
        contentContainerStyle={styles.content}>
        {avisos.length === 0 ? (
          <View style={styles.vacio}>
            <Bell size={40} color={colors.marronSuave} />
            <Txt variant="muted" style={styles.centro}>
              No tienes avisos. Aquí verás cuando un local confirme tu pago o te toque calificar una caja.
            </Txt>
          </View>
        ) : null}
        {[
          { titulo: 'HOY', lista: deHoy },
          { titulo: 'ANTES', lista: antes },
        ].map((grupo) =>
          grupo.lista.length ? (
            <View key={grupo.titulo} style={styles.grupo}>
              <Txt variant="label">{grupo.titulo}</Txt>
              {grupo.lista.map(({ id, icono: Icono, color, titulo, detalle, cuando, ir }) => (
                <Pressable key={id} style={styles.aviso} onPress={() => router.push(ir)}>
                  <View style={[styles.icono, { backgroundColor: color }]}>
                    <Icono size={18} color={colors.blanco} />
                  </View>
                  <View style={styles.flex}>
                    <Txt variant="h3">{titulo}</Txt>
                    <Txt variant="muted">{detalle}</Txt>
                    <Txt variant="small">{haceCuanto(cuando)}</Txt>
                  </View>
                </Pressable>
              ))}
            </View>
          ) : null
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.crema },
  content: { gap: 10, paddingHorizontal: screenPadding, paddingBottom: 24 },
  flex: { flex: 1 },
  centro: { textAlign: 'center' },
  grupo: { gap: 10, marginTop: 6 },
  vacio: { alignItems: 'center', gap: 12, paddingVertical: 32 },
  aviso: {
    flexDirection: 'row',
    gap: 12,
    padding: 14,
    borderRadius: radius.card,
    backgroundColor: colors.blanco,
    ...sombra,
  },
  icono: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
});
