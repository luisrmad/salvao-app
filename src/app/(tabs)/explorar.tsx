import { router } from "expo-router";
import {
  Bell,
  ChevronDown,
  ChevronRight,
  Map,
  MapPin,
  Search,
  Star,
  Store,
} from "lucide-react-native";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Cargando, ErrorCarga } from "@/components/estado";
import {
  Foto,
  Pill,
  Prices,
  scrollDefaults,
  SectionHeader,
  Txt,
} from "@/components/ui";
import { Caja, Categoria, descuento, Local, ventana } from "@/data";
import { useAuth } from "@/lib/auth";
import { useCatalogo } from "@/lib/catalogo";
import { useUbicacion } from "@/lib/ubicacion";
import { colors, fonts, radius, screenPadding } from "@/theme";

const categorias: ("Todo" | Categoria)[] = [
  "Todo",
  "Panaderías",
  "Pastelerías y dulces",
  "Restaurantes",
];

function abrirCaja(caja: Caja) {
  router.push({ pathname: "/caja/[id]", params: { id: caja.id } });
}

function CajaCard({
  caja,
  local,
  ancho = 290,
}: {
  caja: Caja;
  local: Local;
  ancho?: number | "100%";
}) {
  return (
    <Pressable
      onPress={() => abrirCaja(caja)}
      style={[styles.cajaCard, { width: ancho }]}
    >
      <Foto color={local.color} label="FOTO REAL DEL LOCAL" height={110}>
        <View style={styles.cajaBadges}>
          <Pill background={colors.mango}>-{descuento(caja)}%</Pill>
          <Pill background={colors.marron} color={colors.blanco}>
            {caja.quedan === 1 ? "ÚLTIMA" : `QUEDAN ${caja.quedan}`}
          </Pill>
        </View>
      </Foto>
      <View style={styles.cajaBody}>
        <Txt variant="h3" numberOfLines={1}>
          {local.nombre}
        </Txt>
        <View style={styles.row}>
          <Txt variant="muted" numberOfLines={1} style={styles.shrink}>
            {caja.nombre}
            {local.resenas > 0 ? ` · ${local.rating.toFixed(1)}` : ""}
          </Txt>
          {local.resenas > 0 ? (
            <Star size={13} color={colors.mango} fill={colors.mango} />
          ) : null}
        </View>
        <View style={styles.cajaFooter}>
          <Txt variant="small" style={styles.flex}>
            {ventana(caja)}
            {"\n"}
            {local.distancia}
          </Txt>
          <Prices caja={caja} />
        </View>
      </View>
    </Pressable>
  );
}

