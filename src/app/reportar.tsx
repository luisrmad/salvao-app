import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { Camera, Check, X } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Header } from '@/components/header';
import { BottomBar, Btn, scrollDefaults, Txt } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useCatalogo } from '@/lib/catalogo';
import { useOrden, useReportarProblema } from '@/lib/ordenes';
import { mensajeDeError } from '@/lib/supabase';
import { colors, fonts, radius, screenPadding } from '@/theme';

const MOTIVOS = [
  { id: 'no_entregada', nombre: 'No me entregaron la caja' },
  { id: 'incompleta', nombre: 'Faltaba comida o era menos de lo prometido' },
  { id: 'danada', nombre: 'La comida estaba en mal estado' },
  { id: 'vencida', nombre: 'Productos vencidos' },
  { id: 'otro', nombre: 'Otro problema' },
] as const;

// C35 · Reportar un problema con una caja (hasta 48 h después del retiro).
export default function Reportar() {
  const { orden: ordenId } = useLocalSearchParams<{ orden: string }>();
  const { session } = useAuth();
  const { orden } = useOrden(ordenId);
  const { getLocal } = useCatalogo();
  const reportar = useReportarProblema();
  const [motivo, setMotivo] = useState<(typeof MOTIVOS)[number]['id'] | null>(null);
  const [texto, setTexto] = useState('');
  const [foto, setFoto] = useState<string | null>(null);
  const local = orden ? getLocal(orden.local_id) : undefined;

  const elegirFoto = async () => {
    const permiso = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permiso.granted) {
      Alert.alert('Sin acceso a tus fotos', 'Puedes activarlo en los ajustes del teléfono.');
      return;
    }
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6, allowsEditing: true });
    if (!r.canceled) setFoto(r.assets[0].uri);
  };

  const enviar = async () => {
    if (!motivo || !session) return;
    try {
      await reportar.mutateAsync({ orden: ordenId, motivo, texto, fotoUri: foto, userId: session.user.id });
      Alert.alert(
        'Recibimos tu reporte',
        `Se lo enviamos a ${local?.nombre ?? 'el local'} y al equipo de Salvao. Te contactaremos si necesitamos más datos.`
      );
      router.back();
    } catch (e) {
      Alert.alert('No pudimos enviar tu reporte', mensajeDeError(e));
    }
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <Header titulo="Reportar un problema" subtitulo={local ? `${local.nombre} · orden #${orden?.numero}` : undefined} />
      <ScrollView {...scrollDefaults} contentContainerStyle={styles.content}>
        <Txt variant="h3">¿Qué pasó?<Txt variant="h3" color={colors.rojoPrecio}>{' *'}</Txt></Txt>
        {MOTIVOS.map((m) => (
          <Pressable key={m.id} style={[styles.motivo, motivo === m.id && styles.motivoActivo]} onPress={() => setMotivo(m.id)}>
            <Txt style={styles.flex}>{m.nombre}</Txt>
            {motivo === m.id ? <Check size={18} color={colors.coral} /> : null}
          </Pressable>
        ))}
        <TextInput
          value={texto}
          onChangeText={(t) => setTexto(t.slice(0, 1000))}
          placeholder="Cuéntanos con detalle (opcional)"
          placeholderTextColor={colors.marronSuave}
          multiline
          style={styles.texto}
        />
        {foto ? (
          <View>
            <Image source={{ uri: foto }} style={styles.foto} />
            <Pressable accessibilityLabel="Quitar foto" style={styles.quitar} onPress={() => setFoto(null)}>
              <X size={16} color={colors.blanco} />
            </Pressable>
          </View>
        ) : (
          <Pressable style={styles.agregarFoto} onPress={elegirFoto}>
            <Camera size={20} color={colors.marron} />
            <Txt variant="h3">Agregar una foto</Txt>
          </Pressable>
        )}
        <Txt variant="small">
          La foto solo la ven el local y el equipo de Salvao. Los reportes se aceptan hasta 48 horas después del retiro.
        </Txt>
      </ScrollView>
      <BottomBar>
        <Btn
          title={reportar.isPending ? 'Enviando…' : 'Enviar reporte'}
          disabled={!motivo || reportar.isPending}
          onPress={enviar}
        />
      </BottomBar>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.crema },
  flex: { flex: 1 },
  content: { gap: 10, paddingHorizontal: screenPadding, paddingBottom: 24 },
  motivo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
  },
  motivoActivo: { borderWidth: 2, borderColor: colors.coral },
  texto: {
    minHeight: 100,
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
  agregarFoto: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 54,
    borderRadius: radius.button,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.marronSuave,
  },
  foto: { width: '100%', height: 200, borderRadius: radius.card },
  quitar: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
