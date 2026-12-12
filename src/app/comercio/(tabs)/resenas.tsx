import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { anchoPanel, Estrellas, Iniciales } from '@/components/comercio-ui';
import { Cargando } from '@/components/estado';
import { ResenaLocal, useReportarResena, useResenasDelLocal, useResponderResena } from '@/lib/comercio';
import { avisar, confirmar } from '@/lib/dialogo';
import { mensajeDeError } from '@/lib/supabase';
import { Btn, scrollDefaults, Txt } from '@/components/ui';
import { colors, fonts, radius, screenPadding } from '@/theme';

type Filtro = 'todas' | 'sin-responder' | 'bajas';

function cuando(iso: string) {
  const dias = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (dias <= 0) return 'Hoy';
  if (dias === 1) return 'Ayer';
  if (dias < 30) return `Hace ${dias} días`;
  return new Date(iso).toLocaleDateString('es-VE', { day: 'numeric', month: 'short', timeZone: 'America/Caracas' });
}

function Tarjeta({ resena }: { resena: ResenaLocal }) {
  const responder = useResponderResena();
  const reportarResena = useReportarResena();
  const [escribiendo, setEscribiendo] = useState(false);
  const [texto, setTexto] = useState('');
  const pendiente = !resena.respuesta;

  const enviar = async () => {
    if (texto.trim().length === 0) return;
    try {
      await responder.mutateAsync({ resena: resena.id, texto: texto.trim() });
      setEscribiendo(false);
      setTexto('');
    } catch (e) {
      avisar('No pudimos enviar tu respuesta', mensajeDeError(e));
    }
  };

  const reportar = async () => {
    if (resena.reportada) return;
    const ok = await confirmar(
      'Reportar reseña',
      `¿La reseña de ${resena.autor} es ofensiva o falsa? El equipo de Salvao la revisará.`,
      'Reportar',
      true
    );
    if (!ok) return;
    try {
      await reportarResena.mutateAsync(resena.id);
      avisar('Gracias', 'Revisaremos la reseña.');
    } catch (e) {
      avisar('No pudimos reportarla', mensajeDeError(e));
    }
  };

  return (
    <View style={[styles.tarjeta, pendiente && styles.tarjetaPendiente]}>
      <View style={styles.tarjetaHeader}>
        <Iniciales nombre={resena.autor} />
        <View style={styles.flex}>
          <Txt variant="h3">{resena.autor}</Txt>
          <Txt variant="muted">{cuando(resena.creado_en)}</Txt>
        </View>
        <Estrellas n={resena.estrellas} />
      </View>
      {resena.texto ? <Txt style={styles.texto}>{resena.texto}</Txt> : null}
      {resena.respuesta ? (
        <View style={styles.respuesta}>
          <Txt variant="bodyBold">Tu respuesta</Txt>
          <Txt>{resena.respuesta}</Txt>
        </View>
      ) : escribiendo ? (
        <View style={styles.gap}>
          <TextInput
            value={texto}
            onChangeText={setTexto}
            autoFocus
            multiline
            maxLength={500}
            placeholder={`Escríbele a ${resena.autor.split(' ')[0]}…`}
            placeholderTextColor={colors.marronSuave}
            style={styles.input}
          />
          <View style={styles.botones}>
            <Btn title="Cancelar" kind="outline" style={styles.flex} onPress={() => setEscribiendo(false)} />
            <Btn
              title={responder.isPending ? 'Enviando…' : 'Enviar'}
              style={styles.flex}
              disabled={texto.trim().length === 0 || responder.isPending}
              onPress={() => void enviar()}
            />
          </View>
        </View>
      ) : (
        <Pressable style={styles.responder} onPress={() => setEscribiendo(true)}>
          <Txt variant="h3" color={colors.blanco}>
            Responder
          </Txt>
        </Pressable>
      )}
      <Pressable hitSlop={8} onPress={() => void reportar()} style={styles.reportar}>
        <Txt variant="small">{resena.reportada ? 'Reportada: en revisión' : 'Reportar reseña'}</Txt>
      </Pressable>
    </View>
  );
}

