import { router } from 'expo-router';
import { Delete } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { anchoPanel, VolverHeader } from '@/components/comercio-ui';
import { useAccionOrden, useValidarCodigo } from '@/lib/comercio';
import { mensajeDeError } from '@/lib/supabase';
import { Txt } from '@/components/ui';
import { colors, fonts, radius, screenPadding } from '@/theme';

const teclas = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'borrar'];

// K05 · El cliente dice sus 4 números y el local los escribe aquí para entregar.
export default function ValidarCodigo() {
  const insets = useSafeAreaInsets();
  const validarCodigo = useValidarCodigo();
  const entregar = useAccionOrden('entregar');
  const [digitos, setDigitos] = useState('');
  const [error, setError] = useState<string | null>(null);
  const completo = digitos.length === 4;
  const ocupado = validarCodigo.isPending || entregar.isPending;

  const tocar = (tecla: string) => {
    setError(null);
    if (tecla === 'borrar') setDigitos((actual) => actual.slice(0, -1));
    else if (tecla) setDigitos((actual) => (actual.length < 4 ? actual + tecla : actual));
  };

  const validar = async () => {
    if (!completo || ocupado) return;
    try {
      const r = await validarCodigo.mutateAsync(digitos);
      if (r.resultado === 'ok') {
        await entregar.mutateAsync(r.orden.id);
        router.replace({ pathname: '/comercio/entrega/[id]', params: { id: r.orden.id } });
      } else if (r.resultado === 'usada') {
        router.replace({ pathname: '/comercio/ticket-usado/[id]', params: { id: r.orden.id } });
      } else if (r.resultado === 'bloqueado') {
        setError(`Demasiados códigos equivocados. Por seguridad, espera ${r.minutos} minutos e inténtalo de nuevo.`);
      } else if (r.resultado === 'no_existe') {
        setDigitos('');
        setError(
          `No hay ninguna caja pagada con ese código en tu local.${r.quedan != null && r.quedan <= 2 ? ` Te quedan ${Math.max(r.quedan, 0)} intentos.` : ''}`
        );
      }
    } catch (e) {
      setError(mensajeDeError(e));
    }
  };

  // En la computadora también se puede escribir con el teclado.
  const validarRef = useRef(validar);
  useEffect(() => {
    validarRef.current = validar;
  });
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const alTeclear = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) tocar(e.key);
      else if (e.key === 'Backspace') tocar('borrar');
      else if (e.key === 'Enter') void validarRef.current();
    };
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, []);

  return (
    <View style={[styles.screen, { paddingBottom: Math.max(insets.bottom, 16) }]}>
      <VolverHeader titulo="Validar con código" />
      <View style={[styles.body, anchoPanel]}>
        <Txt variant="display" style={styles.centro}>
          Escribe los 4 números
        </Txt>
        <Txt variant="muted" style={styles.centro}>
          El cliente los ve en su app, en el ticket de su caja.{'\n'}Solo sirven los códigos de cajas pagadas en tu
          local.
        </Txt>

        <View style={styles.casillas}>
          {[0, 1, 2, 3].map((i) => {
            const actual = i === digitos.length - 1 || (digitos.length === 0 && i === 0);
            const vacia = i >= digitos.length;
            return (
              <View
                key={i}
                style={[styles.casilla, vacia && styles.casillaVacia, actual && !vacia && styles.casillaActual]}>
                <Txt style={styles.digito}>{digitos[i] ?? ''}</Txt>
              </View>
            );
          })}
        </View>

        {error ? (
          <View style={styles.error}>
            <Txt color={colors.rojoPrecio} style={styles.centro}>
              {error}
            </Txt>
          </View>
        ) : null}
      </View>

      <View style={[styles.abajo, anchoPanel, { maxWidth: 520 }]}>
        <Pressable
          disabled={!completo || ocupado}
          onPress={() => void validar()}
          style={[styles.validar, completo ? styles.validarActivo : null]}>
          <Txt variant="h2" color={completo ? colors.blanco : colors.marronSuave}>
            {ocupado ? 'Validando…' : 'Validar entrega'}
          </Txt>
        </Pressable>
        <View style={styles.teclado}>
          {teclas.map((tecla, index) =>
            tecla === '' ? (
              <View key={index} style={styles.teclaVacia} />
            ) : (
              <Pressable
                key={index}
                accessibilityLabel={tecla === 'borrar' ? 'Borrar' : tecla}
                onPress={() => tocar(tecla)}
                style={({ pressed }) => [
                  styles.tecla,
                  tecla === 'borrar' && styles.teclaBorrar,
                  pressed && { opacity: 0.6 },
                ]}>
                {tecla === 'borrar' ? (
                  <Delete size={26} color={colors.marron} />
                ) : (
                  <Txt style={styles.teclaTexto}>{tecla}</Txt>
                )}
              </Pressable>
            )
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.crema },
  body: { flex: 1, paddingHorizontal: screenPadding, paddingTop: 12, gap: 10 },
  centro: { textAlign: 'center' },
  casillas: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 18 },
  casilla: {
    width: 58,
    height: 66,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
    alignItems: 'center',
    justifyContent: 'center',
  },
  casillaVacia: { backgroundColor: 'transparent', borderStyle: 'dashed' },
  casillaActual: { borderColor: colors.coral },
  digito: { fontFamily: fonts.black, fontSize: 30, lineHeight: 36, color: colors.marron },
  error: { padding: 12, borderRadius: radius.card, backgroundColor: colors.rosa, marginTop: 8 },
  abajo: { paddingHorizontal: screenPadding, gap: 12 },
  validar: {
    minHeight: 54,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E8DACC',
  },
  validarActivo: { backgroundColor: colors.coral },
  teclado: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    padding: 10,
    borderRadius: radius.card,
    backgroundColor: colors.arena,
  },
  tecla: {
    width: '31.5%',
    height: 54,
    borderRadius: 12,
    backgroundColor: colors.blanco,
    alignItems: 'center',
    justifyContent: 'center',
  },
  teclaBorrar: { backgroundColor: 'transparent' },
  teclaVacia: { width: '31.5%', height: 54 },
  teclaTexto: { fontFamily: fonts.bold, fontSize: 24, lineHeight: 30, color: colors.marron },
});
