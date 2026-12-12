import { router } from 'expo-router';
import { Mail } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Header } from '@/components/header';
import { Btn, scrollDefaults, Txt } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { mensajeDeError } from '@/lib/supabase';
import { colors, fonts, radius, screenPadding } from '@/theme';

// C02 · Acceso con correo: un solo campo, sin contraseña.
export default function AccesoCorreo() {
  const { enviarCodigo } = useAuth();
  const [correo, setCorreo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const valido = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo.trim());

  const continuar = async () => {
    setEnviando(true);
    try {
      await enviarCodigo(correo);
      router.push({ pathname: '/entrar/codigo', params: { correo: correo.trim().toLowerCase() } });
    } catch (e) {
      Alert.alert('No pudimos enviar el código', mensajeDeError(e));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior="padding">
      <Header titulo="Entra con tu correo" />
      <ScrollView {...scrollDefaults} contentContainerStyle={styles.content}>
        <Txt variant="muted">Te enviamos un código de 6 números. Si es tu primera vez, creamos tu cuenta.</Txt>
        <View style={styles.input}>
          <Mail size={20} color={colors.marronSuave} />
          <TextInput
            value={correo}
            onChangeText={setCorreo}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            placeholder="tucorreo@ejemplo.com"
            placeholderTextColor={colors.marronSuave}
            returnKeyType="send"
            onSubmitEditing={() => valido && continuar()}
            style={styles.inputText}
            autoFocus
          />
        </View>
        <Btn title={enviando ? 'Enviando…' : 'Enviarme el código'} disabled={!valido || enviando} onPress={continuar} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.crema },
  content: { paddingHorizontal: screenPadding, gap: 16 },
  input: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 54,
    paddingHorizontal: 14,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
  },
  inputText: { flex: 1, fontFamily: fonts.body, fontSize: 16, color: colors.marron },
});
