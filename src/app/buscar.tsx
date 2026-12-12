import { Search, SlidersHorizontal, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { CajaFila } from '@/components/caja-fila';
import { Cargando, ErrorCarga } from '@/components/estado';
import { Header } from '@/components/header';
import { Btn, Txt } from '@/components/ui';
import { Caja, CATEGORIAS, Categoria } from '@/data';
import { useCatalogo } from '@/lib/catalogo';
import { colors, fonts, radius, screenPadding } from '@/theme';

type Orden = 'cerca' | 'precio' | 'descuento' | 'hora';
type Filtros = {
  categorias: Categoria[];
  dia: 'todos' | Caja['dia'];
  precioMax: number | null;
  orden: Orden;
};

const FILTROS_INICIALES: Filtros = { categorias: [], dia: 'todos', precioMax: null, orden: 'cerca' };
const PRECIOS = [3, 5, 8];
const ORDENES: { id: Orden; nombre: string }[] = [
  { id: 'cerca', nombre: 'Más cerca' },
  { id: 'hora', nombre: 'Retiro más pronto' },
  { id: 'precio', nombre: 'Menor precio' },
  { id: 'descuento', nombre: 'Mayor descuento' },
];

// Quita acentos para que "cafe" encuentre "Café".
function normalizar(texto: string) {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

function Chip({ activo, texto, onPress }: { activo: boolean; texto: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, activo && styles.chipActivo]}>
      <Txt variant="h3" color={activo ? colors.blanco : colors.marron} style={styles.chipTexto}>
        {texto}
      </Txt>
    </Pressable>
  );
}

