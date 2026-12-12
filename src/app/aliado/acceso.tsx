import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Check, Store } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PantallaDividida, useEscritorio } from '@/components/aliado-web';
import { MarcaComercios } from '@/components/comercio-ui';
import { Btn, scrollDefaults, Txt } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { avisar } from '@/lib/dialogo';
import { mensajeDeError } from '@/lib/supabase';
import { colors, fonts, radius, screenPadding } from '@/theme';

// Acceso al panel con el correo del local y un código de 6 dígitos (sin contraseña).
export default function AccesoPanel() {
  const insets = useSafeAreaInsets();
  const { volver } = useLocalSearchParams<{ volver?: string }>();
  const equipo = volver === '/admin'; // acceso del equipo de Salvao al panel de administración
  const { enviarCodigo, verificarCodigo } = useAuth();
  const [correo, setCorreo] = useState('');
  const [enviado, setEnviado] = useState(false);
  const [codigo, setCodigo] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const escritorio = useEscritorio();

  const pedirCodigo = async () => {
    if (!/^\S+@\S+\.\S+$/.test(correo.trim())) {
      avisar('Revisa el correo', 'Escribe el correo con el que registraste el local.');
      return;
    }
    setOcupado(true);
    try {
      await enviarCodigo(correo);
      setEnviado(true);
    } catch (e) {
      avisar('No pudimos enviar el código', mensajeDeError(e));
    } finally {
      setOcupado(false);
    }
  };

  const entrar = async () => {
    setOcupado(true);
    try {
      await verificarCodigo(correo, codigo);
      if (volver === '/admin') router.replace('/admin');
      else if (volver && router.canGoBack()) router.back();
      else router.replace('/comercio/ordenes');
    } catch (e) {
      setCodigo('');
      avisar('Código incorrecto o vencido', mensajeDeError(e));
    } finally {
      setOcupado(false);
    }
  };

  const titulo = equipo ? 'Panel del equipo' : 'Tu panel de aliado';
  const lead = equipo
    ? 'Aprueba locales, confirma sus pagos y revisa reportes.'
    : 'Publica tus cajas, confirma pagos y entrega en mostrador.';
  const formulario = (
    <>
      {!enviado ? (
        <>
          <Txt variant="h3">{equipo ? 'Tu correo' : 'Correo del local'}</Txt>
          <View style={styles.inputWrap}>
            <Store size={20} color={colors.marronSuave} />
            <TextInput
              value={correo}
              onChangeText={setCorreo}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              placeholder={equipo ? 'tu@correo.com' : 'tulocal@correo.com'}
              placeholderTextColor={colors.marronSuave}
              style={styles.input}
            />
          </View>
          <Btn
            title={ocupado ? 'Enviando…' : 'Enviarme un código de acceso'}
            disabled={ocupado}
            onPress={() => void pedirCodigo()}
          />
          <Txt variant="muted" style={styles.centro}>
            {equipo
              ? 'Sin contraseñas. Después del código del correo te pedimos el de tu app de autenticación.'
              : 'Sin contraseñas. Cualquiera del equipo con acceso al correo del local puede entrar.'}
          </Txt>
        </>
      ) : (
        <>
          <Txt variant="h3">Escribe el código que enviamos a {correo.trim()}</Txt>
          <TextInput
            value={codigo}
            onChangeText={(texto) => setCodigo(texto.replace(/\D/g, '').slice(0, 6))}
            keyboardType="number-pad"
            autoFocus
            placeholder="000000"
            placeholderTextColor={colors.borde}
            style={styles.codigo}
          />
          <Btn
            title={ocupado ? 'Entrando…' : volver && !equipo ? 'Continuar' : 'Entrar al panel'}
            disabled={codigo.length < 6 || ocupado}
            onPress={() => void entrar()}
          />
          <Txt variant="muted" style={styles.centro}>
            El código vence en 10 minutos. Revisa también la carpeta de spam.
          </Txt>
          <Pressable style={styles.link} onPress={() => setEnviado(false)}>
            <Txt variant="link">Usar otro correo</Txt>
          </Pressable>
        </>
      )}
    </>
  );
  const registro = equipo ? null : (
    <Txt style={[styles.centro, { paddingBottom: insets.bottom + 16 }]}>
      ¿Aún no eres aliado?{' '}
      <Txt variant="link" onPress={() => router.replace('/aliado')}>
        Registra tu local
      </Txt>
    </Txt>
  );

  if (escritorio) {
    return (
      <PantallaDividida
        etiqueta={equipo ? 'ADMIN' : 'COMERCIOS'}
        titulo={equipo ? 'Panel del' : 'Tu panel de'}
        acento={equipo ? 'equipo' : 'aliado'}
        lead={lead}
        encabezado={{
          titulo: enviado ? 'Revisa tu correo' : 'Entra a tu panel',
          texto: enviado
            ? undefined
            : equipo
              ? 'Con tu correo del equipo de Salvao.'
              : 'Con el correo con el que registraste tu local.',
        }}
        lateral={
          equipo ? null : (
            <View style={styles.puntos}>
              {[
                'Publica tus cajas en un minuto',
                'Confirma los pagos de tus clientes',
                'Entrega con un código de 4 dígitos',
              ].map((texto) => (
                <View key={texto} style={styles.punto}>
                  <View style={styles.puntoIcono}>
                    <Check size={16} color={colors.marron} strokeWidth={3} />
                  </View>
                  <Txt color={colors.cremaOscura}>{texto}</Txt>
                </View>
              ))}
            </View>
          )
        }>
        {formulario}
        {registro}
      </PantallaDividida>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior="padding">
      <StatusBar style="light" />
      <ScrollView {...scrollDefaults} contentContainerStyle={styles.scroll}>
        <View style={[styles.hero, { paddingTop: insets.top + 40 }]}>
          <MarcaComercios etiqueta={equipo ? 'ADMIN' : 'COMERCIOS'} />
          <Txt style={styles.titulo}>{titulo}</Txt>
          <Txt color={colors.cremaOscura} style={styles.lead}>
            {lead}
          </Txt>
        </View>

        <View style={styles.body}>{formulario}</View>

        {registro}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.marron },
  scroll: { flexGrow: 1, backgroundColor: colors.crema },
  hero: {
    backgroundColor: colors.marron,
    paddingHorizontal: screenPadding + 4,
    paddingBottom: 48,
    gap: 14,
  },
  titulo: {
    fontFamily: fonts.black,
    fontSize: 32,
    lineHeight: 38,
    color: colors.blanco,
    marginTop: 18,
  },
  lead: { fontSize: 16, lineHeight: 23 },
  body: {
    flex: 1,
    marginTop: -24,
    paddingHorizontal: screenPadding + 4,
    paddingTop: 28,
    gap: 14,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: colors.crema,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
    paddingHorizontal: 16,
    borderRadius: radius.button,
    borderWidth: 2,
    borderColor: colors.coral,
    backgroundColor: colors.blanco,
  },
  input: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 17,
    color: colors.marron,
  },
  codigo: {
    minHeight: 64,
    borderRadius: radius.button,
    borderWidth: 2,
    borderColor: colors.coral,
    backgroundColor: colors.blanco,
    textAlign: 'center',
    fontFamily: fonts.black,
    fontSize: 30,
    letterSpacing: 10,
    color: colors.marron,
  },
  centro: { textAlign: 'center' },
  puntos: { gap: 14, marginTop: 18 },
  punto: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  puntoIcono: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.mango,
    alignItems: 'center',
    justifyContent: 'center',
  },
  link: { alignItems: 'center', paddingVertical: 8 },
});
