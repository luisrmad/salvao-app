import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ChevronLeft, Trophy } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Cargando, ErrorCarga } from '@/components/estado';
import { LocalAvatar, scrollDefaults, Txt } from '@/components/ui';
import { useCatalogo } from '@/lib/catalogo';
import { colors, fonts, radius, screenPadding, sombra } from '@/theme';

// C10 · Top del mes: los locales con más cajas compradas este mes (Andrea, 16 dic 2026).
// Podio para los 3 primeros y lista del 4 al 10.
export default function Top() {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { locales, cajasDeLocal, cargando, error, recargar } = useCatalogo();

  if (cargando) return <Cargando />;
  if (error) return <ErrorCarga error={error} reintentar={recargar} />;

  const mes = new Date().toLocaleDateString('es-VE', { month: 'long', year: 'numeric', timeZone: 'America/Caracas' });
  const top = locales
    .filter((l) => l.puestoTop != null)
    .sort((a, b) => (a.puestoTop ?? 0) - (b.puestoTop ?? 0));
  const podio = top.slice(0, 3);
  const resto = top.slice(3);
  const ir = (id: string) => router.push({ pathname: '/local/[id]', params: { id } });
  // Orden visual del podio: 2 · 1 · 3.
  const lugares = [podio[1], podio[0], podio[2]];

  return (
    <View style={styles.screen}>
      {focused ? <StatusBar style="light" /> : null}
      <ScrollView {...scrollDefaults} contentContainerStyle={styles.content}>
        <View style={[styles.hero, { paddingTop: insets.top + 8 }]}>
          <Pressable accessibilityLabel="Volver" style={styles.volver} onPress={() => router.back()} hitSlop={8}>
            <ChevronLeft size={22} color={colors.blanco} />
          </Pressable>
          <Txt variant="label" color={colors.mango}>
            {mes.toUpperCase()}
          </Txt>
          <Txt variant="display" color={colors.blanco}>
            Top 10 del mes
          </Txt>
          <Txt color={colors.cremaOscura}>Los locales donde más cajas se compraron este mes. Se renueva el 1 de cada mes.</Txt>

          {podio.length ? (
            <View style={styles.podio}>
              {lugares.map((local, i) => {
                const puesto = i === 1 ? 1 : i === 0 ? 2 : 3;
                const alto = puesto === 1 ? 110 : puesto === 2 ? 80 : 62;
                return (
                  <View key={puesto} style={styles.lugar}>
                    {local ? (
                      <Pressable onPress={() => ir(local.id)} style={styles.lugarLocal}>
                        <View style={[styles.anillo, puesto === 1 && styles.anilloOro]}>
                          <LocalAvatar local={local} size={puesto === 1 ? 58 : 48} />
                        </View>
                        <Txt variant="small" color={colors.blanco} numberOfLines={2} style={styles.lugarNombre}>
                          {local.nombre}
                        </Txt>
                        <Txt variant="small" color={colors.mango}>
                          {local.cajasMes} {local.cajasMes === 1 ? 'caja' : 'cajas'}
                        </Txt>
                      </Pressable>
                    ) : (
                      <View style={styles.lugarLocal} />
                    )}
                    <View style={[styles.escalon, { height: alto }, puesto === 1 && styles.escalonOro]}>
                      <Txt style={[styles.escalonNumero, puesto === 1 && { color: colors.marron }]}>{puesto}</Txt>
                    </View>
                  </View>
                );
              })}
            </View>
          ) : (
            <View style={styles.vacio}>
              <Trophy size={40} color={colors.mango} />
              <Txt color={colors.cremaOscura} style={styles.centro}>
                Todavía no hay compras este mes. ¡El primer local en vender se lleva el primer puesto!
              </Txt>
            </View>
          )}
        </View>

        <View style={styles.lista}>
          {resto.map((local) => {
            const disponibles = cajasDeLocal(local.id).filter((c) => c.quedan > 0).length;
            return (
              <Pressable key={local.id} style={styles.fila} onPress={() => ir(local.id)}>
                <Txt style={styles.puestoTexto}>{local.puestoTop}</Txt>
                <LocalAvatar local={local} size={44} />
                <View style={styles.flex}>
                  <Txt variant="h3" numberOfLines={1}>
                    {local.nombre}
                  </Txt>
                  <Txt variant="muted" numberOfLines={1}>
                    {[local.zona, disponibles ? `${disponibles} ${disponibles === 1 ? 'caja hoy' : 'cajas hoy'}` : null]
                      .filter(Boolean)
                      .join(' · ')}
                  </Txt>
                </View>
                <View style={styles.derecha}>
                  <Txt variant="h3">{local.cajasMes}</Txt>
                  <Txt variant="small">{local.cajasMes === 1 ? 'caja' : 'cajas'}</Txt>
                </View>
              </Pressable>
            );
          })}
          <View style={styles.nota}>
            <Txt variant="h3">¿Cómo se arma el ranking?</Txt>
            <Txt variant="muted">
              Entran los 10 locales con más cajas compradas en Salvao durante el mes. Si dos empatan, gana el mejor
              calificado. Se reinicia el 1 de cada mes.
            </Txt>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.crema },
  content: { paddingBottom: 24 },
  flex: { flex: 1 },
  centro: { textAlign: 'center' },
  hero: {
    backgroundColor: colors.marron,
    paddingHorizontal: screenPadding,
    paddingBottom: 0,
    gap: 6,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    overflow: 'hidden',
  },
  volver: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  podio: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginTop: 18 },
  lugar: { flex: 1, alignItems: 'center', gap: 8 },
  lugarLocal: { alignItems: 'center', gap: 4, minHeight: 40 },
  lugarNombre: { textAlign: 'center', fontFamily: fonts.bodyBold },
  anillo: { padding: 3, borderRadius: 999, borderWidth: 2, borderColor: 'rgba(255,255,255,0.35)' },
  anilloOro: { borderColor: colors.mango },
  escalon: {
    alignSelf: 'stretch',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  escalonOro: { backgroundColor: colors.mango },
  escalonNumero: { fontFamily: fonts.bold, fontSize: 30, color: colors.blanco },
  vacio: { alignItems: 'center', gap: 12, paddingVertical: 28 },
  lista: { gap: 10, paddingHorizontal: screenPadding, paddingTop: 18 },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: radius.card,
    backgroundColor: colors.blanco,
    ...sombra,
  },
  puestoTexto: { width: 24, textAlign: 'center', fontFamily: fonts.bold, fontSize: 17, color: colors.marron },
  derecha: { alignItems: 'flex-end' },
  nota: { gap: 4, padding: 16, borderRadius: radius.card, backgroundColor: '#FFF1D6', marginTop: 6 },
});
