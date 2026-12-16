import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { Clock, Landmark, LucideIcon, Smartphone, Store } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Cargando, ErrorCarga } from '@/components/estado';
import { PasoHeader } from '@/components/paso-header';
import { BottomBar, Btn, Card, scrollDefaults, Txt } from '@/components/ui';
import { formatoBs, textoTasa, usd } from '@/data';
import { useCatalogo } from '@/lib/catalogo';
import { MetodoPago, useCancelarApartado, useDatosPago, useOrden, useReportarPago } from '@/lib/ordenes';
import { mensajeDeError } from '@/lib/supabase';
import { colors, fonts, radius, screenPadding } from '@/theme';

const metodos: { id: MetodoPago; nombre: string; icon: LucideIcon }[] = [
  { id: 'pago_movil', nombre: 'Pago Móvil', icon: Smartphone },
  { id: 'zelle', nombre: 'Zelle', icon: Landmark },
];

function Dato({ label, valor }: { label: string; valor: string }) {
  return (
    <View style={styles.dato}>
      <View style={styles.flex}>
        <Txt variant="small">{label}</Txt>
        <Txt variant="h3">{valor}</Txt>
      </View>
      <CopiarBtn valor={valor} />
    </View>
  );
}

function CopiarBtn({ valor }: { valor: string }) {
  const [copiado, setCopiado] = useState(false);

  const copiar = async () => {
    await Clipboard.setStringAsync(valor);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1500);
  };

  return (
    <Pressable style={styles.copiar} onPress={copiar}>
      <Txt variant="h3" style={styles.copiarText}>
        {copiado ? 'Copiado' : 'Copiar'}
      </Txt>
    </Pressable>
  );
}

function useSegundosRestantes(hasta: string | undefined) {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return hasta ? Math.max(Math.floor((new Date(hasta).getTime() - ahora) / 1000), 0) : 0;
}

