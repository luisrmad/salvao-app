import { router } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Legal } from '@/components/legal';
import { Txt } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { colors, screenPadding } from '@/theme';

// Se muestra una vez al crear la cuenta, y otra vez si cambian los términos.
export default function AceptarTerminos() {
  const insets = useSafeAreaInsets();
  const { aceptarTerminos } = useAuth();
  return (
    <View style={{ flex: 1, backgroundColor: colors.crema, paddingTop: insets.top + 16 }}>
      <View style={{ paddingHorizontal: screenPadding, marginBottom: 12, gap: 4 }}>
        <Txt variant="display">Antes de empezar</Txt>
        <Txt variant="muted">Lo importante de cómo funciona Salvao, en 5 puntos.</Txt>
      </View>
      <Legal
        onAceptar={async () => {
          await aceptarTerminos();
          // Espera a que _layout habilite las rutas de la app antes de ir a permisos.
          await new Promise((r) => setTimeout(r, 50));
          router.replace('/permisos');
        }}
      />
    </View>
  );
}
