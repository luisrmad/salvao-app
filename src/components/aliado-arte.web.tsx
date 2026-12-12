// Título y decoración de la columna izquierda de /aliado en computadora, con el mismo estilo
// de la página informativa (Fraunces, stickers y emojis de comida).
import { Fraunces_900Black, Fraunces_900Black_Italic } from '@expo-google-fonts/fraunces';
import { useFonts } from 'expo-font';
import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme';

export function TituloAliado({ titulo, acento }: { titulo: string; acento?: string }) {
  useFonts({ Fraunces_900Black, Fraunces_900Black_Italic });
  return (
    <Text style={styles.titulo}>
      {titulo}
      {acento ? (
        <>
          {' '}
          <Text style={styles.acento}>{acento}</Text>
        </>
      ) : null}
    </Text>
  );
}

const STICKERS = [
  { emoji: '🥐', top: '7%', right: '9%', size: 92, rotar: '12deg', fondo: colors.mango },
  { emoji: '🍰', top: '46%', right: -26, size: 76, rotar: '-10deg', fondo: '#FCE6E4' },
  { emoji: '🥖', top: '4%', left: '6%', size: 70, rotar: '18deg', fondo: colors.mangoClaro },
] as const;

export function DecoracionAliado() {
  return (
    <View pointerEvents="none" aria-hidden style={StyleSheet.absoluteFill}>
      <View style={styles.brillo} />
      <View style={styles.brillo2} />
      {STICKERS.map(({ emoji, size, rotar, fondo, ...pos }) => (
        <View
          key={emoji}
          style={[
            styles.sticker,
            pos,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: fondo,
              transform: [{ rotate: rotar }],
            },
          ]}>
          <Text style={{ fontSize: size * 0.48 }}>{emoji}</Text>
        </View>
      ))}
      <View style={styles.precio}>
        <Text style={styles.precioCifra}>−65%</Text>
        <Text style={styles.precioTexto}>precio de rescate</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  titulo: {
    fontFamily: 'Fraunces_900Black',
    fontSize: 54,
    lineHeight: 56,
    letterSpacing: -1.5,
    color: colors.blanco,
  },
  acento: { fontFamily: 'Fraunces_900Black_Italic', color: colors.mango },
  brillo: {
    position: 'absolute',
    width: 560,
    height: 560,
    borderRadius: 280,
    top: -220,
    left: -180,
    backgroundColor: 'rgba(255, 180, 0, 0.10)',
  },
  brillo2: {
    position: 'absolute',
    width: 380,
    height: 380,
    borderRadius: 190,
    bottom: -160,
    right: -120,
    backgroundColor: 'rgba(201, 58, 70, 0.18)',
  },
  sticker: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 16px 30px -14px rgba(0, 0, 0, 0.55)',
  },
  precio: {
    position: 'absolute',
    bottom: '6%',
    left: '9%',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: colors.coral,
    transform: [{ rotate: '-8deg' }],
    boxShadow: '0 16px 30px -14px rgba(0, 0, 0, 0.55)',
  },
  precioCifra: { fontFamily: 'Fraunces_900Black', fontSize: 28, lineHeight: 30, color: colors.blanco },
  precioTexto: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 11, color: colors.blanco },
});
