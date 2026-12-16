import { router, useLocalSearchParams } from 'expo-router';
import { Star } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Header } from '@/components/header';
import { BottomBar, Btn, LocalAvatar, scrollDefaults, Txt } from '@/components/ui';
import { fechaRelativa } from '@/components/resena-item';
import { useCatalogo } from '@/lib/catalogo';
import { useCalificar, useOrden } from '@/lib/ordenes';
import { mensajeDeError } from '@/lib/supabase';
import { colors, fonts, radius, screenPadding } from '@/theme';

const ETIQUETAS = ['Mala', 'Regular', 'Buena', 'Muy buena', 'Excelente'];

// C22 · Calificar una caja retirada.
export default function Calificar() {
  const { orden: ordenId } = useLocalSearchParams<{ orden: string }>();
  const { orden } = useOrden(ordenId);
  const { getLocal } = useCatalogo();
  const calificar = useCalificar();
  const [estrellas, setEstrellas] = useState(0);
  const [texto, setTexto] = useState('');
  const local = orden ? getLocal(orden.local_id) : undefined;

  const enviar = async () => {
    try {
      await calificar.mutateAsync({ orden: ordenId, estrellas, texto });
      Alert.alert('¡Gracias!', 'Tu reseña ayuda a otras personas a elegir y al local a mejorar.');
      router.back();
    } catch (e) {
      Alert.alert('No pudimos guardar tu reseña', mensajeDeError(e));
    }
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <Header titulo="Califica tu caja" subtitulo={local?.nombre} />
      <ScrollView {...scrollDefaults} contentContainerStyle={styles.content}>
        <View style={styles.cabeza}>
          {local ? <LocalAvatar local={local} size={64} /> : null}
          <Txt variant="h2" style={styles.centro}>
            {local?.nombre ?? '¿Qué tal tu caja?'}
          </Txt>
          <Txt variant="muted" style={styles.centro}>
            {orden?.publicaciones?.nombre ?? 'Tu caja'}
            {orden?.entregada_en ? ` · retirada ${fechaRelativa(orden.entregada_en).toLowerCase()}` : ''}
          </Txt>
        </View>
        <View style={styles.estrellas}>
          {ETIQUETAS.map((etiqueta, i) => {
            const n = i + 1;
            return (
              <Pressable
                key={n}
                hitSlop={4}
                accessibilityLabel={`${n} de 5: ${etiqueta}`}
                onPress={() => setEstrellas(n)}
                style={styles.estrella}>
                <Star size={40} color={colors.mango} fill={n <= estrellas ? colors.mango : 'transparent'} />
                <Txt variant="small" style={[styles.etiqueta, n === estrellas && styles.etiquetaActiva]}>
                  {etiqueta}
                </Txt>
              </Pressable>
            );
          })}
        </View>
        <Txt variant="h3">
          Cuéntale a la comunidad{' '}
          <Txt variant="small">(opcional)</Txt>
        </Txt>
        <TextInput
          value={texto}
          onChangeText={(t) => setTexto(t.slice(0, 500))}
          placeholder="Ej. Los cachitos estaban recién hechos"
          placeholderTextColor={colors.marronSuave}
          multiline
          style={styles.texto}
        />
        <Txt variant="small">
          Tu reseña se publica con tu nombre y la inicial de tu apellido. Si tu caja tuvo un problema, mejor repórtalo para
          que el local lo resuelva.
        </Txt>
      </ScrollView>
      <BottomBar>
        <Btn
          title={calificar.isPending ? 'Enviando…' : 'Enviar calificación'}
          disabled={estrellas === 0 || calificar.isPending}
          onPress={enviar}
        />
        <Pressable onPress={() => router.push({ pathname: '/reportar', params: { orden: ordenId } })} hitSlop={8}>
          <Txt variant="small" style={styles.centro}>
            ¿Algo salió mal? <Txt variant="link">Reportar un problema</Txt>
          </Txt>
        </Pressable>
      </BottomBar>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.crema },
  content: { gap: 14, paddingHorizontal: screenPadding, paddingBottom: 24 },
  centro: { textAlign: 'center' },
  cabeza: { alignItems: 'center', gap: 6, marginTop: 8 },
  estrellas: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  estrella: { alignItems: 'center', gap: 4, flex: 1 },
  etiqueta: { fontSize: 11, textAlign: 'center' },
  etiquetaActiva: { fontFamily: fonts.bodyBold, color: colors.marron },
  texto: {
    minHeight: 120,
    padding: 14,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.marron,
    textAlignVertical: 'top',
  },
});
