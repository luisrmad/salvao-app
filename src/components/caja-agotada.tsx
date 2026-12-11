import { router } from 'expo-router';
import { PackageX } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Header } from '@/components/header';
import { Prices, scrollDefaults, Txt } from '@/components/ui';
import { ventana } from '@/data';
import { useCatalogo } from '@/lib/catalogo';
import { colors, radius, screenPadding } from '@/theme';

// C13 · Caja agotada: aviso y alternativas cercanas.
export function CajaAgotada({ localId }: { localId?: string }) {
  const { cajas, getLocal } = useCatalogo();
  const alternativas = cajas
    .filter((c) => c.quedan > 0 && c.localId !== localId)
    .sort((a, b) => (getLocal(a.localId)?.distanciaM ?? 1e9) - (getLocal(b.localId)?.distanciaM ?? 1e9))
    .slice(0, 4);

  return (
    <View style={styles.screen}>
      <Header titulo="Caja agotada" />
      <ScrollView {...scrollDefaults} contentContainerStyle={styles.content}>
        <View style={styles.aviso}>
          <PackageX size={40} color={colors.coral} />
          <Txt variant="h1">¡Se agotó! Alguien la rescató primero</Txt>
          <Txt variant="muted">Activa a este local en Favoritos para enterarte cuando publique otra.</Txt>
        </View>
        {alternativas.length > 0 ? <Txt variant="h2">Otras cajas cerca</Txt> : null}
        {alternativas.map((caja) => {
          const local = getLocal(caja.localId);
          return (
            <Pressable
              key={caja.id}
              style={styles.fila}
              onPress={() => router.replace({ pathname: '/caja/[id]', params: { id: caja.id } })}>
              <View style={styles.flex}>
                <Txt variant="h3">{local?.nombre}</Txt>
                <Txt variant="muted">
                  {caja.nombre} · {ventana(caja)}
                </Txt>
              </View>
              <Prices caja={caja} />
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.crema },
  content: { paddingHorizontal: screenPadding, gap: 12, paddingBottom: 24 },
  aviso: { alignItems: 'flex-start', gap: 8, padding: 18, borderRadius: radius.card, backgroundColor: colors.rosa },
  flex: { flex: 1 },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
  },
});
