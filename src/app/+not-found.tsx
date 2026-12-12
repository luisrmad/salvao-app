import { router } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';

import { Btn, Txt } from '@/components/ui';
import { colors, screenPadding } from '@/theme';

// Dirección que no existe.
export default function NoEncontrada() {
  return (
    <View style={styles.pantalla}>
      <Txt variant="logo">salvao</Txt>
      <Txt variant="display" style={styles.centro}>
        Esta página no existe
      </Txt>
      <Txt variant="muted" style={styles.centro}>
        Puede que el enlace esté mal escrito o que la página ya no esté.
      </Txt>
      <Btn title="Ir al inicio" onPress={() => router.replace(Platform.OS === 'web' ? '/' : '/explorar')} />
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    padding: screenPadding,
    backgroundColor: colors.crema,
  },
  centro: { textAlign: 'center', maxWidth: 420 },
});
