import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { BottomBar, Btn, NumberBullet, scrollDefaults, Txt } from '@/components/ui';
import { mensajeDeError } from '@/lib/supabase';
import { RIF } from '@/plan';
import { colors, radius, screenPadding } from '@/theme';

// Resumen de términos y privacidad (C29). Texto provisional: lo debe revisar un abogado antes de lanzar.
const TERMINOS = [
  {
    titulo: 'Le compras al local',
    texto:
      'Salvao es una plataforma que conecta. La caja la vende y la prepara el local, que responde por la comida, su estado y sus permisos sanitarios. Le pagas directo al local por Pago Móvil o Zelle; Salvao no recibe tu dinero.',
  },
  {
    titulo: 'Es una caja sorpresa',
    texto:
      'El contenido cambia según los productos que tenga disponibles el local. Puede incluir gluten, lácteos, huevo, frutos secos, maní, soya, pescado, mariscos u otros alérgenos. Si tienes una alergia o intolerancia, te recomendamos no comprar cajas sorpresa.',
  },
  {
    titulo: 'La reserva pagada es final',
    texto:
      'Te apartamos la caja 10 minutos mientras pagas. Una vez pagada no se cancela, y si no la retiras dentro del horario, el local puede disponer de ella. Si tu caja tiene algún problema o no te la entregan, repórtalo en la app dentro de 48 horas: el local te la repone o te devuelve el dinero, y si no se ponen de acuerdo, Salvao media.',
  },
  {
    titulo: 'Reseñas y buen uso',
    texto:
      'Solo califican quienes retiraron su caja. Se eliminan las reseñas ofensivas o falsas, no las negativas legítimas. Salvao puede suspender las cuentas que incumplan estos términos (por ejemplo, comprobantes de pago falsos, insultos o apartar cajas sin pagar una y otra vez); si crees que fue un error, escríbenos a soporte. Para usar Salvao tienes que ser mayor de 18 años.',
  },
  // Si algún día se activa el beneficio por referidos (config.referidos_activos), agregar aquí sus reglas.
];

const PRIVACIDAD = [
  {
    titulo: 'Qué guardamos',
    texto: 'Tu nombre, correo, teléfono (si lo agregas), avatar, tus reservas y reseñas. Nunca datos bancarios ni contraseñas.',
  },
  {
    titulo: 'Qué ve el local',
    texto: 'Tu nombre, tu orden y la referencia del pago, solo para confirmar el pago y entregarte la caja.',
  },
  {
    titulo: 'Tu ubicación',
    texto: 'Solo mientras usas la app, para mostrarte los locales cercanos. No la guardamos en nuestros servidores.',
  },
  {
    titulo: 'Notificaciones y correos',
    texto:
      'Por correo solo te enviamos el código para entrar a tu cuenta. En la sección Avisos de la app te notificamos cuando el local confirma tu pago o no lo encuentra, cuando te pedimos calificar una caja que retiraste y cuando un local que guardaste en favoritos publica cajas nuevas. No compartimos tu correo con nadie.',
  },
  {
    titulo: 'Tus derechos',
    texto:
      'Puedes ver, corregir o borrar tus datos y tu cuenta desde Información de cuenta, o escribiéndonos por la Ayuda de Salvao.',
  },
];

export function Legal({ onAceptar }: { onAceptar?: () => Promise<void> }) {
  const [pestana, setPestana] = useState<'terminos' | 'privacidad'>('terminos');
  const [aceptando, setAceptando] = useState(false);
  const puntos = pestana === 'terminos' ? TERMINOS : PRIVACIDAD;

  const aceptar = async () => {
    if (!onAceptar) return;
    setAceptando(true);
    try {
      await onAceptar();
    } catch (e) {
      Alert.alert('No pudimos guardar tu aceptación', mensajeDeError(e));
    } finally {
      setAceptando(false);
    }
  };

  return (
    <View style={styles.flex}>
      <View style={styles.tabs} accessibilityRole="tablist">
        {(['terminos', 'privacidad'] as const).map((id) => (
          <Pressable
            key={id}
            accessibilityRole="tab"
            accessibilityState={{ selected: pestana === id }}
            onPress={() => setPestana(id)}
            style={[styles.tab, pestana === id && styles.tabActiva]}>
            <Txt variant="h3" color={pestana === id ? colors.blanco : colors.marron}>
              {id === 'terminos' ? 'Términos' : 'Privacidad'}
            </Txt>
          </Pressable>
        ))}
      </View>
      <ScrollView {...scrollDefaults} contentContainerStyle={styles.content}>
        {puntos.map((punto, i) => (
          <View key={punto.titulo} style={styles.punto}>
            <NumberBullet n={i + 1} background={colors.mango} color={colors.marron} />
            <View style={styles.flex}>
              <Txt variant="h3">{punto.titulo}</Txt>
              <Txt>{punto.texto}</Txt>
            </View>
          </View>
        ))}
        {RIF ? (
          <Txt variant="small" style={styles.rif}>
            Salvao · RIF {RIF}
          </Txt>
        ) : null}
      </ScrollView>
      {onAceptar ? (
        <BottomBar>
          <Txt variant="small" style={styles.nota}>
            Al aceptar confirmas que eres mayor de 18 años y que leíste los términos y la política de privacidad.
          </Txt>
          <Btn title={aceptando ? 'Guardando…' : 'Acepto'} disabled={aceptando} onPress={aceptar} />
        </BottomBar>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  tabs: { flexDirection: 'row', gap: 8, paddingHorizontal: screenPadding, marginBottom: 12 },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
  },
  tabActiva: { backgroundColor: colors.marron, borderColor: colors.marron },
  content: { paddingHorizontal: screenPadding, paddingBottom: 24, gap: 16 },
  punto: { flexDirection: 'row', gap: 12 },
  nota: { marginBottom: 10 },
  rif: { marginTop: 8 },
});
