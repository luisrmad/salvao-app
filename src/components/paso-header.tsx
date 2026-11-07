import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Txt } from '@/components/ui';
import { colors, screenPadding } from '@/theme';

export function PasoHeader({ paso, titulo, right }: { paso: 1 | 2; titulo: string; right?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.wrap, { paddingTop: insets.top + 8 }]}>
      <View style={styles.row}>
        <Pressable accessibilityLabel="Volver" style={styles.back} onPress={() => router.back()}>
          <ChevronLeft size={22} color={colors.marron} />
        </Pressable>
        <View style={styles.flex}>
          <Txt variant="label">PASO {paso} DE 2</Txt>
          <Txt variant="h2">{titulo}</Txt>
        </View>
        {right}
      </View>
      <View style={styles.barras}>
        <View style={[styles.barra, styles.barraActiva]} />
        <View style={[styles.barra, paso === 2 && styles.barraActiva]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: screenPadding, paddingBottom: 12, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1 },
  back: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.blanco,
    borderWidth: 1,
    borderColor: colors.borde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  barras: { flexDirection: 'row', gap: 6 },
  barra: { flex: 1, height: 5, borderRadius: 3, backgroundColor: colors.borde },
  barraActiva: { backgroundColor: colors.coral },
});
