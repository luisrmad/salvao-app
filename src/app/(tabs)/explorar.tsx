import { router } from 'expo-router';
import { Bell, ChevronDown, ChevronRight, Map, MapPin, Search, Star, Store } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Foto, Pill, Prices, proximamente, scrollDefaults, SectionHeader, Txt } from '@/components/ui';
import { Caja, cajas, Categoria, descuento, getLocal, locales, ventana } from '@/data';
import { colors, fonts, radius, screenPadding } from '@/theme';

const categorias: ('Todo' | Categoria)[] = ['Todo', 'Panaderías', 'Pastelerías y dulces', 'Restaurantes'];

function abrirCaja(caja: Caja) {
  router.push({ pathname: '/caja/[id]', params: { id: caja.id } });
}

function CajaCard({ caja }: { caja: Caja }) {
  const local = getLocal(caja.localId);
  return (
    <Pressable onPress={() => abrirCaja(caja)} style={styles.cajaCard}>
      <Foto color={local.color} label="FOTO REAL DEL LOCAL" height={110}>
        <View style={styles.cajaBadges}>
          <Pill background={colors.mango}>-{descuento(caja)}%</Pill>
          <Pill background={colors.marron} color={colors.blanco}>
            {caja.quedan === 1 ? 'ÚLTIMA' : `QUEDAN ${caja.quedan}`}
          </Pill>
        </View>
      </Foto>
      <View style={styles.cajaBody}>
        <Txt variant="h3" numberOfLines={1}>
          {local.nombre}
        </Txt>
        <View style={styles.row}>
          <Txt variant="muted" numberOfLines={1} style={styles.shrink}>
            {caja.nombre} · {local.rating}
          </Txt>
          <Star size={13} color={colors.mango} fill={colors.mango} />
        </View>
        <View style={styles.cajaFooter}>
          <Txt variant="small" style={styles.flex}>
            {ventana(caja)}
            {'\n'}
            {local.distancia}
          </Txt>
          <Prices caja={caja} />
        </View>
      </View>
    </Pressable>
  );
}

function CercaRow({ caja }: { caja: Caja }) {
  const local = getLocal(caja.localId);
  return (
    <Pressable onPress={() => abrirCaja(caja)} style={styles.cercaRow}>
      <Foto color={local.color} style={styles.cercaFoto} />
      <View style={styles.flex}>
        <Txt variant="h3" numberOfLines={1}>
          {local.nombre}
        </Txt>
        <Txt variant="muted" numberOfLines={1}>
          {caja.nombre} · {local.distancia}
        </Txt>
        <View style={styles.cercaFooter}>
          <Txt variant="small" numberOfLines={1} style={styles.shrink}>
            {ventana(caja)}
          </Txt>
          <Prices caja={caja} />
        </View>
      </View>
    </Pressable>
  );
}

