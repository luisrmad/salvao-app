import { useLocalSearchParams } from 'expo-router';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { CajaFila } from '@/components/caja-fila';
import { Cargando, ErrorCarga } from '@/components/estado';
import { Header } from '@/components/header';
import { Txt } from '@/components/ui';
import { useCatalogo } from '@/lib/catalogo';
import { colors, screenPadding } from '@/theme';

// C32 · Ver todas las cajas de hoy o de mañana.
export default function VerTodas() {
  const { dia } = useLocalSearchParams<{ dia?: 'hoy' | 'manana' }>();
  const { cajas, getLocal, cargando, error, recargar } = useCatalogo();
  const deHoy = dia !== 'manana';

  if (cargando) return <Cargando />;
  if (error) return <ErrorCarga error={error} reintentar={recargar} />;

  const lista = cajas.flatMap((caja) => {
    const local = getLocal(caja.localId);
    return local && caja.quedan > 0 && caja.dia === (deHoy ? 'hoy' : 'manana') ? [{ caja, local }] : [];
  });

  return (
    <View style={styles.screen}>
      <Header
        titulo={deHoy ? 'Para retirar hoy' : 'Para mañana'}
        subtitulo={`${lista.length} ${lista.length === 1 ? 'caja disponible' : 'cajas disponibles'}`}
      />
      <FlatList
        data={lista}
        keyExtractor={(r) => r.caja.id}
        contentContainerStyle={styles.lista}
        refreshControl={<RefreshControl refreshing={false} onRefresh={recargar} />}
        ListEmptyComponent={
          <Txt variant="muted" style={styles.vacio}>
            {deHoy ? 'Ya no quedan cajas para hoy. Mira las de mañana.' : 'Todavía no hay cajas para mañana.'}
          </Txt>
        }
        renderItem={({ item }) => <CajaFila caja={item.caja} local={item.local} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.crema },
  lista: { gap: 10, paddingHorizontal: screenPadding, paddingBottom: 24 },
  vacio: { paddingVertical: 24, textAlign: 'center' },
});
