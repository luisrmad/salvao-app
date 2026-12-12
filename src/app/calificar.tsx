import { router, useLocalSearchParams } from 'expo-router';
import { Star } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Header } from '@/components/header';
import { BottomBar, Btn, scrollDefaults, Txt } from '@/components/ui';
import { useCatalogo } from '@/lib/catalogo';
import { useCalificar, useOrden } from '@/lib/ordenes';
import { mensajeDeError } from '@/lib/supabase';
import { colors, fonts, radius, screenPadding } from '@/theme';

const ETIQUETAS = ['', 'Muy mala', 'Mala', 'Normal', 'Buena', '¡Excelente!'];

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
        <Txt variant="h2" style={styles.centro}>
          ¿Qué tal estuvo {orden?.publicaciones?.nombre ?? 'tu caja'}?
        </Txt>
        <View style={styles.estrellas}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Pressable key={n} hitSlop={6} accessibilityLabel={`${n} estrellas`} onPress={() => setEstrellas(n)}>
              <Star size={44} color={colors.mango} fill={n <= estrellas ? colors.mango : 'transparent'} />
            </Pressable>
          ))}
        </View>
        <Txt variant="h3" style={styles.centro}>
          {ETIQUETAS[estrellas]}
        </Txt>
        <TextInput
          value={texto}
          onChangeText={(t) => setTexto(t.slice(0, 500))}
          placeholder="Cuéntales a otros qué te tocó (opcional)"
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
          title={calificar.isPending ? 'Enviando…' : 'Enviar reseña'}
          disabled={estrellas === 0 || calificar.isPending}
          onPress={enviar}
        />
      </BottomBar>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.crema },
  content: { gap: 14, paddingHorizontal: screenPadding, paddingBottom: 24 },
  centro: { textAlign: 'center' },
  estrellas: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 8 },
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
