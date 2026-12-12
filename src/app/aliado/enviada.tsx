import { router, useLocalSearchParams } from 'expo-router';
import { Check } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { comercioStyles, Sello } from '@/components/comercio-ui';
import { Btn, NumberBullet, scrollDefaults, Txt } from '@/components/ui';
import { colors, radius, screenPadding } from '@/theme';

const pasos = [
  { titulo: 'Te escribimos por WhatsApp', texto: 'Para confirmar la dirección y los datos de pago del local.' },
  { titulo: 'Armamos juntos tus cajas', texto: 'Qué suele sobrar, precio y horario de retiro.' },
  { titulo: 'Publicas tu primera caja', texto: 'Te damos acceso a tu panel de aliado.' },
];

export default function SolicitudEnviada() {
  const insets = useSafeAreaInsets();
  const { nombre } = useLocalSearchParams<{ nombre?: string }>();

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 32, paddingBottom: Math.max(insets.bottom, 16) }]}>
      <ScrollView {...scrollDefaults} contentContainerStyle={styles.content}>
        <Sello fondo={colors.verde} aro={colors.mangoClaro}>
          <Check size={40} color={colors.blanco} strokeWidth={3} />
        </Sello>
        <View style={styles.gap}>
          <Txt variant="display" style={comercioStyles.centro}>
            ¡Recibimos tu solicitud!
          </Txt>
          <Txt style={comercioStyles.centro}>
            Nuestro equipo ya está revisando los datos de{' '}
            <Txt variant="bodyBold">{nombre || 'tu local'}</Txt>.
          </Txt>
        </View>

        <View style={styles.card}>
          <Txt variant="label">LO QUE SIGUE</Txt>
          {pasos.map((paso, index) => (
            <View key={paso.titulo} style={styles.paso}>
              <NumberBullet
                n={index + 1}
                background={index === 0 ? colors.marron : colors.arena}
                color={index === 0 ? colors.blanco : colors.marron}
              />
              <View style={styles.flex}>
                <Txt variant="h3">{paso.titulo}</Txt>
                <Txt variant="muted">{paso.texto}</Txt>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      <Btn title="Volver al inicio" kind="dark" onPress={() => router.dismissAll()} />
      <Pressable style={styles.link} onPress={() => router.back()}>
        <Txt variant="link">Corregir un dato</Txt>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: 6 },
  screen: {
    flex: 1,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    backgroundColor: colors.crema,
    paddingHorizontal: screenPadding,
  },
  content: { gap: 24 },
  card: {
    gap: 16,
    padding: 18,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
  },
  paso: { flexDirection: 'row', gap: 14 },
  link: { alignItems: 'center', paddingVertical: 12 },
});
