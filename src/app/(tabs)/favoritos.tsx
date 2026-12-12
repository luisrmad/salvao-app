import { router } from 'expo-router';
import { Heart } from 'lucide-react-native';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Cargando } from '@/components/estado';
import { CircleBtn, Foto, Pill, PrecioBs, scrollDefaults, Txt } from '@/components/ui';
import { Caja, Local, usd, ventana } from '@/data';
import { useCatalogo } from '@/lib/catalogo';
import { useFavoritos } from '@/lib/ordenes';
import { colors, radius, screenPadding } from '@/theme';

function FavoritoCard({ local, cajas, onQuitar }: { local: Local; cajas: Caja[]; onQuitar: () => void }) {
  const caja = cajas[0];
  const ultima = cajas.length === 1 && caja.quedan === 1;

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/local/[id]', params: { id: local.id } })}
      style={styles.card}>
      <Foto color={caja ? local.color : '#DDCFBF'} local={local} height={caja && !ultima ? 120 : 100}>
        <View style={styles.cardTop}>
          {!caja ? (
            <Pill background={colors.marron} color={colors.blanco}>
              Sin cajas hoy
            </Pill>
          ) : ultima ? (
            <Pill background={colors.rosa} color={colors.rojoPrecio}>
              Última caja
            </Pill>
          ) : (
            <Pill background={colors.verde} color={colors.blanco}>
              {cajas.length} {cajas.length === 1 ? 'caja' : 'cajas'} {caja.dia === 'hoy' ? 'hoy' : 'mañana'}
            </Pill>
          )}
          <CircleBtn icon={Heart} label="Quitar de favoritos" fill={colors.coral} onPress={onQuitar} />
        </View>
      </Foto>
      <View style={styles.cardBody}>
        <View style={styles.flex}>
          <Txt variant="h3">{local.nombre}</Txt>
          <Txt variant="muted">
            {[local.zona, local.distancia].filter(Boolean).join(' · ')}
            {caja ? ` · ${ventana(caja)}` : ''}
          </Txt>
          {caja || !local.horario ? null : <Txt variant="muted">Horario: {local.horario}</Txt>}
        </View>
        {caja ? (
          <View style={styles.precios}>
            <Txt variant="small" style={styles.tachado}>
              {usd(caja.precioVitrina)}
            </Txt>
            <Txt variant="h2" color={colors.rojoPrecio}>
              {usd(caja.precio)}
            </Txt>
            <PrecioBs monto={caja.precio} />
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

export default function Favoritos() {
  const insets = useSafeAreaInsets();
  const { favoritos, alternarFavorito } = useFavoritos();
  const { getLocal, cajasDeLocal, cargando, recargar } = useCatalogo();

  if (cargando) return <Cargando />;

  // Un favorito que ya no está activo en Salvao no se muestra.
  const locales = favoritos.flatMap((id) => {
    const local = getLocal(id);
    return local ? [local] : [];
  });

  return (
    <ScrollView
      {...scrollDefaults}
      refreshControl={<RefreshControl refreshing={false} onRefresh={recargar} />}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 12 }]}>
      <Txt variant="display">Favoritos</Txt>

      {locales.length === 0 ? (
        <Txt variant="muted">Todavía no tienes favoritos. Toca el corazón en un local para guardarlo aquí.</Txt>
      ) : null}
      {locales.map((local) => (
        <FavoritoCard
          key={local.id}
          local={local}
          cajas={cajasDeLocal(local.id).filter((c) => c.quedan > 0)}
          onQuitar={() => alternarFavorito(local.id)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: screenPadding, paddingBottom: 24, gap: 14 },
  card: {
    borderRadius: radius.card,
    backgroundColor: colors.blanco,
    borderWidth: 1,
    borderColor: colors.borde,
    overflow: 'hidden',
  },
  cardTop: {
    position: 'absolute',
    top: 10,
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  cardBody: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 },
  precios: { alignItems: 'flex-end' },
  tachado: { textDecorationLine: 'line-through' },
});
