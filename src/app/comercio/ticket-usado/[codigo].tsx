import { router, useLocalSearchParams } from 'expo-router';
import { X } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useComercio } from '@/comercio-state';
import { comercioStyles, Filas, Nota, Sello } from '@/components/comercio-ui';
import { Btn, scrollDefaults, Txt } from '@/components/ui';
import { colors, screenPadding } from '@/theme';

export default function TicketUsado() {
  const insets = useSafeAreaInsets();
  const { codigo } = useLocalSearchParams<{ codigo: string }>();
  const { getOrden } = useComercio();
  const orden = getOrden(codigo);

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 40, paddingBottom: Math.max(insets.bottom, 16) }]}>
      <ScrollView {...scrollDefaults} contentContainerStyle={styles.content}>
        <Sello fondo={colors.coral} aro={colors.rosa}>
          <X size={40} color={colors.blanco} strokeWidth={3} />
        </Sello>
        <View>
          <Txt variant="display" style={comercioStyles.centro}>
            Este ticket ya se usó
          </Txt>
          <Txt style={comercioStyles.centro}>No entregues otra caja con este código.</Txt>
        </View>
        {orden ? (
          <Filas
            filas={[
              { label: 'Orden', valor: `#SLV-${orden.codigo}` },
              { label: 'Cliente', valor: orden.cliente },
              { label: 'Entregada', valor: `Hoy ${orden.entregadaA ?? ''}` },
            ]}
          />
        ) : null}
        <Nota>
          Si el cliente dice que no la recibió, pídele que escriba a la Ayuda de Salvao por WhatsApp (está en su
          Perfil). Nosotros lo revisamos con él.
        </Nota>
      </ScrollView>

      <View style={styles.botones}>
        <Btn title="Volver a órdenes" kind="dark" onPress={() => router.back()} />
        <Pressable style={styles.link} onPress={() => router.replace('/comercio/codigo')}>
          <Txt variant="link">Probar con otro código</Txt>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.crema, paddingHorizontal: screenPadding },
  content: { gap: 22 },
  botones: { gap: 4 },
  link: { alignItems: 'center', paddingVertical: 12 },
});
