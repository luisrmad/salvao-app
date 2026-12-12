import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { DecoracionAliado, TituloAliado } from '@/components/aliado-arte';
import { MarcaComercios } from '@/components/comercio-ui';
import { scrollDefaults, Txt } from '@/components/ui';
import { colors } from '@/theme';

// Ancho desde el que las pantallas de aliado (/aliado) se muestran en dos columnas, como en computadora.
export const ANCHO_ESCRITORIO = 900;

export function useEscritorio(): boolean {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= ANCHO_ESCRITORIO;
}

// Diseño de computadora: a la izquierda la marca y el mensaje (fondo marrón), a la derecha el formulario.
export function PantallaDividida({
  etiqueta,
  titulo,
  acento,
  lead,
  lateral,
  encabezado,
  children,
}: {
  encabezado?: { titulo: string; texto?: string };
  etiqueta?: string;
  titulo: string;
  acento?: string;
  lead: string;
  lateral?: ReactNode;
  children: ReactNode;
}) {
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <View style={styles.pantalla}>
      <View style={styles.izquierda}>
        <DecoracionAliado />
        <ScrollView {...scrollDefaults} style={styles.flex1} contentContainerStyle={styles.izquierdaContenido}>
          <View style={styles.izquierdaInterior}>
            <View style={styles.arriba}>
              <Pressable accessibilityLabel="Volver" style={styles.volver} onPress={volver}>
                <ChevronLeft size={22} color={colors.blanco} />
              </Pressable>
              <MarcaComercios etiqueta={etiqueta} />
            </View>
            <TituloAliado titulo={titulo} acento={acento} />
            <Txt color={colors.cremaOscura} style={styles.lead}>
              {lead}
            </Txt>
            {lateral}
          </View>
        </ScrollView>
      </View>
      <View style={styles.derecha}>
        <ScrollView {...scrollDefaults} style={styles.flex1} contentContainerStyle={styles.derechaContenido}>
          <View style={[styles.derechaInterior, encabezado && styles.tarjeta]}>
            {encabezado ? (
              <View style={styles.encabezado}>
                <Txt variant="display">{encabezado.titulo}</Txt>
                {encabezado.texto ? <Txt variant="muted">{encabezado.texto}</Txt> : null}
              </View>
            ) : null}
            {children}
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, flexDirection: 'row', backgroundColor: colors.crema },
  izquierda: { flex: 1, flexBasis: 0, minWidth: 0, backgroundColor: colors.marron, overflow: 'hidden' },
  flex1: { flex: 1 },
  izquierdaContenido: { flexGrow: 1, justifyContent: 'center', padding: 56 },
  izquierdaInterior: { maxWidth: 480, width: '100%', alignSelf: 'flex-end', gap: 18 },
  arriba: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 12 },
  volver: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lead: { fontSize: 17, lineHeight: 26 },
  derecha: { flex: 1, flexBasis: 0, minWidth: 0 },
  derechaContenido: { flexGrow: 1, justifyContent: 'center', paddingVertical: 56, paddingHorizontal: 48 },
  derechaInterior: { maxWidth: 520, width: '100%', gap: 16, alignSelf: 'center' },
  tarjeta: {
    maxWidth: 480,
    padding: 36,
    borderRadius: 24,
    backgroundColor: colors.blanco,
    borderWidth: 1,
    borderColor: colors.borde,
    boxShadow: '0 24px 48px -28px rgba(74, 42, 32, 0.35)',
  },
  encabezado: { gap: 6, marginBottom: 8 },
});
