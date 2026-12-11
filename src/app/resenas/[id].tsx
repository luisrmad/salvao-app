import { useLocalSearchParams } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';

import { Cargando, ErrorCarga } from '@/components/estado';
import { Header } from '@/components/header';
import { Estrellas, ResenaItem } from '@/components/resena-item';
import { Txt } from '@/components/ui';
import { useCatalogo, useResenasLocal } from '@/lib/catalogo';
import { colors, fonts, radius, screenPadding } from '@/theme';

// C33 · Todas las reseñas de un local.
export default function ResenasLocal() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getLocal } = useCatalogo();
  const { data, isLoading, error, refetch } = useResenasLocal(id);
  const local = getLocal(id);

  if (isLoading) return <Cargando />;
  if (error) return <ErrorCarga error={error} reintentar={() => void refetch()} />;

  const resenas = data ?? [];
  const promedio = resenas.length ? resenas.reduce((s, r) => s + r.estrellas, 0) / resenas.length : 0;
  const conteo = [5, 4, 3, 2, 1].map((n) => ({ n, total: resenas.filter((r) => r.estrellas === n).length }));

  return (
    <View style={styles.screen}>
      <Header titulo="Reseñas" subtitulo={local?.nombre} />
      <FlatList
        data={resenas}
        keyExtractor={(r) => r.id}
        contentContainerStyle={styles.lista}
        ListHeaderComponent={
          resenas.length ? (
            <View style={styles.resumen}>
              <View style={styles.promedio}>
                <Txt style={styles.numero}>{promedio.toFixed(1)}</Txt>
                <Estrellas n={Math.round(promedio)} size={14} />
                <Txt variant="small">
                  {resenas.length} {resenas.length === 1 ? 'reseña' : 'reseñas'}
                </Txt>
              </View>
              <View style={styles.barras}>
                {conteo.map(({ n, total }) => (
                  <View key={n} style={styles.barraFila}>
                    <Txt variant="small" style={styles.barraN}>
                      {n}
                    </Txt>
                    <View style={styles.barraFondo}>
                      <View style={[styles.barra, { width: `${(total / resenas.length) * 100}%` }]} />
                    </View>
                  </View>
                ))}
              </View>
            </View>
          ) : undefined
        }
        ListEmptyComponent={<Txt variant="muted">Este local todavía no tiene reseñas.</Txt>}
        renderItem={({ item }) => <ResenaItem resena={item} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.crema },
  lista: { paddingHorizontal: screenPadding, paddingBottom: 24 },
  resumen: {
    flexDirection: 'row',
    gap: 16,
    padding: 16,
    marginBottom: 8,
    borderRadius: radius.card,
    backgroundColor: colors.blanco,
    borderWidth: 1,
    borderColor: colors.borde,
  },
  promedio: { alignItems: 'center', gap: 4 },
  numero: { fontFamily: fonts.black, fontSize: 40, lineHeight: 46, color: colors.marron },
  barras: { flex: 1, gap: 4, justifyContent: 'center' },
  barraFila: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  barraN: { width: 10 },
  barraFondo: { flex: 1, height: 8, borderRadius: 4, backgroundColor: colors.arena, overflow: 'hidden' },
  barra: { height: 8, backgroundColor: colors.mango },
});