// C07 Búsqueda · C09 Filtros
export default function Buscar() {
  const { cajas, getLocal, cargando, error, recargar } = useCatalogo();
  const [texto, setTexto] = useState('');
  const [filtros, setFiltros] = useState<Filtros>(FILTROS_INICIALES);
  const [verFiltros, setVerFiltros] = useState(false);

  const resultados = useMemo(() => {
    const q = normalizar(texto.trim());
    const lista = cajas.flatMap((caja) => {
      const local = getLocal(caja.localId);
      if (!local || caja.quedan <= 0) return [];
      if (q && !normalizar(`${local.nombre} ${local.tipo} ${local.zona} ${caja.nombre} ${caja.descripcion}`).includes(q))
        return [];
      if (filtros.categorias.length && !filtros.categorias.includes(local.categoria)) return [];
      if (filtros.dia !== 'todos' && caja.dia !== filtros.dia) return [];
      if (filtros.precioMax != null && caja.precio > filtros.precioMax) return [];
      return [{ caja, local }];
    });
    const porOrden: Record<Orden, (a: (typeof lista)[number], b: (typeof lista)[number]) => number> = {
      cerca: (a, b) => (a.local.distanciaM ?? Infinity) - (b.local.distanciaM ?? Infinity),
      hora: (a, b) => a.caja.retiroInicio.localeCompare(b.caja.retiroInicio),
      precio: (a, b) => a.caja.precio - b.caja.precio,
      descuento: (a, b) => a.caja.precio / a.caja.precioVitrina - b.caja.precio / b.caja.precioVitrina,
    };
    return lista.sort(porOrden[filtros.orden]);
  }, [cajas, getLocal, texto, filtros]);

  if (cargando) return <Cargando />;
  if (error) return <ErrorCarga error={error} reintentar={recargar} />;

  const cuantosFiltros =
    filtros.categorias.length + (filtros.dia !== 'todos' ? 1 : 0) + (filtros.precioMax != null ? 1 : 0);
  const cambiar = (parcial: Partial<Filtros>) => setFiltros((f) => ({ ...f, ...parcial }));

  return (
    <View style={styles.screen}>
      <Header titulo="Buscar" />
      <View style={styles.barra}>
        <View style={styles.input}>
          <Search size={18} color={colors.marronSuave} />
          <TextInput
            value={texto}
            onChangeText={setTexto}
            autoFocus
            placeholder="Locales, zonas o comida"
            placeholderTextColor={colors.marronSuave}
            returnKeyType="search"
            style={styles.inputTexto}
          />
          {texto ? (
            <Pressable accessibilityLabel="Borrar búsqueda" hitSlop={8} onPress={() => setTexto('')}>
              <X size={18} color={colors.marronSuave} />
            </Pressable>
          ) : null}
        </View>
        <Pressable
          accessibilityLabel="Filtros"
          style={[styles.filtrosBtn, cuantosFiltros > 0 && styles.filtrosBtnActivo]}
          onPress={() => setVerFiltros((v) => !v)}>
          <SlidersHorizontal size={20} color={cuantosFiltros > 0 ? colors.blanco : colors.marron} />
        </Pressable>
      </View>

      {verFiltros ? (
        <ScrollView style={styles.panel} contentContainerStyle={styles.panelContenido}>
          <Txt variant="label">CATEGORÍA</Txt>
          <View style={styles.chips}>
            {CATEGORIAS.map((c) => (
              <Chip
                key={c}
                texto={c}
                activo={filtros.categorias.includes(c)}
                onPress={() =>
                  cambiar({
                    categorias: filtros.categorias.includes(c)
                      ? filtros.categorias.filter((x) => x !== c)
                      : [...filtros.categorias, c],
                  })
                }
              />
            ))}
          </View>
          <Txt variant="label">CUÁNDO RETIRAR</Txt>
          <View style={styles.chips}>
            <Chip texto="Cuando sea" activo={filtros.dia === 'todos'} onPress={() => cambiar({ dia: 'todos' })} />
            <Chip texto="Hoy" activo={filtros.dia === 'hoy'} onPress={() => cambiar({ dia: 'hoy' })} />
            <Chip texto="Mañana" activo={filtros.dia === 'manana'} onPress={() => cambiar({ dia: 'manana' })} />
          </View>
          <Txt variant="label">PRECIO MÁXIMO</Txt>
          <View style={styles.chips}>
            <Chip texto="Cualquiera" activo={filtros.precioMax == null} onPress={() => cambiar({ precioMax: null })} />
            {PRECIOS.map((p) => (
              <Chip key={p} texto={`Hasta $${p}`} activo={filtros.precioMax === p} onPress={() => cambiar({ precioMax: p })} />
            ))}
          </View>
          <Txt variant="label">ORDENAR POR</Txt>
          <View style={styles.chips}>
            {ORDENES.map((o) => (
              <Chip key={o.id} texto={o.nombre} activo={filtros.orden === o.id} onPress={() => cambiar({ orden: o.id })} />
            ))}
          </View>
          <View style={styles.panelBotones}>
            <Btn title="Limpiar" kind="outline" style={styles.flex} onPress={() => setFiltros(FILTROS_INICIALES)} />
            <Btn title={`Ver ${resultados.length}`} style={styles.flex} onPress={() => setVerFiltros(false)} />
          </View>
        </ScrollView>
      ) : (
        <FlatList
          data={resultados}
          keyExtractor={(r) => r.caja.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.lista}
          ListEmptyComponent={
            <Txt variant="muted" style={styles.vacio}>
              {texto || cuantosFiltros
                ? 'No encontramos cajas con esa búsqueda. Prueba con otra palabra o quita algún filtro.'
                : 'No hay cajas disponibles en este momento.'}
            </Txt>
          }
          renderItem={({ item }) => <CajaFila caja={item.caja} local={item.local} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.crema },
  flex: { flex: 1 },
  barra: { flexDirection: 'row', gap: 8, paddingHorizontal: screenPadding, paddingBottom: 12 },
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
  inputTexto: { flex: 1, fontFamily: fonts.body, fontSize: 15, color: colors.marron },
  filtrosBtn: {
    width: 50,
    height: 50,
    borderRadius: radius.button,
    backgroundColor: colors.blanco,
    borderWidth: 1,
    borderColor: colors.borde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filtrosBtnActivo: { backgroundColor: colors.marron, borderColor: colors.marron },
  panel: { flex: 1 },
  panelContenido: { gap: 10, paddingHorizontal: screenPadding, paddingBottom: 24 },
  panelBotones: { flexDirection: 'row', gap: 8, marginTop: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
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
  vacio: { paddingVertical: 24, textAlign: 'center' },
});
