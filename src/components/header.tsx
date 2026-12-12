import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Txt } from '@/components/ui';
import { colors, screenPadding } from '@/theme';

// Cabecera simple con flecha para volver, para las pantallas del cliente.
export function Header({ titulo, subtitulo, right }: { titulo: string; subtitulo?: string; right?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.wrap, { paddingTop: insets.top + 8 }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Volver"
        style={styles.back}
        onPress={() => (router.canGoBack() ? router.back() : router.replace(Platform.OS === 'web' ? '/' : '/explorar'))}>
        <ChevronLeft size={22} color={colors.marron} />
      </Pressable>
      <View style={styles.flex}>
        <Txt variant="h2" numberOfLines={1}>
          {titulo}
        </Txt>
        {subtitulo ? <Txt variant="muted">{subtitulo}</Txt> : null}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: screenPadding, paddingBottom: 12 },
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
});
