import { router } from 'expo-router';
import { Check, Mail } from 'lucide-react-native';
import { Alert, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppleIcon, GoogleIcon } from '@/components/brand-icons';
import { LandingWeb } from '@/components/landing-web';
import { LOGIN_APPLE, LOGIN_GOOGLE } from '@/plan';
import { Btn, scrollDefaults, Txt } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { mensajeDeError } from '@/lib/supabase';
import { colors, fonts, radius, screenPadding } from '@/theme';

const puntos = ['Comida buena del día a precio de rescate', 'Pagas al local y retiras tú mismo'];

export default function Inicio() {
  // En la web no se compra: la página principal es informativa (la compra es solo por la app).
  if (Platform.OS === 'web') return <LandingWeb />;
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
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 32, paddingBottom: insets.bottom + 16 }]}>
      <View style={[styles.blob, styles.blobMango]} />
      <View style={[styles.blob, styles.blobRosa]} />

      <Txt style={styles.logo}>salvao</Txt>
      <Txt variant="h2">Rescata el sabor de Venezuela</Txt>

      <View style={styles.hero}>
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

      <View style={styles.puntos}>
        {puntos.map((punto) => (
          <View key={punto} style={styles.punto}>
            <View style={styles.check}>
              <Check size={16} color={colors.marron} />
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
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.crema },
  content: { flexGrow: 1, paddingHorizontal: screenPadding + 4, overflow: 'hidden' },
  blob: { position: 'absolute', borderRadius: 999 },
  blobMango: { width: 340, height: 340, top: -70, right: -110, backgroundColor: colors.mangoClaro },
  blobRosa: { width: 170, height: 170, top: 170, left: -85, backgroundColor: '#FBD8D5' },
  logo: { fontFamily: fonts.black, fontSize: 52, lineHeight: 60, color: colors.coralLogo },
  hero: { height: 220, marginTop: 24, justifyContent: 'center' },
  cardBack: {
    position: 'absolute',
    left: 20,
    width: 170,
    height: 160,
    borderRadius: radius.card,
    backgroundColor: '#F3E2C9',
    transform: [{ rotate: '-8deg' }],
  },
  cardFront: {
    alignSelf: 'flex-end',
    width: 225,
    borderRadius: radius.card,
    backgroundColor: colors.blanco,
    padding: 16,
    transform: [{ rotate: '5deg' }],
    shadowColor: colors.marron,
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
  },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardAvatar: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.marron,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { marginVertical: 12 },
  cardPrice: { fontFamily: fonts.black, fontSize: 26, lineHeight: 32, color: colors.coral },
  tachado: { textDecorationLine: 'line-through' },
  puntos: { gap: 10, marginTop: 8 },
  punto: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  check: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.mangoClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  puntoText: { flex: 1 },
  botones: { gap: 10, marginTop: 'auto', paddingTop: 24, marginBottom: 14 },
  center: { textAlign: 'center', marginBottom: 6 },
  underline: { textDecorationLine: 'underline' },
});
