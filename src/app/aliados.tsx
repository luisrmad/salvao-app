import { router } from 'expo-router';
import { Heart, Star } from 'lucide-react-native';
import { useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Cargando, ErrorCarga } from '@/components/estado';
import { Header } from '@/components/header';
import { LocalAvatar, Txt } from '@/components/ui';
import { CATEGORIAS, Categoria } from '@/data';
import { useCatalogo } from '@/lib/catalogo';
import { useFavoritos } from '@/lib/ordenes';
import { colors, radius, screenPadding } from '@/theme';

// C30 · Directorio de todos los locales aliados.
export default function Aliados() {
  const { locales, cajasDeLocal, cargando, error, recargar } = useCatalogo();
  const { esFavorito, alternarFavorito } = useFavoritos();
  const [categoria, setCategoria] = useState<Categoria | null>(null);

  if (cargando) return <Cargando />;
  if (error) return <ErrorCarga error={error} reintentar={recargar} />;

  const lista = locales
    .filter((l) => !categoria || l.categoria === categoria)
    .sort((a, b) =>
      a.distanciaM != null && b.distanciaM != null ? a.distanciaM - b.distanciaM : a.nombre.localeCompare(b.nombre)
    );

  return (
    <View style={styles.screen}>
      <Header titulo="Locales aliados" subtitulo={`${locales.length} locales en Salvao`} />
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {[null, ...CATEGORIAS].map((c) => (
            <Pressable
              key={c ?? 'todos'}
              onPress={() => setCategoria(c)}
              style={[styles.chip, categoria === c && styles.chipActivo]}>
              <Txt variant="h3" color={categoria === c ? colors.blanco : colors.marron} style={styles.chipTexto}>
                {c ?? 'Todos'}
              </Txt>
            </Pressable>
          ))}
        </ScrollView>
      </View>
      <FlatList
        data={lista}
        keyExtractor={(l) => l.id}
        contentContainerStyle={styles.lista}
        ListEmptyComponent={<Txt variant="muted">No hay locales de esta categoría todavía.</Txt>}
        renderItem={({ item: local }) => {
          const disponibles = cajasDeLocal(local.id).filter((c) => c.quedan > 0).length;
          const favorito = esFavorito(local.id);
          return (
            <Pressable
              style={styles.fila}
              onPress={() => router.push({ pathname: '/local/[id]', params: { id: local.id } })}>
              <LocalAvatar local={local} size={48} />
              <View style={styles.flex}>
                <Txt variant="h3" numberOfLines={1}>
                  {local.nombre}
                </Txt>
                <Txt variant="muted" numberOfLines={1}>
                  {[local.tipo, local.zona, local.distancia].filter(Boolean).join(' · ')}
                </Txt>
                <View style={styles.row}>
                  {local.resenas > 0 ? (
                    <>
                      <Star size={12} color={colors.mango} fill={colors.mango} />
                      <Txt variant="small">{local.rating.toFixed(1)} · </Txt>
                    </>
                  ) : null}
                  <Txt variant="small" color={disponibles ? colors.verde : undefined}>
                    {disponibles ? `${disponibles} ${disponibles === 1 ? 'caja' : 'cajas'} ahora` : 'Sin cajas ahora'}
                  </Txt>
                </View>
              </View>
              <Pressable
                accessibilityLabel={favorito ? 'Quitar de favoritos' : 'Agregar a favoritos'}
                hitSlop={10}
                onPress={() => alternarFavorito(local.id)}>
                <Heart size={22} color={colors.coral} fill={favorito ? colors.coral : 'transparent'} />
              </Pressable>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.crema },
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  chips: { gap: 8, paddingHorizontal: screenPadding, paddingBottom: 12 },
  chip: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    justifyContent: 'center',
    backgroundColor: colors.blanco,
    borderWidth: 1,
    borderColor: colors.borde,
  },
  chipActivo: { backgroundColor: colors.marron, borderColor: colors.marron },
  chipTexto: { fontSize: 13 },
  lista: { gap: 10, paddingHorizontal: screenPadding, paddingBottom: 24 },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: radius.card,
    backgroundColor: colors.blanco,
    borderWidth: 1,
    borderColor: colors.borde,
  },
});
