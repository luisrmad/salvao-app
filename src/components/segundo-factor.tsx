import { ShieldCheck } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Btn, scrollDefaults, Txt } from '@/components/ui';
import { avisar } from '@/lib/dialogo';
import { mensajeDeError, supabase } from '@/lib/supabase';
import { colors, fonts, radius, screenPadding } from '@/theme';

type Alta = { factorId: string; qr: string; secreto: string };

// Pide el código de 6 números de la app de autenticación (Google Authenticator,
// Microsoft Authenticator, 1Password...). La primera vez muestra el QR para
// configurarla. Al verificar, la sesión pasa a "aal2" y el servidor deja actuar como admin.
export function SegundoFactor({ factorId, onSalir }: { factorId: string | null; onSalir: () => void }) {
  const insets = useSafeAreaInsets();
  const [alta, setAlta] = useState<Alta | null>(null);
  const [errorAlta, setErrorAlta] = useState<string | null>(null);
  const [codigo, setCodigo] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const configurando = !factorId;

  useEffect(() => {
    if (!configurando) return;
    let cancelado = false;
    (async () => {
      // Borra intentos de configuración que quedaron a medias (sin verificar).
      const { data: factores } = await supabase.auth.mfa.listFactors();
      for (const f of factores?.all ?? []) {
        if (f.status !== 'verified') await supabase.auth.mfa.unenroll({ factorId: f.id });
      }
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: 'Salvao admin',
        issuer: 'Salvao',
      });
      if (cancelado) return;
      if (error) {
        setErrorAlta(mensajeDeError(error));
        return;
      }
      const prefijo = 'data:image/svg+xml;utf-8,';
      const qr = data.totp.qr_code.startsWith(prefijo) ? data.totp.qr_code.slice(prefijo.length) : data.totp.qr_code;
      setAlta({ factorId: data.id, qr, secreto: data.totp.secret });
    })();
    return () => {
      cancelado = true;
    };
  }, [configurando]);

  const verificar = async () => {
    const id = factorId ?? alta?.factorId;
    if (!id) return;
    setOcupado(true);
    try {
      const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: id, code: codigo });
      if (error) throw error;
      // La sesión cambia a aal2 y el panel se abre solo.
    } catch (e) {
      setCodigo('');
      avisar('Código incorrecto', `${mensajeDeError(e)} Revisa que la hora de tu teléfono esté en automático.`);
    } finally {
      setOcupado(false);
    }
  };

  return (
    <ScrollView {...scrollDefaults} style={styles.screen} contentContainerStyle={[styles.content, { paddingTop: insets.top + 40 }]}>
      <ShieldCheck size={44} color={colors.verde} />
      <Txt variant="h1" style={styles.centro}>
        {configurando ? 'Protege tu acceso de admin' : 'Código de tu app de autenticación'}
      </Txt>

      {configurando ? (
        <>
          <Txt style={styles.centro}>
            1. Instala <Txt variant="bodyBold">Google Authenticator</Txt> en tu teléfono (es gratis, en App Store o Google
            Play).{'\n'}2. Toca el botón <Txt variant="bodyBold">+</Txt> y elige{' '}
            <Txt variant="bodyBold">Escanear un código QR</Txt>.{'\n'}3. Escanea este código y escribe abajo los 6 números
            que aparecen.
          </Txt>
          {errorAlta ? (
            <Txt color={colors.coral} style={styles.centro}>
              No pudimos preparar el código: {errorAlta}
            </Txt>
          ) : alta ? (
            <View style={styles.qrCaja}>
              {Platform.OS === 'web' || alta.qr.startsWith('<') ? <SvgXml xml={alta.qr} width={200} height={200} /> : null}
              <Txt variant="small" style={styles.centro}>
                ¿No puedes escanear? Elige &quot;Ingresar una clave de configuración&quot; y escribe:
              </Txt>
              <Txt selectable style={styles.secreto}>
                {alta.secreto}
              </Txt>
            </View>
          ) : (
            <Txt variant="muted">Preparando el código…</Txt>
          )}
        </>
      ) : (
        <Txt style={styles.centro}>
          Abre Google Authenticator en tu teléfono y escribe los 6 números de &quot;Salvao&quot;. Cambian cada 30 segundos.
        </Txt>
      )}

      <TextInput
        value={codigo}
        onChangeText={(t) => setCodigo(t.replace(/\D/g, '').slice(0, 6))}
        onSubmitEditing={() => codigo.length === 6 && void verificar()}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        placeholder="000000"
        placeholderTextColor={colors.marronSuave}
        accessibilityLabel="Código de 6 números"
        style={styles.codigo}
      />
      <Btn
        title={ocupado ? 'Verificando…' : configurando ? 'Activar y entrar' : 'Entrar'}
        disabled={codigo.length !== 6 || ocupado || (configurando && !alta)}
        onPress={() => void verificar()}
        style={styles.boton}
      />
      <Btn title="Salir" kind="outline" onPress={onSalir} style={styles.boton} />
      <Txt variant="small" style={styles.centro}>
        Si perdiste o cambiaste el teléfono, pídele a otra persona del equipo que reinicie tu segundo factor desde
        Admin → Equipo.
      </Txt>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.crema },
  content: { alignItems: 'center', gap: 16, padding: screenPadding, maxWidth: 480, width: '100%', alignSelf: 'center' },
  centro: { textAlign: 'center' },
  qrCaja: {
    alignItems: 'center',
    gap: 10,
    padding: 18,
    borderRadius: radius.card,
    backgroundColor: colors.blanco,
    borderWidth: 1,
    borderColor: colors.borde,
  },
  secreto: { fontFamily: fonts.bold, fontSize: 15, letterSpacing: 1.5, color: colors.marron, textAlign: 'center' },
  codigo: {
    width: 220,
    height: 60,
    textAlign: 'center',
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
    fontFamily: fonts.black,
    fontSize: 30,
    letterSpacing: 8,
    color: colors.marron,
  },
  boton: { width: '100%' },
});
