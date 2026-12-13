import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Foto, Pill, Prices, Txt } from '@/components/ui';
import { Caja, descuento, Local, ventana } from '@/data';
import { colors, radius, sombra } from '@/theme';

// Fila de una caja con su local, para listas (búsqueda, "ver todas", directorio).
export function CajaFila({ caja, local }: { caja: Caja; local: Local }) {
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/caja/[id]', params: { id: caja.id } })}
      style={styles.fila}
      accessibilityRole="button"
      accessibilityLabel={`${local.nombre}, ${caja.nombre}`}>
      <Foto color={local.color} local={local} emojiSize={26} style={styles.foto}>
        <Pill background={colors.mango} style={styles.descuento}>
          -{descuento(caja)}%
        </Pill>
      </Foto>
      <View style={styles.flex}>
        <Txt variant="h3" numberOfLines={1}>
          {local.nombre}
        </Txt>
        <Txt variant="muted" numberOfLines={1}>
          {[caja.nombre, local.distancia].filter(Boolean).join(' · ')}
        </Txt>
        <View style={styles.pie}>
          <View style={styles.shrink}>
            <Txt variant="small" numberOfLines={1}>
              {ventana(caja)}
            </Txt>
            <Txt variant="small" numberOfLines={1} color={caja.quedan === 1 ? colors.rojoPrecio : undefined}>
              {caja.quedan === 1 ? '¡Queda 1!' : `Quedan ${caja.quedan}`}
            </Txt>
          </View>
          <Prices caja={caja} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  fila: {
    flexDirection: 'row',
    gap: 12,
    padding: 10,
    borderRadius: radius.card,
    backgroundColor: colors.blanco,
    ...sombra,
  },
  foto: { width: 86, height: 86, borderRadius: 12 },
  descuento: { position: 'absolute', top: 6, left: 6 },
  pie: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 'auto' },
});
