import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, TextInput } from 'react-native';

import { Header } from '@/components/header';
import { Btn, scrollDefaults, Txt } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { mensajeDeError } from '@/lib/supabase';
import { colors, fonts, radius, screenPadding } from '@/theme';

const ESPERA_REENVIO = 60;

// C03 · Verificar código: 6 números que llegan por correo.
export default function VerificarCodigo() {
  const { correo = '' } = useLocalSearchParams<{ correo: string }>();
  const { verificarCodigo, enviarCodigo, session, cargando, debeAceptarTerminos } = useAuth();

  // Cuando ya hay sesión y llegó el perfil, vamos a términos (cuenta nueva) o a la app.
  // Antes se iba directo a /explorar, que en cuentas nuevas está bloqueado, y el usuario
  // quedaba atrapado en /legal sin botón "Acepto".
  useEffect(() => {
    if (!session || cargando) return;
    router.dismissAll();
    router.replace(debeAceptarTerminos ? '/terminos' : '/explorar');
  }, [session, cargando, debeAceptarTerminos]);
  const [codigo, setCodigo] = useState('');
  const [verificando, setVerificando] = useState(false);
  const [espera, setEspera] = useState(ESPERA_REENVIO);

  useEffect(() => {
    if (espera <= 0) return;
    const t = setTimeout(() => setEspera(espera - 1), 1000);
    return () => clearTimeout(t);
  }, [espera]);

  const verificar = async (valor = codigo) => {
    if (valor.length !== 6 || verificando) return;
    setVerificando(true);
    try {
      await verificarCodigo(correo, valor);
    } catch {
      Alert.alert('Código incorrecto', 'Revisa el código o pide uno nuevo. Vence a los 10 minutos.');
      setCodigo('');
    } finally {
      setVerificando(false);
    }
  };

  const reenviar = async () => {
    try {
      await enviarCodigo(correo);
      setEspera(ESPERA_REENVIO);
    } catch (e) {
      Alert.alert('No pudimos reenviar el código', mensajeDeError(e));
    }
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior="padding">
      <Header titulo="Revisa tu correo" />
      <ScrollView {...scrollDefaults} contentContainerStyle={styles.content}>
        <Txt variant="muted">
          Escribe el código de 6 números que enviamos a <Txt variant="bodyBold">{correo}</Txt>.
        </Txt>
        <TextInput
          value={codigo}
          onChangeText={(texto) => {
            const limpio = texto.replace(/\D/g, '').slice(0, 6);
            setCodigo(limpio);
            if (limpio.length === 6) verificar(limpio);
          }}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="one-time-code"
          autoFocus
          placeholder="000000"
          placeholderTextColor={colors.borde}
          accessibilityLabel="Código de 6 números"
          style={styles.codigo}
        />
        <Btn
          title={verificando ? 'Verificando…' : 'Entrar'}
          disabled={codigo.length < 6 || verificando}
          onPress={() => verificar()}
        />
        <Pressable disabled={espera > 0} onPress={reenviar} style={styles.reenviar}>
          <Txt variant={espera > 0 ? 'muted' : 'link'}>
            {espera > 0 ? `Puedes pedir otro código en ${espera} s` : 'Enviarme otro código'}
          </Txt>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.crema },
  content: { paddingHorizontal: screenPadding, gap: 16 },
  codigo: {
    minHeight: 64,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
    textAlign: 'center',
    letterSpacing: 10,
    fontFamily: fonts.black,
    fontSize: 30,
    color: colors.marron,
  },
  reenviar: { alignItems: 'center', paddingVertical: 8 },
});
