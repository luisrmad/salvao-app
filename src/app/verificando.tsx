import { router, useLocalSearchParams } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useEffect } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Cargando, ErrorCarga } from '@/components/estado';
import { Btn, Card, scrollDefaults, Txt } from '@/components/ui';
import { formatoBs, horaCaracas, usd } from '@/data';
import { useCatalogo } from '@/lib/catalogo';
import { escribirAlLocal } from '@/lib/contacto';
import { NOMBRE_METODO, useOrden } from '@/lib/ordenes';
import { colors, screenPadding } from '@/theme';

function Paso({ titulo, detalle, estado }: { titulo: string; detalle?: string; estado: 'hecho' | 'actual' | 'pendiente' }) {
  return (
    <View style={styles.paso}>
      <View style={[styles.marca, estado === 'hecho' && styles.hecho, estado === 'actual' && styles.actual, estado === 'pendiente' && styles.pendiente]}>
        {estado === 'hecho' ? <Check size={16} color={colors.blanco} strokeWidth={3} /> : null}
        {estado === 'actual' ? <View style={styles.punto} /> : null}
      </View>
      <View style={styles.flex}>
        <Txt variant="h3" color={estado === 'pendiente' ? colors.marronSuave : undefined}>
          {titulo}
        </Txt>
        {detalle ? <Txt variant="muted">{detalle}</Txt> : null}
      </View>
    </View>
  );
}

export default function Verificando() {
  const insets = useSafeAreaInsets();
  const { orden: ordenId } = useLocalSearchParams<{ orden: string }>();
  // La orden se actualiza sola (tiempo real) cuando el local confirma o rechaza.
  const { orden, isLoading, error, refetch } = useOrden(ordenId);
  const { getLocal } = useCatalogo();

  useEffect(() => {
    if (!orden) return;
    if (orden.estado === 'pagada' || orden.estado === 'entregada') {
      router.dismissAll();
      router.navigate({ pathname: '/ticket', params: { orden: orden.id } });
    } else if (orden.estado === 'rechazada' || orden.estado === 'apartada') {
      router.replace({ pathname: '/pagar', params: { orden: orden.id } });
    }
  }, [orden]);

  if (isLoading) return <Cargando />;
  if (error) return <ErrorCarga error={error} reintentar={refetch} />;
  if (!orden) return <ErrorCarga error={new Error('No encontramos esta reserva.')} reintentar={refetch} />;

  const local = getLocal(orden.local_id);
  const nombreLocal = local?.nombre ?? 'El local';
  const caja = orden.publicaciones;
  const monto = orden.metodo === 'zelle' ? usd(orden.total) : formatoBs(orden.total_bs);
  const cerrada = orden.estado === 'expirada' || orden.estado === 'cancelada_local' || orden.estado === 'no_retirada';

  const irAMisCajas = () => {
    router.dismissAll();
    router.navigate('/mis-cajas');
  };

  const escribir = () =>
    local &&
    escribirAlLocal(
      local,
      `Hola, soy cliente de Salvao. Te envié el pago de la orden #${orden.numero} (${monto}, ref. ${orden.referencia}). ¿Me la puedes confirmar?`
    );

  if (cerrada) {
    return (
      <View style={[styles.screen, styles.content, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 16 }]}>
        <Txt variant="display" style={styles.centro}>
          Esta reserva se cerró
        </Txt>
        <Txt style={styles.centro}>
          {orden.estado === 'cancelada_local'
            ? `${nombreLocal} canceló la reserva. Si ya pagaste, escríbele para que te devuelva el dinero.`
            : 'Se acabó el tiempo para pagar y la caja se liberó.'}
        </Txt>
        <View style={styles.pie}>
          <Btn title="Ir a Mis cajas" kind="dark" onPress={irAMisCajas} />
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      {...scrollDefaults}
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 16 }]}>
      <View style={styles.halo}>
        <View style={styles.circulo}>
          <ActivityIndicator size="large" color={colors.coral} />
        </View>
      </View>

      <Txt variant="display" style={styles.centro}>
        Verificando tu pago
      </Txt>
      <Txt style={styles.centro}>
        {nombreLocal} está revisando tu transferencia. Te avisamos apenas la confirme.
      </Txt>
      <View style={styles.resumen}>
        <Txt variant="h3" style={styles.resumenText}>
          {orden.metodo ? NOMBRE_METODO[orden.metodo] : ''} · {monto} · Ref. {orden.referencia}
        </Txt>
      </View>

      <Card style={styles.pasos}>
        <Paso
          estado="hecho"
          titulo="Caja apartada"
          detalle={caja ? `Retiro de ${horaCaracas(caja.retiro_inicio)} a ${horaCaracas(caja.retiro_fin)}` : undefined}
        />
        <Paso
          estado="hecho"
          titulo="Referencia enviada"
          detalle={orden.pago_reportado_en ? `A las ${horaCaracas(orden.pago_reportado_en)}` : undefined}
        />
        <Paso estado="actual" titulo="El local confirma tu pago" detalle="Suele tardar menos de 10 minutos" />
        <Paso estado="pendiente" titulo="Recibes tu código de retiro" />
      </Card>

      <View style={styles.pie}>
        <Btn title="Ir a Mis cajas" kind="dark" onPress={irAMisCajas} />
        {local?.whatsapp ? (
          <Txt variant="muted" style={styles.centro}>
            ¿Pasaron más de 15 minutos?{' '}
            <Txt variant="link" onPress={escribir}>
              Escríbele al local
            </Txt>
          </Txt>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.crema },
  flex: { flex: 1 },
  content: { flexGrow: 1, alignItems: 'stretch', gap: 12, paddingHorizontal: screenPadding },
  halo: {
    alignSelf: 'center',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: colors.mangoClaro,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  circulo: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.blanco,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centro: { textAlign: 'center' },
  resumen: {
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
  },
  resumenText: { fontSize: 13 },
  pasos: { gap: 14, marginTop: 8 },
  paso: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  marca: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  hecho: { backgroundColor: colors.verdeOk },
  actual: { borderWidth: 2, borderColor: colors.coral },
  pendiente: { backgroundColor: colors.arena },
  punto: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.coral },
  pie: { gap: 12, marginTop: 'auto', paddingTop: 20 },
});
