import { router, useLocalSearchParams } from 'expo-router';
import { Check } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { anchoPanel, Filas, VolverHeader } from '@/components/comercio-ui';
import { Cargando } from '@/components/estado';
import { Btn, scrollDefaults, Txt } from '@/components/ui';
import { formatoBs, horaCaracas, telefonoLocal, textoTasa, usd } from '@/data';
import { useAccionOrden, useComercio, useOrdenesLocal } from '@/lib/comercio';
import { avisar, confirmar } from '@/lib/dialogo';
import { NOMBRE_METODO } from '@/lib/ordenes';
import { mensajeDeError } from '@/lib/supabase';
import { colors, fonts, radius, screenPadding } from '@/theme';

// K06 · Confirmar un pago: el local busca la transferencia en su banco y la aprueba.
export default function ConfirmarPago() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { local } = useComercio();
  const { data, isLoading } = useOrdenesLocal();
  const confirmarPago = useAccionOrden('confirmar_pago');
  const rechazarPago = useAccionOrden('rechazar_pago');
  const orden = data?.find((o) => o.id === id);

  if (isLoading) return <Cargando />;
  if (!orden) {
    return (
      <View style={styles.flex}>
        <VolverHeader titulo="Confirmar pago" />
        <Txt style={styles.vacio}>No encontramos esta orden.</Txt>
      </View>
    );
  }

  const enBolivares = orden.metodo !== 'zelle';
  const yaRevisado = orden.estado !== 'por_confirmar';
  const ocupado = confirmarPago.isPending || rechazarPago.isPending;
  const hacia = enBolivares
    ? [local?.pago_movil_banco, telefonoLocal(local?.pago_movil_telefono)].filter(Boolean).join(' · ')
    : (local?.zelle_correo ?? '');

  const recibido = async () => {
    try {
      await confirmarPago.mutateAsync(orden.id);
      router.back();
    } catch (e) {
      avisar('No pudimos confirmar el pago', mensajeDeError(e));
    }
  };

  const noLoEncuentro = async () => {
    const ok = await confirmar(
      '¿No encuentras el pago?',
      `Le pediremos a ${orden.cliente} revisar su comprobante. Tendrá unos minutos para corregirlo y su caja sigue apartada mientras tanto.`,
      'Avisar al cliente'
    );
    if (!ok) return;
    try {
      await rechazarPago.mutateAsync(orden.id);
      router.back();
    } catch (e) {
      avisar('No pudimos avisar al cliente', mensajeDeError(e));
    }
  };

  return (
    <View style={styles.flex}>
      <VolverHeader titulo="Confirmar pago" />
      <ScrollView {...scrollDefaults} contentContainerStyle={[styles.content, anchoPanel]}>
        <View style={styles.monto}>
          <Txt style={styles.centro}>
            Busca en tu {enBolivares ? 'banco' : 'cuenta'} un {orden.metodo ? NOMBRE_METODO[orden.metodo] : 'pago'} de
          </Txt>
          <Txt style={styles.cifra}>{enBolivares ? formatoBs(orden.total_bs) : usd(orden.total)}</Txt>
          {enBolivares ? (
            <Txt variant="muted" style={styles.centro}>
              {usd(orden.total)} · {textoTasa({ valor: orden.tasa_bcv, fecha: orden.tasa_fecha })}
            </Txt>
          ) : (
            <Txt variant="muted" style={styles.centro}>
              Pago en dólares, sin conversión
            </Txt>
          )}
          <View style={styles.referencia}>
            <Txt variant="h3" color={colors.blanco}>
              Ref. termina en {orden.referencia}
            </Txt>
          </View>
        </View>

        <Filas
          filas={[
            { label: 'Cliente', valor: orden.cliente },
            ...(hacia ? [{ label: 'Hacia', valor: hacia }] : []),
            {
              label: 'Orden',
              valor: `#${orden.numero} · ${orden.cantidad} ${orden.cantidad === 1 ? 'caja' : 'cajas'}`,
              detalle: orden.caja,
            },
            { label: 'Reportado', valor: `Hoy a las ${horaCaracas(orden.pago_reportado_en ?? orden.creado_en)}` },
          ]}
        />

        <Txt variant="muted">El dinero llega directo a tu cuenta. Salvao no lo toca: solo te ayuda a cruzar la referencia.</Txt>
      </ScrollView>

      <View style={[styles.botones, anchoPanel, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        {yaRevisado ? (
          <Txt style={styles.centro}>Ya revisaste este pago.</Txt>
        ) : (
          <>
            <Btn
              title={confirmarPago.isPending ? 'Confirmando…' : 'Pago recibido'}
              icon={<Check size={20} color={colors.blanco} />}
              style={styles.verde}
              disabled={ocupado}
              onPress={recibido}
            />
            <Btn title="No lo encuentro" kind="outline" disabled={ocupado} onPress={noLoEncuentro} />
            <Txt variant="small" style={styles.centro}>
              Confirma solo cuando veas el dinero en tu cuenta.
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