export default function Resenas() {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { data, isLoading } = useResenasDelLocal();
  const [filtro, setFiltro] = useState<Filtro>('todas');

  if (isLoading) return <Cargando />;

  const resenas = (data ?? []).filter((r) => !r.oculta);
  const distribucion: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  resenas.forEach((resena) => {
    distribucion[resena.estrellas] += 1;
  });
  const total = resenas.length;
  const promedio = total ? resenas.reduce((suma, r) => suma + r.estrellas, 0) / total : 0;
  const maximo = Math.max(1, ...Object.values(distribucion));
  const sinResponder = resenas.filter((resena) => !resena.respuesta).length;

  const visibles = resenas.filter((resena) => {
    if (filtro === 'sin-responder') return !resena.respuesta;
    if (filtro === 'bajas') return resena.estrellas <= 3;
    return true;
  });

  const filtros: { valor: Filtro; label: string }[] = [
    { valor: 'todas', label: 'Todas' },
    { valor: 'sin-responder', label: `Sin responder · ${sinResponder}` },
    { valor: 'bajas', label: '1–3 ★' },
  ];

  return (
    <KeyboardAvoidingView style={styles.flex} behavior="padding">
      {focused ? <StatusBar style="light" /> : null}
      <ScrollView {...scrollDefaults} contentContainerStyle={styles.content}>
        <View style={[styles.hero, { paddingTop: insets.top + 12 }]}>
          <View style={[styles.heroInterno, anchoPanel]}>
          <Txt style={styles.titulo}>Reseñas</Txt>
          <View style={styles.resumen}>
            <View style={styles.promedio}>
              <Txt style={styles.promedioNumero}>{promedio.toFixed(1)}</Txt>
              <Estrellas n={Math.round(promedio)} size={14} />
              <Txt color={colors.cremaOscura}>
                {total} {total === 1 ? 'reseña' : 'reseñas'}
              </Txt>
            </View>
            <View style={styles.flex}>
              {[5, 4, 3, 2, 1].map((estrellas) => (
                <View key={estrellas} style={styles.distRow}>
                  <Txt color={colors.cremaOscura} style={styles.distLabel}>
                    {estrellas}
                  </Txt>
                  <View style={styles.pista}>
                    <View
                      style={[
                        styles.relleno,
                        { width: `${Math.max(3, Math.round((distribucion[estrellas] / maximo) * 100))}%` },
                        distribucion[estrellas] === 0 && styles.rellenoVacio,
                      ]}
                    />
                  </View>
                  <Txt color={colors.cremaOscura} style={styles.distCuenta}>
                    {distribucion[estrellas]}
                  </Txt>
                </View>
              ))}
            </View>
          </View>
          </View>
        </View>

        <View style={[styles.body, anchoPanel]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtros}>
            {filtros.map((item) => {
              const activo = item.valor === filtro;
              return (
                <Pressable
                  key={item.valor}
                  onPress={() => setFiltro(item.valor)}
                  style={[styles.filtro, activo && styles.filtroActivo]}>
                  <Txt variant="h3" color={activo ? colors.blanco : colors.marron}>
                    {item.label}
                  </Txt>
                </Pressable>
              );
            })}
          </ScrollView>
          {visibles.length === 0 ? (
            <Txt variant="muted">
              {total === 0 ? 'Todavía no tienes reseñas. Aparecen cuando los clientes califican sus cajas.' : 'No hay reseñas en este filtro.'}
            </Txt>
          ) : null}
          {visibles.map((resena) => (
            <Tarjeta key={resena.id} resena={resena} />
          ))}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: 10 },
  content: { paddingBottom: 24 },
  hero: { backgroundColor: colors.marron, paddingHorizontal: screenPadding, paddingBottom: 22 },
  heroInterno: { gap: 12 },
  reportar: { alignSelf: 'flex-end' },
  titulo: { fontFamily: fonts.black, fontSize: 27, lineHeight: 33, color: colors.blanco },
  resumen: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  promedio: { alignItems: 'center', gap: 4 },
  promedioNumero: { fontFamily: fonts.black, fontSize: 48, lineHeight: 54, color: colors.blanco },
  distRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 2 },
  distLabel: { width: 12 },
  distCuenta: { width: 24, textAlign: 'right' },
  pista: { flex: 1, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.18)', overflow: 'hidden' },
  relleno: { height: 8, borderRadius: 4, backgroundColor: colors.mango },
  rellenoVacio: { backgroundColor: 'transparent' },
  body: { paddingHorizontal: screenPadding, paddingTop: 18, gap: 12 },
  filtros: { gap: 8 },
  filtro: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
  },
  filtroActivo: { backgroundColor: colors.marron, borderColor: colors.marron },
  tarjeta: {
    gap: 12,
    padding: 16,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
  },
  tarjetaPendiente: { borderWidth: 2, borderColor: colors.mango },
  tarjetaHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  texto: { fontSize: 15, lineHeight: 22 },
  respuesta: {
    padding: 12,
    borderRadius: 12,
    borderLeftWidth: 3,
    borderLeftColor: colors.marron,
    backgroundColor: colors.crema,
  },
  responder: {
    alignSelf: 'flex-start',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: colors.coral,
  },
  input: {
    minHeight: 80,
    padding: 12,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.borde,
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.marron,
    textAlignVertical: 'top',
  },
  botones: { flexDirection: 'row', gap: 10 },
});
