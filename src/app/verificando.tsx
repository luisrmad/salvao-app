import { router, useLocalSearchParams } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useEffect } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppState } from '@/app-state';
import { Btn, Card, proximamente, scrollDefaults, Txt } from '@/components/ui';
import { bolivares, getCaja, getLocal, usd } from '@/data';
import { colors, screenPadding } from '@/theme';

// En la versión de prueba el local "confirma" solo, para poder ver el ticket.
const SEGUNDOS_SIMULADOS = 6;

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
  const { orden: ordenId, nueva } = useLocalSearchParams<{ orden: string; nueva?: string }>();
  const { ordenes, confirmarOrden } = useAppState();
  const orden = ordenes.find((item) => item.id === ordenId) ?? ordenes[0];
  const caja = getCaja(orden.cajaId);
  const local = getLocal(caja.localId);
  const dia = caja.dia === 'hoy' ? 'Hoy' : 'Mañana';
  const monto = orden.metodo === 'Pago Móvil' ? bolivares(orden.total) : usd(orden.total);

  useEffect(() => {
    if (!nueva) {
      return;
    }
    const timer = setTimeout(() => {
      confirmarOrden(ordenId);
      router.dismissAll();
      router.navigate({ pathname: '/ticket', params: { orden: ordenId } });
    }, SEGUNDOS_SIMULADOS * 1000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nueva, ordenId]);

  const irAMisCajas = () => {
    router.dismissAll();
    router.navigate('/mis-cajas');
  };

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
        {local.nombre} está revisando tu transferencia. Te avisamos apenas la confirme.
      </Txt>
      <View style={styles.resumen}>
        <Txt variant="h3" style={styles.resumenText}>
          {orden.metodo} · {monto} · Ref. {orden.referencia}
        </Txt>
      </View>

      <Card style={styles.pasos}>
        <Paso estado="hecho" titulo="Caja apartada" detalle={`${dia}, retiro de ${caja.inicio} a ${caja.fin}`} />
        <Paso estado="hecho" titulo="Referencia enviada" detalle="Hace un momento" />
        <Paso estado="actual" titulo="El local confirma tu pago" detalle="Suele tardar menos de 10 minutos" />
        <Paso estado="pendiente" titulo="Recibes tu ticket" />
      </Card>

      <View style={styles.pie}>
        <Btn title="Ir a Mis cajas" kind="dark" onPress={irAMisCajas} />
        <Txt variant="muted" style={styles.centro}>
          ¿Pasaron más de 15 minutos?{' '}
          <Txt variant="link" onPress={proximamente}>
            Escríbele al local
          </Txt>
        </Txt>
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
