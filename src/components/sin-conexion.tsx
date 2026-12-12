import { useNetInfo } from '@react-native-community/netinfo';
import { WifiOff } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Txt } from '@/components/ui';
import { colors } from '@/theme';

// C28 · Sin conexión: aviso arriba mientras no haya internet. La app reintenta sola al volver.
export function SinConexion() {
  const insets = useSafeAreaInsets();
  const { isConnected } = useNetInfo();
  if (isConnected !== false) return null;
  return (
    <View style={[styles.aviso, { paddingTop: insets.top + 6 }]} accessibilityLiveRegion="polite">
      <WifiOff size={16} color={colors.blanco} />
      <Txt variant="h3" color={colors.blanco} style={styles.texto}>
        Sin conexión. Te mostramos lo último que cargó y reintentamos solos.
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  aviso: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 8,
    backgroundColor: colors.marron,
  },
  texto: { flex: 1, fontSize: 13 },
});
