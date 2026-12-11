import { router } from 'expo-router';
import { Star, Trophy } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Cargando, ErrorCarga } from '@/components/estado';
import { Header } from '@/components/header';
import { LocalAvatar, scrollDefaults, Txt } from '@/components/ui';
import { useCatalogo } from '@/lib/catalogo';
import { colors, fonts, radius, screenPadding } from '@/theme';

// C10 · Top 10 del mes: los locales mejor calificados con al menos 3 reseñas este mes.
export default function Top() {
  const { locales, cajasDeLocal, cargando, error, recargar } = useCatalogo();

  if (cargando) return <Cargando />;
  if (error) return <ErrorCarga error={error} reintentar={recargar} />;

  const mes = new Date().toLocaleDateString('es-VE', { month: 'long', timeZone: 'America/Caracas' });
  const top = locales
    .filter((l) => l.puestoTop != null)
    .sort((a, b) => (a.puestoTop ?? 0) - (b.puestoTop ?? 0));

  return (
    <View style={styles.screen}>
      <Header titulo="Top 10 del mes" subtitulo={`Los mejor calificados de ${mes}`} />
      <ScrollView {...scrollDefaults} contentContainerStyle={styles.content}>
        {top.length === 0 ? (
          <View style={styles.vacio}>
            <Trophy size={40} color={colors.marronSuave} />
            <Txt variant="muted" style={styles.centro}>
              El ranking aparece cuando los locales tengan al menos 3 reseñas este mes. ¡Califica tus cajas para armarlo!
            </Txt>
          </View>
        ) : null}
        {top.map((local) => {
          const disponibles = cajasDeLocal(local.id).filter((c) => c.quedan > 0).length;
          return (
            <Pressable
              key={local.id}
              style={styles.fila}
              onPress={() => router.push({ pathname: '/local/[id]', params: { id: local.id } })}>
              <View style={[styles.puesto, local.puestoTop === 1 && styles.oro]}>
                <Txt style={styles.puestoTexto}>{local.puestoTop}</Txt>
              </View>
              <LocalAvatar local={local} size={44} />
              <View style={styles.flex}>
                <Txt variant="h3" numberOfLines={1}>
                  {local.nombre}
                </Txt>
                <View style={styles.row}>
                  <Star size={13} color={colors.mango} fill={colors.mango} />
                  <Txt variant="muted" numberOfLines={1} style={styles.flex}>
                    {local.rating.toFixed(1)} · {local.zona}
                  </Txt>
                </View>
                <Txt variant="small" color={disponibles ? colors.verde : undefined}>
                  {disponibles ? `${disponibles} ${disponibles === 1 ? 'caja disponible' : 'cajas disponibles'}` : 'Sin cajas ahora'}
                </Txt>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.crema },
  content: { gap: 10, paddingHorizontal: screenPadding, paddingBottom: 24 },
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  centro: { textAlign: 'center' },
  vacio: { alignItems: 'center', gap: 12, paddingVertical: 32 },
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
  puesto: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.arena,
    alignItems: 'center',
    justifyContent: 'center',
  },
  oro: { backgroundColor: colors.mango },
  puestoTexto: { fontFamily: fonts.black, fontSize: 16, color: colors.marron },
});
