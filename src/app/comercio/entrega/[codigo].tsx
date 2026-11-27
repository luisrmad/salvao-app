import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Check, CircleAlert } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { plantillasIniciales } from '@/comercio-data';
import { useComercio } from '@/comercio-state';
import { comercioStyles, Filas, Sello } from '@/components/comercio-ui';
import { Btn, scrollDefaults, Txt } from '@/components/ui';
import { colors, screenPadding } from '@/theme';

export default function EntregaLista() {
  const insets = useSafeAreaInsets();
  const { codigo } = useLocalSearchParams<{ codigo: string }>();
  const { getOrden, plantillas } = useComercio();
  const orden = getOrden(codigo);
  const caja = [...plantillas, ...plantillasIniciales].find((plantilla) => plantilla.id === orden?.plantillaId);

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 40, paddingBottom: Math.max(insets.bottom, 16) }]}>
      <StatusBar style="light" />
      <ScrollView {...scrollDefaults} contentContainerStyle={styles.content}>
        <Sello fondo={colors.blanco} aro="rgba(255,255,255,0.15)">
          <Check size={40} color={colors.verde} strokeWidth={3} />
        </Sello>
        <View>
          <Txt style={[comercioStyles.heroTitulo, comercioStyles.centro]}>Entrega lista</Txt>
          {orden ? (
            <Txt color={colors.blanco} style={comercioStyles.centro}>
              Dale{' '}
              <Txt variant="bodyBold" color={colors.blanco}>
                {orden.cantidad} {orden.cantidad === 1 ? 'caja' : 'cajas'}
              </Txt>{' '}
              a {orden.cliente}
            </Txt>
          ) : null}
        </View>
        {orden ? (
          <Filas
            oscuro
            filas={[
              { label: 'Orden', valor: `#SLV-${orden.codigo}` },
              { label: 'Caja', valor: caja?.nombre ?? 'Caja sorpresa' },
              { label: 'Pago', valor: `${orden.metodo} · confirmado` },
              { label: 'Hora', valor: orden.entregadaA ?? '' },
            ]}
          />
        ) : null}
        <View style={styles.aviso}>
          <CircleAlert size={20} color={colors.blanco} />
          <Txt color={colors.blanco} style={styles.flex}>
            Venta registrada en tus movimientos. Este código ya no se puede volver a usar.
          </Txt>
        </View>
      </ScrollView>

      <View style={styles.botones}>
        <Btn title="Validar otro código" kind="outline" onPress={() => router.replace('/comercio/codigo')} />
        <Btn title="Volver a órdenes" kind="primary" style={styles.transparente} onPress={() => router.back()} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.verde, paddingHorizontal: screenPadding },
  content: { gap: 24 },
  aviso: { flexDirection: 'row', gap: 10 },
  botones: { gap: 4 },
  transparente: { backgroundColor: 'transparent' },
});
