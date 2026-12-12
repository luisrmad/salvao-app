// Página principal de salvao en la web. La compra es solo por la app (App Store y Google Play);
// la web es informativa y la usan los comercios (panel) y el equipo (admin).
import { router } from 'expo-router';
import { Check, MapPin, Smartphone, Store, Wallet } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Btn, scrollDefaults, Txt } from '@/components/ui';
import { COMISION, MEMBRESIA, precioMembresia, SOPORTE } from '@/plan';
import { colors, fonts, radius } from '@/theme';

const PASOS = [
  { icon: MapPin, titulo: 'Elige una caja cerca de ti', texto: 'Panaderías y restaurantes publican lo que les sobra del día en cajas sorpresa.' },
  { icon: Wallet, titulo: 'Paga directo al local', texto: 'Por Pago Móvil o Zelle, a precio de rescate.' },
  { icon: Store, titulo: 'Retira con tu código', texto: 'Vas al local en el horario indicado y muestras tu código de 4 dígitos.' },
];

const BENEFICIOS = [
  'Vende lo que te sobra en vez de botarlo',
  'Clientes nuevos que conocen tu local',
  'Tú decides cuántas cajas, el precio y el horario',
  'Panel web para publicar, confirmar pagos y entregar',
];

export function LandingWeb() {
  const { width } = useWindowDimensions();
  const ancho = width >= 900;
  const comision = `${Math.round(COMISION * 100)}%`;

  return (
    <ScrollView {...scrollDefaults} style={styles.screen} contentContainerStyle={styles.content}>
      <View style={[styles.blob, styles.blobMango]} />
      <View style={[styles.blob, styles.blobRosa]} />

      <View style={styles.contenedor}>
        <View style={styles.header}>
          <Txt style={styles.logoChico}>salvao</Txt>
          <View style={styles.headerLinks}>
            {width >= 560 ? (
              <Pressable onPress={() => router.push('/aliado')}>
                <Txt variant="link">Para comercios</Txt>
              </Pressable>
            ) : null}
            <Pressable onPress={() => router.push('/comercio')} style={styles.headerBtn}>
              <Txt variant="h3" color={colors.blanco}>
                {width >= 560 ? 'Entrar al panel' : 'Comercios'}
              </Txt>
            </Pressable>
          </View>
        </View>

        <View style={[styles.hero, ancho && styles.heroAncho]}>
          <View style={[styles.heroTexto, ancho && { flex: 1 }]}>
            <Txt style={[styles.titulo, !ancho && styles.tituloChico]}>Rescata el sabor de Venezuela</Txt>
            <Txt style={styles.lead}>
              Comida buena del día que sobra en panaderías y restaurantes, a precio de rescate. Menos desperdicio, más sabor.
            </Txt>
            <View style={styles.pronto}>
              <Smartphone size={20} color={colors.marron} />
              <Txt variant="h3">Muy pronto en App Store y Google Play</Txt>
            </View>
          </View>

          <View style={[styles.heroCard, ancho && { flex: 1 }]}>
            <View style={styles.cardBack} />
            <View style={styles.cardFront}>
              <View style={styles.cardRow}>
                <View style={styles.cardAvatar}>
                  <Txt variant="h3" color={colors.blanco}>
                    P
                  </Txt>
                </View>
                <View>
                  <Txt variant="h3">Panadería Ejemplo</Txt>
                  <Txt variant="small">Chacao · 650 m</Txt>
                </View>
              </View>
              <Txt variant="h3" style={styles.cardTitle}>
                Caja sorpresa de panadería
              </Txt>
              <View style={styles.cardRow}>
                <Txt style={styles.cardPrice}>$3.99</Txt>
                <Txt variant="muted" style={styles.tachado}>
                  $12.00
                </Txt>
              </View>
            </View>
          </View>
        </View>

        <Txt style={styles.seccion}>Cómo funciona</Txt>
        <View style={[styles.pasos, ancho && styles.fila]}>
          {PASOS.map(({ icon: Icono, titulo, texto }, i) => (
            <View key={titulo} style={[styles.paso, ancho && { flex: 1 }]}>
              <View style={styles.pasoIcono}>
                <Icono size={22} color={colors.marron} />
              </View>
              <Txt variant="h2">
                {i + 1}. {titulo}
              </Txt>
              <Txt variant="muted">{texto}</Txt>
            </View>
          ))}
        </View>

        <View style={[styles.comercios, ancho && styles.fila]}>
          <View style={[styles.comerciosTexto, ancho && { flex: 1 }]}>
            <Txt style={[styles.seccion, { color: colors.blanco, marginTop: 0 }]}>¿Tienes una panadería o restaurante?</Txt>
            {BENEFICIOS.map((b) => (
              <View key={b} style={styles.beneficio}>
                <View style={styles.check}>
                  <Check size={16} color={colors.marron} />
                </View>
                <Txt color={colors.cremaOscura} style={{ flex: 1 }}>
                  {b}
                </Txt>
              </View>
            ))}
            <Txt color={colors.cremaOscura} variant="small">
              Membresía de {precioMembresia('mensual')} {MEMBRESIA.mensual.etiqueta} o {precioMembresia('anual')}{' '}
              {MEMBRESIA.anual.etiqueta}, más {comision} por caja vendida.
            </Txt>
          </View>
          <View style={[styles.comerciosBotones, ancho && { width: 300 }]}>
            <Btn title="Registra tu local" onPress={() => router.push('/aliado')} />
            <Btn title="Ya soy aliado: entrar al panel" kind="outline" onPress={() => router.push('/comercio')} />
          </View>
        </View>

        <View style={styles.footer}>
          <Txt style={styles.logoChico}>salvao</Txt>
          <View style={styles.footerLinks}>
            {SOPORTE.correo ? <Txt variant="small">Soporte: {SOPORTE.correo}</Txt> : null}
            <Txt variant="small" style={styles.underline} onPress={() => router.push('/legal')}>
              Términos y privacidad
            </Txt>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.crema },
  content: { flexGrow: 1, overflow: 'hidden', paddingHorizontal: 24, paddingBottom: 32 },
  contenedor: { width: '100%', maxWidth: 1080, alignSelf: 'center' },
  blob: { position: 'absolute', borderRadius: 999 },
  blobMango: { width: 420, height: 420, top: -120, right: -140, backgroundColor: colors.mangoClaro },
  blobRosa: { width: 220, height: 220, top: 360, left: -110, backgroundColor: '#FBD8D5' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 24, gap: 12 },
  headerLinks: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  headerBtn: { backgroundColor: colors.marron, borderRadius: radius.pill, paddingHorizontal: 18, paddingVertical: 10 },
  logoChico: { fontFamily: fonts.black, fontSize: 32, lineHeight: 38, color: colors.coralLogo },
  hero: { gap: 32, paddingVertical: 32 },
  heroAncho: { flexDirection: 'row', alignItems: 'center', paddingVertical: 56 },
  heroTexto: { gap: 18 },
  titulo: { fontFamily: fonts.black, fontSize: 56, lineHeight: 62, color: colors.marron },
  tituloChico: { fontSize: 40, lineHeight: 46 },
  lead: { fontSize: 19, lineHeight: 28, color: colors.marronSuave, maxWidth: 520 },
  pronto: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: radius.pill,
    backgroundColor: colors.mangoClaro,
  },
  heroCard: { height: 240, justifyContent: 'center' },
  cardBack: {
    position: 'absolute',
    left: 30,
    width: 190,
    height: 170,
    borderRadius: radius.card,
    backgroundColor: '#F3E2C9',
    transform: [{ rotate: '-8deg' }],
  },
  cardFront: {
    alignSelf: 'center',
    width: 250,
    borderRadius: radius.card,
    backgroundColor: colors.blanco,
    padding: 18,
    transform: [{ rotate: '5deg' }],
    boxShadow: '0 12px 30px rgba(74, 42, 32, 0.14)',
  },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardAvatar: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.marron, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { marginVertical: 12 },
  cardPrice: { fontFamily: fonts.black, fontSize: 26, lineHeight: 32, color: colors.coral },
  tachado: { textDecorationLine: 'line-through' },
  seccion: { fontFamily: fonts.black, fontSize: 30, lineHeight: 36, color: colors.marron, marginTop: 24, marginBottom: 18 },
  fila: { flexDirection: 'row' },
  pasos: { gap: 16 },
  paso: { gap: 8, padding: 22, borderRadius: radius.card, backgroundColor: colors.blanco, borderWidth: 1, borderColor: colors.borde },
  pasoIcono: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.mangoClaro, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  comercios: { gap: 24, marginTop: 48, padding: 32, borderRadius: 28, backgroundColor: colors.marron, alignItems: 'center' },
  comerciosTexto: { gap: 12, alignSelf: 'stretch' },
  comerciosBotones: { gap: 12, alignSelf: 'stretch', justifyContent: 'center' },
  beneficio: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  check: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.mangoClaro, alignItems: 'center', justifyContent: 'center' },
  footer: { marginTop: 48, paddingTop: 24, borderTopWidth: 1, borderColor: colors.borde, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  footerLinks: { flexDirection: 'row', flexWrap: 'wrap', gap: 18, alignItems: 'center' },
  underline: { textDecorationLine: 'underline' },
});