function CercaRow({ caja, local }: { caja: Caja; local: Local }) {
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
  const [categoria, setCategoria] =
    useState<(typeof categorias)[number]>("Todo");
  const { perfil } = useAuth();
  const { zona } = useUbicacion();
  const { cajas, locales, getLocal, cargando, error, recargar } = useCatalogo();

  if (cargando) return <Cargando />;
  if (error) return <ErrorCarga error={error} reintentar={recargar} />;

  const conLocal = cajas.flatMap((caja) => {
    const local = getLocal(caja.localId);
    return local &&
      caja.quedan > 0 &&
      (categoria === "Todo" || local.categoria === categoria)
      ? [{ caja, local }]
      : [];
  });
  const hoy = conLocal.filter(({ caja }) => caja.dia === "hoy");
  const manana = conLocal.filter(({ caja }) => caja.dia === "manana");
  const cerca = hoy
    .filter(({ local }) => local.distanciaM != null)
    .sort((a, b) => (a.local.distanciaM ?? 0) - (b.local.distanciaM ?? 0))
    .slice(0, 3);
  const top = locales
    .filter((l) => l.puestoTop != null)
    .sort((a, b) => (a.puestoTop ?? 0) - (b.puestoTop ?? 0))
    .slice(0, 4);
  const nombre = perfil?.nombre?.split(" ")[0];
  const mes = new Date().toLocaleDateString("es-VE", {
    month: "long",
    timeZone: "America/Caracas",
  });

  return (
    <ScrollView
      {...scrollDefaults}
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 24 }}
    >
      <View style={styles.header}>
        <Txt variant="logo">salvao</Txt>
        <View style={styles.row}>
          <Pressable
            style={styles.zona}
            onPress={() => router.push("/ubicacion")}
          >
            <MapPin size={16} color={colors.coral} />
            <Txt variant="bodyBold" numberOfLines={1} style={styles.zonaTexto}>
              {zona}
            </Txt>
            <ChevronDown size={16} color={colors.marron} />
          </Pressable>
          <Pressable
            accessibilityLabel="Avisos"
            style={styles.iconBtn}
            onPress={() => router.push("/notificaciones")}
          >
            <Bell size={20} color={colors.marron} />
          </Pressable>
        </View>
      </View>

      <View style={styles.saludo}>
        <Txt variant="display">{nombre ? `¡Épale, ${nombre}!` : "¡Épale!"}</Txt>
        <Txt variant="muted">¿Qué provoca rescatar hoy?</Txt>
      </View>

      <View style={styles.buscador}>
        <Pressable
          style={styles.input}
          onPress={() => router.push("/buscar")}
          accessibilityRole="search"
        >
          <Search size={18} color={colors.marronSuave} />
          <Txt color={colors.marronSuave} style={styles.inputText}>
            Buscar locales o comida
          </Txt>
        </Pressable>
        <Pressable
          accessibilityLabel="Ver mapa"
          style={styles.mapBtn}
          onPress={() => router.push("/mapa")}
        >
          <Map size={20} color={colors.marron} />
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
      >
        {categorias.map((item) => (
          <Pressable
            key={item}
            onPress={() => setCategoria(item)}
            style={[styles.chip, item === categoria && styles.chipActive]}
          >
            <Txt
              variant="h3"
              color={item === categoria ? colors.blanco : colors.marron}
              style={styles.chipText}
            >
              {item}
            </Txt>
          </Pressable>
        ))}
      </ScrollView>

      {conLocal.length === 0 ? (
        <Txt variant="muted" style={styles.vacio}>
          {categoria === "Todo"
            ? "Por ahora no hay cajas disponibles. Los locales suelen publicar en la tarde: vuelve más tarde o sigue a tus favoritos para enterarte."
            : "No hay cajas de esta categoría ahora. Prueba con otra."}
        </Txt>
      ) : null}

      {hoy.length > 0 ? (
        <View style={styles.block}>
          <SectionHeader
            title="Cayendo ahora"
            subtitle="Todas las cajas que puedes retirar en este momento"
            action="Ver todas"
            onAction={() =>
              router.push({ pathname: "/cajas", params: { dia: "hoy" } })
            }
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.carousel}
          >
            {hoy.slice(0, 8).map(({ caja, local }) => (
              <CajaCard key={caja.id} caja={caja} local={local} />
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
            onAction={() =>
              router.push({ pathname: "/cajas", params: { dia: "manana" } })
            }
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.carousel}
          >
            {manana.slice(0, 8).map(({ caja, local }) => (
              <CajaCard key={caja.id} caja={caja} local={local} />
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
            onAction={() => router.push("/mapa")}
          />
          <View style={styles.cercaList}>
            {cerca.map(({ caja, local }) => (
              <CercaRow key={caja.id} caja={caja} local={local} />
            ))}
          </View>
        </View>
      ) : null}

      {top.length > 0 ? (
        <View style={styles.block}>
          <SectionHeader
            title="Top 10 del mes"
            subtitle={`Los locales mejor calificados de ${mes}`}
            action="Ver ranking"
            onAction={() => router.push("/top")}
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.carousel}
          >
            {top.map((local, index) => (
              <Pressable
                key={local.id}
                onPress={() =>
                  router.push({
                    pathname: "/local/[id]",
                    params: { id: local.id },
                  })
                }
                style={styles.topCard}
              >
                <View style={styles.row}>
                  <View
                    style={[styles.medalla, index === 0 && styles.medallaOro]}
                  >
                    <Txt variant="h3">{index + 1}</Txt>
                  </View>
                  <Txt variant="h3" numberOfLines={2} style={styles.shrink}>
                    {local.nombre}
                  </Txt>
                </View>
                <View style={styles.row}>
                  <Txt variant="muted">{local.rating.toFixed(1)}</Txt>
                  <Star size={13} color={colors.mango} fill={colors.mango} />
                  <Txt variant="muted" numberOfLines={1} style={styles.shrink}>
                    · {local.zona}
                  </Txt>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}

      <Pressable style={styles.aliados} onPress={() => router.push("/aliados")}>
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
  row: { flexDirection: "row", alignItems: "center", gap: 6 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: screenPadding,
  },
  zonaTexto: { maxWidth: 130 },
  zona: {
    flexDirection: "row",
    alignItems: "center",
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
    alignItems: "center",
    justifyContent: "center",
  },
  dot: {
    position: "absolute",
    top: 9,
    right: 10,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.coral,
  },
  saludo: { paddingHorizontal: screenPadding, marginTop: 14 },
  buscador: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: screenPadding,
    marginTop: 14,
  },
  input: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 50,
    paddingHorizontal: 14,
    borderRadius: radius.button,
    backgroundColor: colors.blanco,
    borderWidth: 1,
    borderColor: colors.borde,
  },
  inputText: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.marron,
  },
  mapBtn: {
    width: 50,
    height: 50,
    borderRadius: radius.button,
    backgroundColor: colors.blanco,
    borderWidth: 1,
    borderColor: colors.borde,
    alignItems: "center",
    justifyContent: "center",
  },
  chips: { gap: 8, paddingHorizontal: screenPadding, paddingVertical: 14 },
  chip: {
    height: 40,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    justifyContent: "center",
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
    borderRadius: radius.card,
    backgroundColor: colors.blanco,
    borderWidth: 1,
    borderColor: colors.borde,
    overflow: "hidden",
  },
  cajaBadges: {
    position: "absolute",
    top: 10,
    left: 10,
    right: 10,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  cajaBody: { padding: 14, gap: 2 },
  cajaFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 6,
  },
  cercaList: { gap: 10, paddingHorizontal: screenPadding },
  cercaRow: {
    flexDirection: "row",
    gap: 12,
    padding: 10,
    borderRadius: radius.card,
    backgroundColor: colors.blanco,
    borderWidth: 1,
    borderColor: colors.borde,
  },
  cercaFoto: { width: 86, height: 86, borderRadius: 12 },
  cercaFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginTop: "auto",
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
    alignItems: "center",
    justifyContent: "center",
  },
  medallaOro: { backgroundColor: colors.mango },
  aliados: {
    flexDirection: "row",
    alignItems: "center",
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
    alignItems: "center",
    justifyContent: "center",
  },
});
