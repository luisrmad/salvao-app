import { router } from 'expo-router';
import { MapPin } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Btn, Txt } from '@/components/ui';
import { useUbicacion } from '@/lib/ubicacion';
import { colors, screenPadding } from '@/theme';

// C04 · Permisos: ubicación para mostrar los locales cercanos.
export default function Permisos() {
  const insets = useSafeAreaInsets();
  const { pedirPermiso } = useUbicacion();

  const permitir = async () => {
    const ok = await pedirPermiso();
    router.replace(ok ? '/explorar' : '/ubicacion');
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 48, paddingBottom: insets.bottom + 16 }]}>
      <View style={styles.icono}>
        <MapPin size={40} color={colors.coral} />
      </View>
      <Txt variant="display" style={styles.centro}>
        ¿Te mostramos lo que cae cerca?
      </Txt>
      <Txt style={styles.centro}>
        Usamos tu ubicación solo mientras usas la app, para ordenar los locales por cercanía. No la guardamos.
      </Txt>
      <View style={styles.botones}>
        <Btn title="Permitir ubicación" onPress={permitir} />
        <Btn title="Elegir mi zona a mano" kind="outline" onPress={() => router.replace('/ubicacion')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.crema, paddingHorizontal: screenPadding + 4, gap: 16 },
  icono: {
    alignSelf: 'center',
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.mangoClaro,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  centro: { textAlign: 'center' },
  botones: { gap: 10, marginTop: 'auto' },
});
