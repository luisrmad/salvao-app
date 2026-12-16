import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { Cargando, ErrorCarga } from "@/components/estado";
import { Header } from "@/components/header";
import { Estrellas, ResenaItem } from "@/components/resena-item";
import { Txt } from "@/components/ui";
import { useCatalogo, useResenasLocal } from "@/lib/catalogo";
import { colors, fonts, radius, screenPadding, sombra } from "@/theme";

type Filtro = "recientes" | "comentario" | "cinco" | "bajas";
const FILTROS: { id: Filtro; texto: string }[] = [
  { id: "recientes", texto: "Más recientes" },
  { id: "comentario", texto: "Con comentario" },
  { id: "cinco", texto: "5 ★" },
  { id: "bajas", texto: "1 a 3 ★" },
];

// C33 · Todas las reseñas de un local.
export default function ResenasLocal() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getLocal } = useCatalogo();
  const { data, isLoading, error, refetch } = useResenasLocal(id);
  const local = getLocal(id);
  const [filtro, setFiltro] = useState<Filtro>("recientes");

  if (isLoading) return <Cargando />;
  if (error)
    return <ErrorCarga error={error} reintentar={() => void refetch()} />;

  const resenas = data ?? [];
  const promedio = resenas.length
    ? resenas.reduce((s, r) => s + r.estrellas, 0) / resenas.length
    : 0;
  const conteo = [5, 4, 3, 2, 1].map((n) => ({
    n,
    total: resenas.filter((r) => r.estrellas === n).length,
  }));
  const visibles = resenas.filter((r) =>
    filtro === "comentario"
      ? !!r.texto?.trim()
      : filtro === "cinco"
        ? r.estrellas === 5
        : filtro === "bajas"
          ? r.estrellas <= 3
          : true,
  );

  return (
    <View style={styles.screen}>
      <Header titulo="Reseñas" subtitulo={local?.nombre} />
      <FlatList
        data={visibles}
        keyExtractor={(r) => r.id}
        contentContainerStyle={styles.lista}
        ListHeaderComponent={
          resenas.length ? (
            <View>
              <View style={styles.resumen}>
                <View style={styles.promedio}>
                  <Txt style={styles.numero}>{promedio.toFixed(1)}</Txt>
                  <Estrellas n={Math.round(promedio)} size={14} />
                  <Txt variant="small">
                    {resenas.length}{" "}
                    {resenas.length === 1 ? "reseña" : "reseñas"}
                  </Txt>
                </View>
                <View style={styles.barras}>
                  {conteo.map(({ n, total }) => (
                    <View key={n} style={styles.barraFila}>
                      <Txt variant="small" style={styles.barraN}>
                        {n}
                      </Txt>
                      <View style={styles.barraFondo}>
                        <View
                          style={[
                            styles.barra,
                            { width: `${(total / resenas.length) * 100}%` },
                          ]}
                        />
                      </View>
                      <Txt variant="small" style={styles.barraTotal}>
                        {total}
                      </Txt>
                    </View>
                  ))}
                </View>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filtros}
              >
                {FILTROS.map((f) => (
                  <Pressable
                    key={f.id}
                    onPress={() => setFiltro(f.id)}
                    style={[
                      styles.filtro,
                      filtro === f.id && styles.filtroActivo,
                    ]}
                  >
                    <Txt
                      variant="h3"
                      style={styles.filtroTexto}
                      color={filtro === f.id ? colors.blanco : colors.marron}
                    >
                      {f.texto}
                    </Txt>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          ) : undefined
        }
        ListHeaderComponentStyle={styles.cabecera}
        ListEmptyComponent={
          <Txt variant="muted">
            {resenas.length
              ? "No hay reseñas con este filtro."
              : "Este local todavía no tiene reseñas."}
          </Txt>
        }
        renderItem={({ item }) => <ResenaItem resena={item} nombreLocal={local?.nombre} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.crema },
  lista: { paddingHorizontal: screenPadding, paddingBottom: 24 },
  resumen: {
    flexDirection: "row",
    gap: 16,
    padding: 16,
    marginBottom: 8,
    borderRadius: radius.card,
    backgroundColor: colors.blanco,
    ...sombra,
  },
  promedio: { alignItems: "center", gap: 4 },
  numero: {
    fontFamily: fonts.bold,
    fontSize: 40,
    lineHeight: 46,
    color: colors.marron,
  },
  barras: { flex: 1, gap: 4, justifyContent: "center" },
  barraFila: { flexDirection: "row", alignItems: "center", gap: 6 },
  barraN: { width: 10 },
  barraTotal: { width: 22, textAlign: "right" },
  cabecera: { marginBottom: 4 },
  filtros: { gap: 8, paddingVertical: 8 },
  filtro: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    justifyContent: "center",
    backgroundColor: colors.blanco,
    borderWidth: 1,
    borderColor: colors.borde,
  },
  filtroActivo: { backgroundColor: colors.marron, borderColor: colors.marron },
  filtroTexto: { fontSize: 13 },
  barraFondo: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.arena,
    overflow: "hidden",
  },
  barra: { height: 8, backgroundColor: colors.mango },
});
