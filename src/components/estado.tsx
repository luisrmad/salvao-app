import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Btn, Txt } from '@/components/ui';
import { mensajeDeError } from '@/lib/supabase';
import { colors, screenPadding } from '@/theme';

// Pantalla de "cargando" o de error con botón de reintentar.
export function Cargando() {
  return (
    <View style={styles.centro}>
      <ActivityIndicator color={colors.coral} size="large" />
    </View>
  );
}

export function ErrorCarga({ error, reintentar }: { error: unknown; reintentar: () => void }) {
  return (
    <View style={styles.centro}>
      <Txt variant="h2" style={styles.texto}>
        No pudimos cargar esto
      </Txt>
      <Txt variant="muted" style={styles.texto}>
        {mensajeDeError(error)}
      </Txt>
      <Btn title="Reintentar" kind="outline" onPress={reintentar} />
    </View>
  );
}

const styles = StyleSheet.create({
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: screenPadding },
  texto: { textAlign: 'center' },
});