export default function Explorar() {
  const insets = useSafeAreaInsets();
  const [categoria, setCategoria] = useState<(typeof categorias)[number]>('Todo');
  const [busqueda, setBusqueda] = useState('');

  const visibles = cajas.filter((caja) => {
    const local = getLocal(caja.localId);
    const texto = `${local.nombre} ${caja.nombre} ${caja.descripcion}`.toLowerCase();
    return (
      (categoria === 'Todo' || local.categoria === categoria) &&
      texto.includes(busqueda.trim().toLowerCase())
    );
  });
  const hoy = visibles.filter((caja) => caja.dia === 'hoy');
  const manana = visibles.filter((caja) => caja.dia === 'manana');
  const metros = (caja: Caja) => {
    const distancia = getLocal(caja.localId).distancia;
    return parseFloat(distancia) * (distancia.endsWith('km') ? 1000 : 1);
  };
  const cerca = [...hoy].sort((a, b) => metros(a) - metros(b)).slice(0, 3);
  const top = [...locales].sort((a, b) => a.puestoTop - b.puestoTop).slice(0, 4);

  return (
    <ScrollView {...scrollDefaults} contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 24 }}>
      <View style={styles.header}>
        <Txt variant="logo">salvao</Txt>
        <View style={styles.row}>
          <Pressable style={styles.zona} onPress={proximamente}>
            <MapPin size={16} color={colors.coral} />
            <Txt variant="bodyBold">Chacao</Txt>
            <ChevronDown size={16} color={colors.marron} />
          </Pressable>
          <Pressable accessibilityLabel="Avisos" style={styles.iconBtn} onPress={proximamente}>
            <Bell size={20} color={colors.marron} />
            <View style={styles.dot} />
          </Pressable>
        </View>
      </View>

      <View style={styles.saludo}>
        <Txt variant="display">¡Épale, Mariana!</Txt>
        <Txt variant="muted">¿Qué provoca rescatar hoy?</Txt>
      </View>

      <View style={styles.buscador}>
        <View style={styles.input}>
          <Search size={18} color={colors.marronSuave} />
          <TextInput
            value={busqueda}
            onChangeText={setBusqueda}
            placeholder="Buscar locales o comida"
            placeholderTextColor={colors.marronSuave}
            returnKeyType="search"
            style={styles.inputText}
          />
        </View>
        <Pressable accessibilityLabel="Ver mapa" style={styles.mapBtn} onPress={() => router.push('/mapa')}>
          <Map size={20} color={colors.marron} />
        </Pressable>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {categorias.map((item) => (
          <Pressable
            key={item}
            onPress={() => setCategoria(item)}
            style={[styles.chip, item === categoria && styles.chipActive]}>
            <Txt variant="h3" color={item === categoria ? colors.blanco : colors.marron} style={styles.chipText}>
              {item}
            </Txt>
          </Pressable>
        ))}
      </ScrollView>

      {visibles.length === 0 ? (
        <Txt variant="muted" style={styles.vacio}>
          No encontramos cajas con esa búsqueda. Prueba con otra palabra o categoría.
        </Txt>
      ) : null}

      {hoy.length > 0 ? (
        <View style={styles.block}>
          <SectionHeader
            title="Cayendo ahora"
            subtitle="Todas las cajas que puedes retirar en este momento"
            action="Ver todas"
            onAction={proximamente}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
            {hoy.map((caja) => (
              <CajaCard key={caja.id} caja={caja} />
            ))}
          </ScrollView>
        </View>
      ) : null}

      {manana.length > 0 ? (
        <View style={styles.block}>
          <SectionHeader
            title="Para mañana"
            subtitle="Resérvalas desde hoy y retíralas mañana"
            action="Ver todas"
            onAction={proximamente}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
            {manana.map((caja) => (
              <CajaCard key={caja.id} caja={caja} />
            ))}
          </ScrollView>
        </View>
      ) : null}

      {cerca.length > 0 ? (
        <View style={styles.block}>
          <SectionHeader
            title="Cerca de ti"
            subtitle="De la más cercana a la más lejana"
            action="Ver en mapa"
            onAction={() => router.push('/mapa')}
          />
          <View style={styles.cercaList}>
            {cerca.map((caja) => (
              <CercaRow key={caja.id} caja={caja} />
            ))}
          </View>
        </View>
      ) : null}

      <View style={styles.block}>
        <SectionHeader
          title="Top 10 del mes"
          subtitle="Los locales mejor calificados de octubre"
          action="Ver ranking"
          onAction={proximamente}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
          {top.map((local, index) => (
            <Pressable
              key={local.id}
              onPress={() => router.push({ pathname: '/local/[id]', params: { id: local.id } })}
              style={styles.topCard}>
              <View style={styles.row}>
                <View style={[styles.medalla, index === 0 && styles.medallaOro]}>
                  <Txt variant="h3">{index + 1}</Txt>
                </View>
                <Txt variant="h3" numberOfLines={2} style={styles.shrink}>
                  {local.nombre}
                </Txt>
              </View>
              <View style={styles.row}>
                <Txt variant="muted">{local.rating}</Txt>
                <Star size={13} color={colors.mango} fill={colors.mango} />
                <Txt variant="muted" numberOfLines={1} style={styles.shrink}>
                  · {local.zona}
                </Txt>
              </View>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <Pressable style={styles.aliados} onPress={proximamente}>
        <View style={styles.aliadosIcon}>
          <Store size={20} color={colors.marron} />
        </View>
        <View style={styles.flex}>
          <Txt variant="h3">Todos los locales aliados</Txt>
          <Txt variant="muted">Conócelos y sigue a tus favoritos</Txt>
        </View>
        <ChevronRight size={20} color={colors.marron} />
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: screenPadding,
  },
  zona: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 44,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: colors.blanco,
    borderWidth: 1,
    borderColor: colors.borde,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.blanco,
    borderWidth: 1,
    borderColor: colors.borde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.coral,
  },
  saludo: { paddingHorizontal: screenPadding, marginTop: 14 },
  buscador: { flexDirection: 'row', gap: 8, paddingHorizontal: screenPadding, marginTop: 14 },
  input: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 50,
    paddingHorizontal: 14,
    borderRadius: radius.button,
    backgroundColor: colors.blanco,
    borderWidth: 1,
    borderColor: colors.borde,
  },
  inputText: { flex: 1, fontFamily: fonts.body, fontSize: 15, color: colors.marron },
  mapBtn: {
    width: 50,
    height: 50,
    borderRadius: radius.button,
    backgroundColor: colors.blanco,
    borderWidth: 1,
    borderColor: colors.borde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chips: { gap: 8, paddingHorizontal: screenPadding, paddingVertical: 14 },
  chip: {
    height: 40,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    justifyContent: 'center',
    backgroundColor: colors.blanco,
    borderWidth: 1,
    borderColor: colors.borde,
  },
  chipActive: { backgroundColor: colors.marron, borderColor: colors.marron },
  chipText: { fontSize: 13 },
  vacio: { paddingHorizontal: screenPadding, paddingVertical: 16 },
  block: { marginTop: 14 },
  carousel: { gap: 12, paddingHorizontal: screenPadding },
  cajaCard: {
    width: 290,
    borderRadius: radius.card,
    backgroundColor: colors.blanco,
    borderWidth: 1,
    borderColor: colors.borde,
    overflow: 'hidden',
  },
  cajaBadges: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cajaBody: { padding: 14, gap: 2 },
  cajaFooter: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  cercaList: { gap: 10, paddingHorizontal: screenPadding },
  cercaRow: {
    flexDirection: 'row',
    gap: 12,
    padding: 10,
    borderRadius: radius.card,
    backgroundColor: colors.blanco,
    borderWidth: 1,
    borderColor: colors.borde,
  },
  cercaFoto: { width: 86, height: 86, borderRadius: 12 },
  cercaFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 'auto',
  },
  topCard: {
    width: 200,
    gap: 8,
    padding: 14,
    borderRadius: radius.card,
    backgroundColor: colors.blanco,
    borderWidth: 1,
    borderColor: colors.borde,
  },
  medalla: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.arena,
    alignItems: 'center',
    justifyContent: 'center',
  },
  medallaOro: { backgroundColor: colors.mango },
  aliados: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: screenPadding,
    marginTop: 20,
    padding: 14,
    borderRadius: radius.card,
    backgroundColor: colors.blanco,
    borderWidth: 1,
    borderColor: colors.borde,
  },
  aliadosIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.mangoClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
