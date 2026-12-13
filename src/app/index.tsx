import { Redirect, router } from 'expo-router';
import { Check, Mail } from 'lucide-react-native';
import { Alert, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppleIcon, GoogleIcon } from '@/components/brand-icons';
import { LandingWeb } from '@/components/landing-web';
import { LOGIN_APPLE, LOGIN_GOOGLE } from '@/plan';
import { Btn, scrollDefaults, Txt } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { mensajeDeError } from '@/lib/supabase';
import { colors, fonts, radius, screenPadding, sombra } from '@/theme';

const puntos = ['Comida rica a precio de rescate', 'Pagas al local y retiras tú mismo'];

export default function Inicio() {
  // En la web no se compra: la página principal es informativa (la compra es solo por la app).
  const { session, debeAceptarTerminos } = useAuth();
  if (Platform.OS === 'web' && !process.env.EXPO_PUBLIC_VISTA_APP) return <LandingWeb />;
  // Con sesión, "/" decide a dónde ir. Sin esto, al abrir la app con términos pendientes
  // Expo Router caía en /legal (solo lectura, sin botón "Acepto").
  if (session) return <Redirect href={debeAceptarTerminos ? '/terminos' : '/explorar'} />;
  return <Bienvenida />;
}

function Bienvenida() {
  const insets = useSafeAreaInsets();
  const { entrarCon } = useAuth();
  const entrar = async (proveedor: 'google' | 'apple') => {
    try {
      await entrarCon(proveedor);
    } catch (e) {
      Alert.alert('No pudimos entrar', mensajeDeError(e));
    }
  };

  return (
    <ScrollView
      {...scrollDefaults}
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 16 }]}>
      <View style={[styles.hero, { paddingTop: insets.top + 28 }]}>
        <View style={[styles.glow, styles.glowUno]} />
        <View style={[styles.glow, styles.glowDos]} />
        <Txt style={[styles.sticker, styles.stickerCroissant]}>🥐</Txt>
        <Txt style={[styles.sticker, styles.stickerPan]}>🥖</Txt>

        <Txt style={styles.logo}>salvao</Txt>
        <Txt style={styles.titulo}>
          Rescata el <Txt style={styles.tituloAcento}>sabor</Txt>
          {'\n'}de Venezuela
        </Txt>
        <Txt style={styles.lead}>Cajas sorpresa de panaderías y restaurantes cerca de ti, a precio de rescate.</Txt>

        <View style={styles.tarjetas}>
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
                <Txt variant="small">Retiro hoy 6:00 a 7:00 pm</Txt>
              </View>
            </View>
            <View style={[styles.cardRow, styles.cardPrecios]}>
              <Txt style={styles.cardPrice}>$5.40</Txt>
              <Txt variant="muted" style={styles.tachado}>
                $12.00
              </Txt>
            </View>
          </View>
          <View style={styles.sello}>
            <Txt style={styles.selloTexto}>−55%</Txt>
          </View>
        </View>
      </View>

      <View style={styles.hoja}>
        <View style={styles.puntos}>
          {puntos.map((punto) => (
            <View key={punto} style={styles.punto}>
              <View style={styles.check}>
                <Check size={16} color={colors.marron} strokeWidth={3} />
              </View>
              <Txt style={styles.puntoText}>{punto}</Txt>
            </View>
          ))}
        </View>

        <View style={styles.botones}>
          {LOGIN_GOOGLE ? (
            <Btn title="Continuar con Google" kind="outline" icon={<GoogleIcon />} onPress={() => entrar('google')} />
          ) : null}
          {LOGIN_APPLE ? (
            <Btn title="Continuar con Apple" kind="black" icon={<AppleIcon />} onPress={() => entrar('apple')} />
          ) : null}
          <Btn
            title="Continuar con correo"
            icon={<Mail size={20} color={colors.blanco} />}
            onPress={() => router.push('/entrar')}
          />
        </View>

        <Txt style={styles.center}>
          ¿Tienes una panadería o restaurante?{' '}
          <Txt variant="link" style={styles.underline} onPress={() => router.push('/aliado')}>
            Únete como aliado
          </Txt>
        </Txt>
        <Txt variant="small" style={styles.center}>
          Al continuar aceptas los{' '}
          <Txt variant="small" style={styles.underline} onPress={() => router.push('/legal')}>
            Términos y la Política de privacidad
          </Txt>
          .
        </Txt>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.crema },
  content: { flexGrow: 1 },
  hero: {
    backgroundColor: colors.marron,
    paddingHorizontal: screenPadding + 4,
    paddingBottom: 36,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    overflow: 'hidden',
  },
  glow: { position: 'absolute', borderRadius: 999 },
  glowUno: { width: 320, height: 320, top: -120, right: -120, backgroundColor: '#6B3F2A' },
  glowDos: { width: 220, height: 220, bottom: -110, left: -70, backgroundColor: '#5A3324' },
  sticker: { position: 'absolute', fontSize: 40, lineHeight: 50 },
  stickerCroissant: { top: 22, right: 24, transform: [{ rotate: '14deg' }] },
  stickerPan: { bottom: 20, right: 18, fontSize: 34, lineHeight: 42, transform: [{ rotate: '-20deg' }] },
  logo: { fontFamily: fonts.logo, fontSize: 34, lineHeight: 40, color: colors.crema },
  titulo: { fontFamily: fonts.black, fontSize: 40, lineHeight: 44, letterSpacing: -1, color: colors.crema, marginTop: 18 },
  tituloAcento: { fontFamily: fonts.blackItalic, fontSize: 40, lineHeight: 44, color: colors.mango },
  lead: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: 'rgba(255,248,236,0.8)', marginTop: 12 },
  tarjetas: { height: 170, marginTop: 22, justifyContent: 'center' },
  cardBack: {
    position: 'absolute',
    left: 30,
    width: 170,
    height: 130,
    borderRadius: radius.card,
    backgroundColor: colors.mango,
    transform: [{ rotate: '-8deg' }],
  },
  cardFront: {
    alignSelf: 'flex-end',
    width: 230,
    marginRight: 10,
    borderRadius: radius.card,
    backgroundColor: colors.blanco,
    padding: 16,
    transform: [{ rotate: '4deg' }],
    ...sombra,
  },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardPrecios: { marginTop: 12 },
  cardAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.marron,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardPrice: { fontFamily: fonts.bold, letterSpacing: -0.8, fontSize: 28, lineHeight: 34, color: colors.rojoPrecio },
  tachado: { textDecorationLine: 'line-through' },
  sello: {
    position: 'absolute',
    left: 8,
    bottom: 6,
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: colors.coral,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-14deg' }],
  },
  selloTexto: { fontFamily: fonts.bold, fontSize: 20, color: colors.blanco },
  hoja: { flex: 1, paddingHorizontal: screenPadding + 4, paddingTop: 22 },
  puntos: { gap: 10 },
  punto: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  check: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.mango,
    alignItems: 'center',
    justifyContent: 'center',
  },
  puntoText: { flex: 1, fontFamily: fonts.bodyMedium },
  botones: { gap: 10, marginTop: 'auto', paddingTop: 24, marginBottom: 14 },
  center: { textAlign: 'center', marginBottom: 6 },
  underline: { textDecorationLine: 'underline' },
});
