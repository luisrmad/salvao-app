import { router } from 'expo-router';
import { List, Search } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Cargando } from '@/components/estado';
import { Foto, PrecioBs, Txt } from '@/components/ui';
import { Caja, usd, ventana } from '@/data';
import { useCatalogo } from '@/lib/catalogo';
import { useUbicacion } from '@/lib/ubicacion';
import { colors, fonts, radius, screenPadding } from '@/theme';

const DELTA = { latitudeDelta: 0.035, longitudeDelta: 0.035 };

export default function Mapa() {
  const insets = useSafeAreaInsets();
  const [dia, setDia] = useState<Caja['dia']>('hoy');
  const [seleccion, setSeleccion] = useState<string | null>(null);
  const { locales, cajasDeLocal, cargando } = useCatalogo();
  const { ubicacion, fuente } = useUbicacion();

  if (cargando) return <Cargando />;

  const pines = locales.flatMap((local) =>
    local.lat != null && local.lng != null
      ? [{ local, lat: local.lat, lng: local.lng, cajas: cajasDeLocal(local.id, dia).filter((c) => c.quedan > 0) }]
      : []
  );
  const conCajas = pines
    .filter((pin) => pin.cajas.length > 0)
    .sort((a, b) => (a.local.distanciaM ?? 0) - (b.local.distanciaM ?? 0));
  const centro = ubicacion ?? { lat: 10.4935, lng: -66.854 };

  return (
    <View style={styles.screen}>
      <MapView
        style={StyleSheet.absoluteFill}
        initialRegion={{ latitude: centro.lat, longitude: centro.lng, ...DELTA }}
        showsUserLocation={fuente === 'gps'}
        showsPointsOfInterests={false}>
        {pines.map(({ local, lat, lng, cajas }) => {
          const activo = local.id === seleccion && cajas.length > 0;
          return (
            <Marker
              key={`${local.id}-${dia}-${activo}`}
              coordinate={{ latitude: lat, longitude: lng }}
              tracksViewChanges={false}
              zIndex={activo ? 2 : 1}
              onPress={() => setSeleccion(local.id)}>
              <View
                style={[
                  styles.pin,
                  activo && styles.pinActivo,
                  cajas.length === 0 && styles.pinAgotado,
                ]}>
                <Txt
                  variant="h3"
                  color={activo ? colors.blanco : cajas.length === 0 ? colors.marronSuave : colors.marron}>
                  {cajas.length === 0 ? 'Agotado' : usd(cajas[0].precio)}
                </Txt>
                {cajas.length > 1 ? (
                  <View style={styles.contador}>
                    <Txt variant="small" color={colors.coral} style={styles.contadorText}>
                      {cajas.length}
                    </Txt>
                  </View>
                ) : null}
              </View>
            </Marker>
          );
        })}
      </MapView>

      <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
        <View style={styles.topRow}>
          <Pressable style={styles.search} onPress={() => router.push('/buscar')}>
            <Search size={18} color={colors.marronSuave} />
            <Txt color={colors.marronSuave} style={styles.searchText}>
              Buscar locales o comida
            </Txt>
          </Pressable>
          <Pressable style={styles.lista} onPress={() => router.navigate('/explorar')}>
            <List size={18} color={colors.blanco} />
            <Txt variant="h3" color={colors.blanco}>
              Lista
            </Txt>
          </Pressable>
        </View>
        <View style={styles.segmento}>
          {(['hoy', 'manana'] as const).map((opcion) => (
            <Pressable
              key={opcion}
              onPress={() => setDia(opcion)}
              style={[styles.segmentoItem, dia === opcion && styles.segmentoActivo]}>
              <Txt variant="h3" color={dia === opcion ? colors.blanco : colors.marron} style={styles.segmentoText}>
                {opcion === 'hoy' ? 'Hoy' : 'Mañana'}
              </Txt>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.sheet}>
        <View style={styles.handle} />
        <View style={styles.sheetHeader}>
          <Txt variant="h3">
            {conCajas.length === 0
              ? `Sin cajas para ${dia === 'hoy' ? 'hoy' : 'mañana'} por ahora`
              : `${conCajas.length} ${conCajas.length === 1 ? 'local' : 'locales'} con cajas`}
          </Txt>
          <Txt variant="small">Desliza o toca un precio</Txt>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
          {conCajas.map(({ local, cajas }) => {
            const caja = cajas[0];
            return (
              <Pressable
                key={local.id}
                onPress={() => router.push({ pathname: '/local/[id]', params: { id: local.id } })}
                style={[styles.tarjeta, local.id === seleccion && styles.tarjetaActiva]}>
                <Foto color={local.color} local={local} emojiSize={24} style={styles.tarjetaFoto} />
                <View style={styles.tarjetaBody}>
                  <Txt variant="h3" numberOfLines={1}>
                    {local.nombre}
                  </Txt>
                  <Txt variant="small" numberOfLines={1}>
                    {[local.resenas > 0 ? `★ ${local.rating.toFixed(1)}` : null, local.distancia, ventana(caja)]
                      .filter(Boolean)
                      .join(' · ')}
                  </Txt>
                  <View style={styles.tarjetaPrecio}>
                    <View>
                      <Txt variant="h3" color={colors.rojoPrecio}>
                        {usd(caja.precio)}
                      </Txt>
                      <PrecioBs monto={caja.precio} />
                    </View>
                    <Txt variant="small">
                      {caja.quedan === 1 ? 'Última' : `Quedan ${caja.quedan}`}
                    </Txt>
                  </View>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  pin: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.blanco,
    borderWidth: 1,
    borderColor: colors.borde,
  },
  pinActivo: { backgroundColor: colors.coral, borderColor: colors.coral },
  pinAgotado: { backgroundColor: colors.arena },
  contador: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.blanco,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contadorText: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 14 },
  top: { position: 'absolute', left: 0, right: 0, paddingHorizontal: screenPadding, gap: 8 },
  topRow: { flexDirection: 'row', gap: 8 },
  search: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 48,
    paddingHorizontal: 14,
    borderRadius: radius.button,
    backgroundColor: colors.blanco,
  },
  searchText: { flex: 1, fontFamily: fonts.body, fontSize: 15, color: colors.marron },
  lista: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 48,
    paddingHorizontal: 14,
    borderRadius: radius.button,
    backgroundColor: colors.marron,
  },
  segmento: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    padding: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.blanco,
  },
  segmentoItem: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: radius.pill },
  segmentoActivo: { backgroundColor: colors.marron },
  segmentoText: { fontSize: 13 },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 8,
    paddingBottom: 12,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    backgroundColor: colors.crema,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borde,
    marginBottom: 8,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: screenPadding,
    marginBottom: 8,
  },
  carousel: { gap: 10, paddingHorizontal: screenPadding },
  tarjeta: {
    flexDirection: 'row',
    gap: 10,
    width: 290,
    padding: 8,
    borderRadius: radius.card,
    backgroundColor: colors.blanco,
    borderWidth: 1,
    borderColor: colors.borde,
  },
  tarjetaActiva: { borderColor: colors.coral, borderWidth: 2 },
  tarjetaFoto: { width: 70, height: 70, borderRadius: 12 },
  tarjetaBody: { flex: 1, justifyContent: 'center', gap: 2 },
  tarjetaPrecio: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
