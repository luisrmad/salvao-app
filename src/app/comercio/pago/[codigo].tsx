import { router, useLocalSearchParams } from 'expo-router';
import { Check } from 'lucide-react-native';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { datosDePago, plantillasIniciales, TASA_EJEMPLO } from '@/comercio-data';
import { useComercio } from '@/comercio-state';
import { Filas, VolverHeader } from '@/components/comercio-ui';
import { Btn, scrollDefaults, Txt } from '@/components/ui';
import { bolivares, usd } from '@/data';
import { colors, fonts, radius, screenPadding } from '@/theme';

export default function ConfirmarPago() {
  const insets = useSafeAreaInsets();
  const { codigo } = useLocalSearchParams<{ codigo: string }>();
  const { getOrden, confirmarPago, rechazarPago } = useComercio();
  const orden = getOrden(codigo);

  if (!orden) {
    return (
      <View style={styles.flex}>
        <VolverHeader titulo="Confirmar pago" />
        <Txt style={styles.vacio}>No encontramos esta orden.</Txt>
      </View>
    );
  }

  const enBolivares = orden.metodo === 'Pago Móvil';
  const caja = plantillasIniciales.find((plantilla) => plantilla.id === orden.plantillaId);
  const yaRevisado = orden.estado !== 'por-confirmar';

  const recibido = () => {
    confirmarPago(orden.codigo);
    router.back();
  };

  const noLoEncuentro = () => {
    Alert.alert(
      '¿No encuentras el pago?',
      `Le pediremos a ${orden.cliente.split(' ')[0]} revisar su comprobante. Su caja sigue apartada mientras tanto.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Avisar al cliente',
          onPress: () => {
            rechazarPago(orden.codigo);
            router.back();
          },
        },
      ]
    );
  };

  return (
    <View style={styles.flex}>
      <VolverHeader titulo="Confirmar pago" />
      <ScrollView {...scrollDefaults} contentContainerStyle={styles.content}>
        <View style={styles.monto}>
          <Txt style={styles.centro}>Busca en tu {enBolivares ? 'banco' : 'cuenta'} un {orden.metodo} de</Txt>
          <Txt style={styles.cifra}>{enBolivares ? bolivares(orden.total, TASA_EJEMPLO) : usd(orden.total)}</Txt>
          {enBolivares ? (
            <Txt variant="muted" style={styles.centro}>
              {usd(orden.total)} · Tasa BCV del {TASA_EJEMPLO.fecha} Bs. {TASA_EJEMPLO.valor.toFixed(2).replace('.', ',')}
            </Txt>
          ) : (
            <Txt variant="muted" style={styles.centro}>
              Pago en dólares, sin conversión
            </Txt>
          )}
          <View style={styles.referencia}>
            <Txt variant="h3" color={colors.blanco}>
              Ref. termina en {orden.codigo}
            </Txt>
          </View>
        </View>

        <Filas
          filas={[
            { label: 'Cliente', valor: orden.cliente },
            { label: 'Desde', valor: orden.desde },
            { label: 'Hacia', valor: datosDePago[orden.metodo] },
            {
              label: 'Orden',
              valor: `#SLV-${orden.codigo} · ${orden.cantidad} ${orden.cantidad === 1 ? 'caja' : 'cajas'}`,
              detalle: caja?.nombre,
            },
            { label: 'Reportado', valor: `Hoy ${orden.reportado}` },
          ]}
        />

        <Txt variant="muted">El dinero llega directo a tu cuenta. Salvao no lo toca: solo te ayuda a cruzar la referencia.</Txt>
      </ScrollView>

      <View style={[styles.botones, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        {yaRevisado ? (
          <Txt style={styles.centro}>Ya revisaste este pago.</Txt>
        ) : (
          <>
            <Btn
              title="Pago recibido"
              icon={<Check size={20} color={colors.blanco} />}
              style={styles.verde}
              onPress={recibido}
            />
            <Btn title="No lo encuentro" kind="outline" onPress={noLoEncuentro} />
            <Txt variant="small" style={styles.centro}>
              Le pediremos al cliente revisar su comprobante.
            </Txt>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.crema },
  content: { paddingHorizontal: screenPadding, paddingBottom: 24, gap: 14 },
  vacio: { padding: screenPadding },
  monto: {
    alignItems: 'center',
    gap: 6,
    padding: 20,
    borderRadius: radius.card,
    backgroundColor: '#FFF1D6',
    borderWidth: 1,
    borderColor: colors.mangoClaro,
  },
  centro: { textAlign: 'center' },
  cifra: { fontFamily: fonts.black, fontSize: 40, lineHeight: 48, color: colors.marron },
  referencia: {
    marginTop: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.marron,
  },
  botones: { paddingHorizontal: screenPadding, paddingTop: 12, gap: 10 },
  verde: { backgroundColor: colors.verde },
});
