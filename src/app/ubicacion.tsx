import { router } from 'expo-router';
import { Check, LocateFixed, MapPin } from 'lucide-react-native';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Header } from '@/components/header';
import { scrollDefaults, Txt } from '@/components/ui';
import { useUbicacion, ZONAS } from '@/lib/ubicacion';
import { colors, radius, screenPadding } from '@/theme';

// C06 · Elegir ubicación: la actual o una de las zonas donde está Salvao.
export default function ElegirUbicacion() {
  const { zona, fuente, usarActual, elegirZona } = useUbicacion();

  const salir = () => (router.canGoBack() ? router.back() : router.replace('/explorar'));

  return (
    <View style={styles.screen}>
      <Header titulo="¿Dónde estás?" subtitulo="Te mostramos primero lo que está más cerca" />
      <ScrollView {...scrollDefaults} contentContainerStyle={styles.content}>
        <Pressable
          style={styles.fila}
          onPress={async () => {
            if (await usarActual()) salir();
            else Alert.alert('Sin permiso de ubicación', 'Puedes activarlo en los ajustes del teléfono o elegir tu zona.');
          }}>
          <LocateFixed size={22} color={colors.coral} />
          <Txt variant="h3" style={styles.flex}>
            Usar mi ubicación actual
          </Txt>
          {fuente === 'gps' ? <Check size={20} color={colors.verde} /> : null}
        </Pressable>
        <Txt variant="label" style={styles.label}>
          ZONAS CON LOCALES ALIADOS
        </Txt>
        {ZONAS.map((z) => (
          <Pressable
            key={z.nombre}
            style={styles.fila}
            onPress={async () => {
              await elegirZona(z.nombre);
              salir();
            }}>
            <MapPin size={22} color={colors.marron} />
            <Txt variant="h3" style={styles.flex}>
              {z.nombre}
            </Txt>
            {fuente === 'manual' && zona === z.nombre ? <Check size={20} color={colors.verde} /> : null}
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.crema },
  content: { paddingHorizontal: screenPadding, gap: 10, paddingBottom: 24 },
  flex: { flex: 1 },
  label: { marginTop: 12 },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
  },
});
