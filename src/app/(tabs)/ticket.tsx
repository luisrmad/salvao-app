import { useIsFocused, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Check, Flag, MessageCircle, Navigation } from 'lucide-react-native';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppState } from '@/app-state';
import { Btn, NumberBullet, proximamente, scrollDefaults, Txt } from '@/components/ui';
import { getCaja, getLocal, usd } from '@/data';
import { colors, fonts, radius, screenPadding } from '@/theme';

export default function Ticket() {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { orden: ordenId } = useLocalSearchParams<{ orden?: string }>();
  const { ordenes } = useAppState();
  const orden = ordenes.find((item) => item.id === ordenId) ?? ordenes[ordenes.length - 1];
  const caja = getCaja(orden.cajaId);
  const local = getLocal(caja.localId);
  // Los 4 números que el cliente le dice al local para retirar.
  const digitos = orden.referencia;
  const dia = caja.dia === 'hoy' ? 'hoy' : 'mañana';

  return (
    <ScrollView {...scrollDefaults} contentContainerStyle={styles.content}>
      {focused ? <StatusBar style="light" /> : null}
      <View style={[styles.hero, { paddingTop: insets.top + 8 }]}>
        <View style={styles.check}>
          <Check size={28} color={colors.verde} strokeWidth={3} />
        </View>
        <Txt variant="h1" color={colors.blanco} style={styles.titulo}>
          ¡Salvao! Tu caja es tuya
        </Txt>
        <Txt color={colors.blanco}>{local.nombre} confirmó tu pago</Txt>
      </View>

      <View style={styles.ticket}>
        <View style={styles.ticketHeader}>
          <View style={styles.flex}>
            <Txt variant="h3">{caja.nombre}</Txt>
            <Txt variant="muted">
              {local.nombre} · {local.direccion}
            </Txt>
          </View>
          <Txt variant="h3" color={colors.rojoPrecio} style={styles.precio}>
            {usd(orden.total)}
          </Txt>
        </View>

        <Txt variant="muted" style={[styles.centro, styles.codigoLabel]}>
          Código de retiro
        </Txt>
        <View
          style={styles.digitos}
          accessible
          accessibilityLabel={`Código de retiro ${digitos.split('').join(' ')}`}>
          {digitos.split('').map((digito, i) => (
            <View key={i} style={styles.digito}>
              <Txt style={styles.digitoTexto}>{digito}</Txt>
            </View>
          ))}
        </View>

        <View style={styles.retiro}>
          <Txt variant="small" color={colors.marron}>
            Retira {dia} entre
          </Txt>
          <Txt variant="h3">
            {caja.inicio} y {caja.fin}
          </Txt>
        </View>

        <View style={styles.botones}>
          <Btn
            title="Cómo llegar"
            kind="outline"
            style={styles.flex}
            icon={<Navigation size={16} color={colors.marron} />}
            onPress={() => Linking.openURL(`https://maps.apple.com/?daddr=${local.lat},${local.lng}`)}
          />
          <Btn
            title="Escribir"
            kind="outline"
            style={styles.flex}
            icon={<MessageCircle size={16} color={colors.marron} />}
            onPress={proximamente}
          />
        </View>
      </View>

      <View style={styles.pasos}>
        <Txt variant="h2">Al llegar al local</Txt>
        <View style={styles.paso}>
          <NumberBullet n={1} background={colors.mango} color={colors.marron} />
          <Txt style={styles.flex}>Dile al personal que vienes a retirar un Salvao.</Txt>
        </View>
        <View style={styles.paso}>
          <NumberBullet n={2} background={colors.mango} color={colors.marron} />
          <Txt style={styles.flex}>
            Dile tu código de retiro: <Txt variant="bodyBold">{digitos}</Txt>.
          </Txt>
        </View>
        <View style={styles.paso}>
          <NumberBullet n={3} background={colors.mango} color={colors.marron} />
          <Txt style={styles.flex}>El local te la entrega empacada. Si quieres, trae tu bolsa.</Txt>
        </View>

        <View style={styles.legal}>
          <Txt variant="muted">
            Le compraste a <Txt variant="muted" style={styles.negrita}>{local.nombre}</Txt>; Salvao es la plataforma que
            conecta. Tu reserva está pagada y es final: si no llegas antes de las {caja.fin}, el local puede disponer de
            la caja.
          </Txt>
        </View>

        <Btn
          title="Reportar un problema con mi caja"
          kind="outline"
          icon={<Flag size={16} color={colors.marron} />}
          onPress={proximamente}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingBottom: 24 },
  hero: {
    alignItems: 'center',
    gap: 6,
    paddingBottom: 90,
    paddingHorizontal: screenPadding,
    backgroundColor: colors.verde,
  },
  check: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.blanco,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  titulo: { fontFamily: fonts.black },
  ticket: {
    gap: 8,
    marginTop: -70,
    marginHorizontal: screenPadding,
    padding: 18,
    borderRadius: 24,
    backgroundColor: colors.blanco,
    shadowColor: colors.marron,
    shadowOpacity: 0.1,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
  },
  ticketHeader: { flexDirection: 'row', gap: 8 },
  precio: { fontFamily: fonts.black },
  centro: { textAlign: 'center' },
  codigoLabel: { marginTop: 10 },
  digitos: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginBottom: 6 },
  digito: {
    width: 58,
    height: 72,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.marron,
    backgroundColor: colors.cremaOscura,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digitoTexto: { fontFamily: fonts.black, fontSize: 36, lineHeight: 42, color: colors.marron },
  retiro: { padding: 12, borderRadius: 12, backgroundColor: colors.cremaOscura },
  botones: { flexDirection: 'row', gap: 8 },
  pasos: { gap: 12, paddingHorizontal: screenPadding, marginTop: 22 },
  paso: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  legal: { padding: 14, borderRadius: radius.card, backgroundColor: colors.arena },
  negrita: { fontFamily: fonts.bodyBold },
});
