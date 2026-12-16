import { router } from "expo-router";
import { Bell, Star } from "lucide-react-native";
import { useState } from "react";
import {
  Pressable,
  ScrollView,
  SectionList,
  StyleSheet,
  View,
} from "react-native";

import { Cargando, ErrorCarga } from "@/components/estado";
import { Header } from "@/components/header";
import { LocalAvatar, Pill, Txt } from "@/components/ui";
import { CATEGORIAS, Categoria } from "@/data";
import { useCatalogo } from "@/lib/catalogo";
import { useFavoritos } from "@/lib/ordenes";
import { colors, fonts, radius, screenPadding } from "@/theme";

// C30 · Directorio de todos los locales aliados.
export default function Aliados() {
  const { locales, cajasDeLocal, cargando, error, recargar } = useCatalogo();
  const { esFavorito, alternarFavorito } = useFavoritos();
  const [categoria, setCategoria] = useState<Categoria | null>(null);

  if (cargando) return <Cargando />;
  if (error) return <ErrorCarga error={error} reintentar={recargar} />;

  // Directorio en orden alfabético, agrupado por letra (como en las plantillas).
  const lista = locales
    .filter((l) => !categoria || l.categoria === categoria)
    .sort((a, b) =>
      a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" }),
    );
  const letraDe = (nombre: string) =>
    (nombre.trim()[0] ?? "#")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toUpperCase();
  const secciones: { title: string; data: typeof lista }[] = [];
  for (const local of lista) {
    const letra = letraDe(local.nombre);
    const ultima = secciones[secciones.length - 1];
    if (ultima?.title === letra) ultima.data.push(local);
    else secciones.push({ title: letra, data: [local] });
  }

  return (
    <View style={styles.screen}>
      <Header
        titulo="Locales aliados"
        subtitulo={`${locales.length} ${locales.length === 1 ? "local" : "locales"} en Salvao, de la A a la Z`}
      />
      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          {[null, ...CATEGORIAS].map((c) => (
            <Pressable
              key={c ?? "todos"}
              onPress={() => setCategoria(c)}
              style={[styles.chip, categoria === c && styles.chipActivo]}
            >
              <Txt
                variant="h3"
                color={categoria === c ? colors.blanco : colors.marron}
                style={styles.chipTexto}
              >
                {c ?? "Todos"}
              </Txt>
            </Pressable>
          ))}
        </ScrollView>
      </View>
      <SectionList
        sections={secciones}
        keyExtractor={(l) => l.id}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.lista}
        ListEmptyComponent={
          <Txt variant="muted">No hay locales de esta categoría todavía.</Txt>
        }
        renderSectionHeader={({ section }) => (
          <Txt variant="label" style={styles.letra}>
            {section.title}
          </Txt>
        )}
        renderItem={({ item: local }) => {
          const cajas = cajasDeLocal(local.id).filter((c) => c.quedan > 0);
          const hoy = cajas.filter((c) => c.dia === "hoy").length;
          const manana = cajas.length - hoy;
          const favorito = esFavorito(local.id);
          return (
            <Pressable
              style={styles.fila}
              onPress={() =>
                router.push({
                  pathname: "/local/[id]",
                  params: { id: local.id },
                })
              }
            >
              <LocalAvatar local={local} size={48} />
              <View style={styles.flex}>
                <Txt variant="h3" numberOfLines={1}>
                  {local.nombre}
                </Txt>
                <View style={styles.row}>
                  <Txt
                    variant="muted"
                    numberOfLines={1}
                    style={styles.flexTexto}
                  >
                    {[local.zona, local.distancia].filter(Boolean).join(" · ")}
                    {local.resenas > 0 ? ` · ${local.rating.toFixed(1)}` : ""}
                  </Txt>
                  {local.resenas > 0 ? (
                    <Star size={12} color={colors.mango} fill={colors.mango} />
                  ) : null}
                </View>
              </View>
              {hoy > 0 ? (
                <Pill color={colors.verde} background={colors.verdeClaro}>
                  {hoy} {hoy === 1 ? "caja hoy" : "cajas hoy"}
                </Pill>
              ) : manana > 0 ? (
                <Pill color={colors.marron} background={colors.mangoClaro}>
                  Cajas mañana
                </Pill>
              ) : (
                <Pressable
                  accessibilityLabel={
                    favorito
                      ? "Dejar de recibir avisos de este local"
                      : "Avisarme cuando publique"
                  }
                  hitSlop={8}
                  onPress={() => alternarFavorito(local.id)}
                  style={[styles.avisame, favorito && styles.avisameActivo]}
                >
                  <Bell
                    size={14}
                    color={favorito ? colors.blanco : colors.marron}
                    fill={favorito ? colors.blanco : "transparent"}
                  />
                  <Txt
                    variant="small"
                    color={favorito ? colors.blanco : colors.marron}
                    style={styles.avisameTexto}
                  >
                    {favorito ? "Te aviso" : "Avísame"}
                  </Txt>
                </Pressable>
              )}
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
  row: { flexDirection: "row", alignItems: "center", gap: 4 },
  flexTexto: { flexShrink: 1 },
  letra: { marginTop: 10, marginBottom: 2, marginLeft: 4 },
  avisame: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.crema,
  },
  avisameActivo: { backgroundColor: colors.marron, borderColor: colors.marron },
  avisameTexto: { fontFamily: fonts.bodyBold },
  chips: { gap: 8, paddingHorizontal: screenPadding, paddingBottom: 12 },
  chip: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    justifyContent: "center",
    backgroundColor: colors.blanco,
    borderWidth: 1,
    borderColor: colors.borde,
  },
  chipActivo: { backgroundColor: colors.marron, borderColor: colors.marron },
  chipTexto: { fontSize: 13 },
  lista: { paddingHorizontal: screenPadding, paddingBottom: 24 },
  fila: {
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: radius.card,
    backgroundColor: colors.blanco,
    borderWidth: 1,
    borderColor: colors.borde,
  },
});