export default function Pagar() {
  const { orden: ordenId } = useLocalSearchParams<{ orden: string }>();
  const { orden, isLoading, error, refetch } = useOrden(ordenId);
  const { getLocal } = useCatalogo();
  const datos = useDatosPago(ordenId, orden?.estado === 'apartada' || orden?.estado === 'rechazada');
  const reportar = useReportarPago();
  const cancelar = useCancelarApartado();

  const [metodoElegido, setMetodo] = useState<MetodoPago>('pago_movil');
  const [referencia, setReferencia] = useState('');
  const segundos = useSegundosRestantes(orden?.apartada_hasta);

  // Si el local ya vio el pago (o la orden cambió de estado), esta pantalla ya no aplica.
  useEffect(() => {
    if (orden && orden.estado !== 'apartada' && orden.estado !== 'rechazada') {
      router.replace({ pathname: '/verificando', params: { orden: orden.id } });
    }
  }, [orden]);

  if (isLoading) return <Cargando />;
  if (error) return <ErrorCarga error={error} reintentar={refetch} />;
  if (!orden) return <ErrorCarga error={new Error('No encontramos esta reserva.')} reintentar={refetch} />;

  const local = getLocal(orden.local_id);
  const nombreLocal = local?.nombre ?? 'el local';
  const vencido = segundos <= 0;
  const pm = datos.data?.pago_movil;
  const zelle = datos.data?.zelle;
  // Solo se muestran los métodos que el local configuró (Pago Móvil siempre; Zelle si lo tiene).
  const disponibles = datos.data ? metodos.filter(({ id }) => (id === 'pago_movil' ? !!pm : !!zelle)) : [];
  const metodo: MetodoPago = disponibles.some(({ id }) => id === metodoElegido)
    ? metodoElegido
    : (disponibles[0]?.id ?? metodoElegido);
  const enBs = metodo === 'pago_movil';
  const montoTexto = enBs ? formatoBs(orden.total_bs) : usd(orden.total);
  const reloj = `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`;
  const tasa = { valor: orden.tasa_bcv, fecha: orden.tasa_fecha };

  const filas: { label: string; valor: string }[] = [];
  if (enBs && pm) {
    if (pm.banco) filas.push({ label: 'Banco', valor: pm.banco });
    filas.push({ label: 'Teléfono', valor: pm.telefono });
    if (pm.rif) filas.push({ label: 'RIF / Cédula', valor: pm.rif });
    if (pm.titular) filas.push({ label: 'Titular', valor: pm.titular });
  }
  if (!enBs && zelle) {
    filas.push({ label: 'Correo', valor: zelle.correo });
    if (zelle.titular) filas.push({ label: 'Titular', valor: zelle.titular });
  }
  const metodoDisponible = enBs ? !!pm : !!zelle;

  const enviar = async () => {
    try {
      await reportar.mutateAsync({ orden: orden.id, metodo, referencia });
      router.replace({ pathname: '/verificando', params: { orden: orden.id } });
    } catch (e) {
      Alert.alert('No pudimos enviar tu referencia', mensajeDeError(e));
    }
  };

  const soltar = () => {
    Alert.alert('¿Soltar esta caja?', 'Otra persona podrá apartarla. Si ya pagaste, no la sueltes: envía la referencia.', [
      { text: 'Seguir', style: 'cancel' },
      {
        text: 'Soltar caja',
        style: 'destructive',
        onPress: async () => {
          try {
            await cancelar.mutateAsync(orden.id);
            router.dismissAll();
          } catch (e) {
            Alert.alert('No pudimos soltar la caja', mensajeDeError(e));
          }
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <PasoHeader
        paso={2}
        titulo="Paga al local"
        right={
          <View style={styles.reloj}>
            <Clock size={15} color={colors.rojoPrecio} />
            <Txt variant="h3" color={colors.rojoPrecio} style={styles.relojText}>
              {reloj}
            </Txt>
          </View>
        }
      />
      <ScrollView {...scrollDefaults} contentContainerStyle={styles.content}>
        {orden.estado === 'rechazada' ? (
          <View style={styles.rechazo}>
            <Txt variant="h3" color={colors.rojoPrecio}>
              {nombreLocal} no encontró tu pago
            </Txt>
            <Txt variant="muted">
              Tu caja sigue apartada por <Txt variant="bodyBold">{reloj}</Txt>. Revisa estos datos y vuelve a enviar la
              referencia:
            </Txt>
            {[
              `Que el monto sea exacto: ${montoTexto}${enBs ? ', con los céntimos' : ''}.`,
              enBs && pm
                ? `Que lo enviaste al teléfono ${pm.telefono}${pm.banco ? ` de ${pm.banco}` : ''}.`
                : zelle
                  ? `Que lo enviaste al correo ${zelle.correo}.`
                  : 'Que lo enviaste a los datos del local que ves abajo.',
              'Que los 4 dígitos de la referencia sean los de tu comprobante.',
            ].map((texto, i) => (
              <View key={i} style={styles.revisa}>
                <View style={styles.revisaNumero}>
                  <Txt variant="small" color={colors.blanco} style={styles.revisaNumeroTexto}>
                    {i + 1}
                  </Txt>
                </View>
                <Txt style={styles.flex}>{texto}</Txt>
              </View>
            ))}
          </View>
        ) : null}

        {vencido ? (
          <View style={styles.rechazo}>
            <Txt variant="h3" color={colors.rojoPrecio}>
              Se acabó el tiempo
            </Txt>
            <Txt variant="muted">La caja se liberó para que otra persona la pueda rescatar.</Txt>
          </View>
        ) : null}

        <View style={styles.aviso}>
          <Store size={22} color={colors.mango} />
          <Txt color={colors.blanco} style={styles.flex}>
            Le compras y le pagas directo a{' '}
            <Txt variant="bodyBold" color={colors.blanco}>
              {nombreLocal}
            </Txt>
            . Salvao solo conecta y no recibe tu dinero.
          </Txt>
        </View>

        <Txt variant="h3">{disponibles.length > 1 ? '¿Cómo vas a pagar?' : 'Vas a pagar por'}</Txt>
        <View style={styles.metodos}>
          {disponibles.map(({ id, nombre, icon: Icon }) => (
            <Pressable
              key={id}
              onPress={() => setMetodo(id)}
              style={[styles.metodo, metodo === id && styles.metodoActivo]}>
              <Icon size={22} color={metodo === id ? colors.coral : colors.marron} />
              <Txt variant="h3" style={styles.metodoText}>
                {nombre}
              </Txt>
            </Pressable>
          ))}
        </View>

        <Card style={styles.pago}>
          <View style={styles.dato}>
            <View style={styles.flex}>
              <Txt variant="small">Monto exacto a transferir</Txt>
              <Txt style={styles.monto}>{montoTexto}</Txt>
              {enBs ? (
                <Txt variant="small">
                  {usd(orden.total)} · {textoTasa(tasa)}
                </Txt>
              ) : null}
              {orden.credito_usado > 0 ? (
                <Txt variant="small" color={colors.verde}>
                  Incluye {usd(orden.credito_usado)} de tu crédito por panas.
                </Txt>
              ) : null}
            </View>
            <CopiarBtn valor={enBs ? orden.total_bs.toFixed(2).replace('.', ',') : orden.total.toFixed(2)} />
          </View>
          {enBs ? (
            <View style={styles.nota}>
              <Txt variant="muted">Paga el monto exacto, con los céntimos, para que el local identifique tu pago rápido.</Txt>
            </View>
          ) : null}
          {datos.isLoading ? <Txt variant="muted">Cargando datos de pago…</Txt> : null}
          {!datos.isLoading && !metodoDisponible ? (
            <Txt variant="muted">
              {nombreLocal} todavía no tiene sus datos de pago. Suelta la caja o escríbenos si ya pagaste.
            </Txt>
          ) : null}
          {filas.map((dato) => (
            <Dato key={dato.label} {...dato} />
          ))}
        </Card>

        <Txt variant="h3">Últimos 4 dígitos de la referencia<Txt variant="h3" color={colors.rojoPrecio}>{' *'}</Txt></Txt>
        <TextInput
          value={referencia}
          onChangeText={(texto) => setReferencia(texto.replace(/\D/g, '').slice(0, 4))}
          placeholder="Ej. 8492"
          placeholderTextColor={colors.marronSuave}
          keyboardType="number-pad"
          maxLength={4}
          style={styles.referencia}
        />

        {orden.estado === 'apartada' && !vencido ? (
          <Pressable onPress={soltar} style={styles.soltar}>
            <Txt variant="muted">No voy a pagar, soltar la caja</Txt>
          </Pressable>
        ) : null}
      </ScrollView>

      <BottomBar>
        <View style={styles.total}>
          <Txt variant="muted">Total a pagar al local</Txt>
          <Txt variant="h2">{montoTexto}</Txt>
        </View>
        {vencido ? (
          <Btn title="Volver al inicio" onPress={() => (router.canDismiss() ? router.dismissAll() : router.replace('/'))} />
        ) : (
          <Btn
            title={reportar.isPending ? 'Enviando…' : 'Ya pagué, enviar referencia'}
            disabled={referencia.length < 4 || !metodoDisponible || reportar.isPending}
            onPress={enviar}
          />
        )}
      </BottomBar>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  revisa: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  revisaNumero: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.marron,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  revisaNumeroTexto: { fontFamily: fonts.bold },
  screen: { flex: 1, backgroundColor: colors.crema },
  flex: { flex: 1 },
  content: { paddingHorizontal: screenPadding, paddingBottom: 24, gap: 12 },
  reloj: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.rosa,
  },
  relojText: { fontSize: 14 },
  aviso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: radius.card,
    backgroundColor: colors.marron,
  },
  metodos: { flexDirection: 'row', gap: 8 },
  metodo: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
  },
  metodoActivo: { borderWidth: 2, borderColor: colors.coral, backgroundColor: '#FFF4F2' },
  metodoText: { fontSize: 13 },
  pago: { gap: 14 },
  dato: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  monto: { fontFamily: fonts.bold, letterSpacing: -0.6, fontSize: 28, lineHeight: 36, color: colors.rojoPrecio },
  nota: { padding: 12, borderRadius: 12, backgroundColor: colors.cremaOscura },
  copiar: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.crema,
  },
  copiarText: { fontSize: 13 },
  referencia: {
    height: 54,
    paddingHorizontal: 16,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
    fontFamily: fonts.bold,
    fontSize: 18,
    letterSpacing: 3,
    color: colors.marron,
  },
  rechazo: { gap: 4, padding: 14, borderRadius: radius.card, backgroundColor: colors.rosa },
  soltar: { alignSelf: 'center', padding: 10 },
  total: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
});
