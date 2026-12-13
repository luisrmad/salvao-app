import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ChevronRight, Hash } from 'lucide-react-native';
import { ReactNode } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useEsEscritorio } from '@/components/comercio-tab-bar';
import { anchoPanel, Contador, Iniciales, Nota } from '@/components/comercio-ui';
import { Cargando, ErrorCarga } from '@/components/estado';
import { Pill, scrollDefaults, Txt } from '@/components/ui';
import { fechaCaracas, formatoBs, horaCaracas, usd } from '@/data';
import { OrdenLocal, useOrdenesLocal, useReportesDelLocal } from '@/lib/comercio';
import { NOMBRE_METODO } from '@/lib/ordenes';
import { colors, fonts, radius, screenPadding } from '@/theme';

const MOTIVOS: Record<string, string> = {
  danada: 'Comida en mal estado',
  vencida: 'Productos vencidos',
  no_entregada: 'No le entregaron la caja',
  incompleta: 'Caja incompleta',
  otro: 'Otro problema',
};

function Seccion({
  titulo,
  n,
  color,
  fondo,
  children,
}: {
  titulo: string;
  n: number;
  color?: string;
  fondo?: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.seccion}>
      <View style={styles.seccionHeader}>
        <Txt variant="h3" style={styles.seccionTitulo}>
          {titulo}
        </Txt>
        <Contador n={n} color={color} background={fondo} />
      </View>
      {children}
    </View>
  );
}

function detalle(orden: OrdenLocal) {
  const metodo = orden.metodo ? ` · ${NOMBRE_METODO[orden.metodo]}` : '';
  return `#${orden.numero} · ${orden.cantidad} × ${orden.caja}${metodo}`;
}

function FilaOrden({
  orden,
  derecha,
  linea,
  estilo,
  onPress,
}: {
  orden: OrdenLocal;
  derecha: ReactNode;
  linea?: string;
  estilo?: object;
  onPress?: () => void;
}) {
  return (
    <Pressable disabled={!onPress} onPress={onPress} style={[styles.orden, estilo]}>
      <Iniciales nombre={orden.cliente} />
      <View style={styles.flex}>
        <Txt variant="h3">{orden.cliente}</Txt>
        <Txt variant="muted">{detalle(orden)}</Txt>
        <Txt variant="muted">
          {linea ?? `Retira ${diaDe(orden.retiro_inicio)} de ${horaCaracas(orden.retiro_inicio)} a ${horaCaracas(orden.retiro_fin)}`}
        </Txt>
      </View>
      {derecha}
    </Pressable>
  );
}

function diaDe(iso: string) {
  return fechaCaracas(new Date(iso)) === fechaCaracas() ? 'hoy' : 'mañana';
}

// K04 · Órdenes del día, en tiempo real.
export default function Ordenes() {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const escritorio = useEsEscritorio();
  const { data, isLoading, error, refetch } = useOrdenesLocal();
  const { data: reportes } = useReportesDelLocal();

  if (isLoading) return <Cargando />;
  if (error) return <ErrorCarga error={error} reintentar={() => void refetch()} />;

  const ordenes = data ?? [];
  const hoy = fechaCaracas();
  const pendientesReporte = (reportes ?? []).filter((r) => r.estado === 'abierto');
  const porConfirmar = ordenes
    .filter((o) => o.estado === 'por_confirmar')
    .sort((a, b) => (a.pago_reportado_en ?? '').localeCompare(b.pago_reportado_en ?? ''));
  const apartadas = ordenes.filter((o) => o.estado === 'apartada');
  const pagadas = ordenes
    .filter((o) => o.estado === 'pagada')
    .sort((a, b) => a.retiro_inicio.localeCompare(b.retiro_inicio));
  const entregadas = ordenes.filter((o) => o.estado === 'entregada' && o.entregada_en && fechaCaracas(new Date(o.entregada_en)) === hoy);
  const rechazadas = ordenes.filter((o) => o.estado === 'rechazada');

  return (
    <ScrollView
      {...scrollDefaults}
      refreshControl={<RefreshControl refreshing={false} onRefresh={() => void refetch()} />}
      contentContainerStyle={styles.content}>
      {focused ? <StatusBar style="light" /> : null}
      <View style={[styles.hero, { paddingTop: insets.top + 12 }]}>
        <View style={[styles.heroInterno, anchoPanel]}>
          <View style={styles.heroRow}>
            <Txt style={styles.titulo}>Órdenes de hoy</Txt>
            {apartadas.length > 0 ? (
              <Txt color={colors.cremaOscura}>
                {apartadas.length} {apartadas.length === 1 ? 'cliente está pagando' : 'clientes están pagando'}
              </Txt>
            ) : null}
          </View>
          <Pressable style={styles.validar} onPress={() => router.push('/comercio/codigo')}>
            <View style={styles.validarIcono}>
              <Hash size={30} color={colors.mango} />
            </View>
            <View style={styles.flex}>
              <Txt variant="h2">Validar entrega</Txt>
              <Txt>Escribe los 4 números que te dice el cliente</Txt>
            </View>
          </Pressable>
        </View>
      </View>

      <View style={[styles.body, anchoPanel, escritorio && styles.bodyEscritorio]}>
        {pendientesReporte.length > 0 ? (
          <Seccion titulo="Reportes de clientes" n={pendientesReporte.length} color={colors.rojoPrecio} fondo={colors.rosa}>
            {pendientesReporte.map((reporte) => (
              <Pressable
                key={reporte.id}
                style={[styles.orden, styles.ordenReporte]}
                onPress={() => router.push({ pathname: '/comercio/reporte/[id]', params: { id: reporte.id } })}>
                <Iniciales nombre={reporte.cliente} />
                <View style={styles.flex}>
                  <Txt variant="h3">{reporte.cliente}</Txt>
                  <Txt variant="muted">
                    #{reporte.numero} · {MOTIVOS[reporte.motivo] ?? reporte.motivo}
                  </Txt>
                </View>
                <View style={styles.accion}>
                  <Txt variant="link">Resolver</Txt>
                  <ChevronRight size={14} color={colors.rojoPrecio} />
                </View>
              </Pressable>
            ))}
          </Seccion>
        ) : null}

        <Seccion titulo="Pago por confirmar" n={porConfirmar.length} fondo={colors.mango}>
          {porConfirmar.length === 0 ? (
            <Txt variant="muted">No tienes pagos por revisar.</Txt>
          ) : (
            porConfirmar.map((orden) => (
              <FilaOrden
                key={orden.id}
                orden={orden}
                estilo={styles.ordenPago}
                linea={`Reportó el pago a las ${horaCaracas(orden.pago_reportado_en ?? orden.creado_en)} · ref. ${orden.referencia}`}
                onPress={() => router.push({ pathname: '/comercio/pago/[id]', params: { id: orden.id } })}
                derecha={
                  <View style={styles.derecha}>
                    <Txt variant="h2" style={styles.monto}>
                      {orden.metodo === 'zelle' ? usd(orden.total) : formatoBs(orden.total_bs)}
                    </Txt>
                    <Txt variant="small">{orden.metodo === 'zelle' ? formatoBs(orden.total_bs) : usd(orden.total)}</Txt>
                    <View style={styles.accion}>
                      <Txt variant="link">Revisar</Txt>
                      <ChevronRight size={14} color={colors.rojoPrecio} />
                    </View>
                  </View>
                }
              />
            ))
          )}
          <Txt variant="muted">Revisa tu banco y confirma. El cliente recibe su código de retiro cuando lo apruebas.</Txt>
        </Seccion>

        <Seccion titulo="Pagadas · por entregar" n={pagadas.length} color={colors.verde} fondo={colors.verdeClaro}>
          {pagadas.length === 0 ? <Txt variant="muted">No hay cajas esperando retiro.</Txt> : null}
          {pagadas.map((orden) => (
            <FilaOrden
              key={orden.id}
              orden={orden}
              derecha={
                <Pill background={colors.verdeClaro} color={colors.verde}>
                  Pagado
                </Pill>
              }
            />
          ))}
        </Seccion>

        {rechazadas.length > 0 ? (
          <Seccion titulo="Pago no encontrado" n={rechazadas.length}>
            {rechazadas.map((orden) => (
              <FilaOrden
                key={orden.id}
                orden={orden}
                estilo={styles.ordenEntregada}
                linea={`El cliente tiene hasta las ${horaCaracas(orden.apartada_hasta)} para corregir la referencia`}
                derecha={
                  <Pill background={colors.rosa} color={colors.rojoPrecio}>
                    En revisión
                  </Pill>
                }
              />
            ))}
          </Seccion>
        ) : null}

        <Seccion titulo="Entregadas hoy" n={entregadas.length}>
          {entregadas.length === 0 ? <Txt variant="muted">Todavía no has entregado cajas hoy.</Txt> : null}
          {entregadas.map((orden) => (
            <FilaOrden
              key={orden.id}
              orden={orden}
              estilo={styles.ordenEntregada}
              linea={`Entregada a las ${horaCaracas(orden.entregada_en!)}`}
              derecha={<Pill background={colors.arena}>Entregada</Pill>}
            />
          ))}
        </Seccion>

        <Nota>
          Si un cliente no llega antes de que termine el horario de retiro, la caja queda como{' '}
          <Txt variant="bodyBold">no retirada</Txt>. Como ya te pagó, puedes guardarla hasta mañana o donarla.
        </Nota>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingBottom: 24 },
  hero: { backgroundColor: colors.marron, paddingHorizontal: screenPadding, paddingBottom: 20 },
  heroInterno: { gap: 16 },
  bodyEscritorio: { paddingHorizontal: 32 },
  heroRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  titulo: { fontFamily: fonts.black, fontSize: 27, lineHeight: 33, color: colors.blanco },
  validar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: radius.card,
    backgroundColor: colors.mango,
  },
  validarIcono: {
    width: 60,
    height: 60,
    borderRadius: 14,
    backgroundColor: colors.marron,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { paddingHorizontal: screenPadding, paddingTop: 22, gap: 22 },
  seccion: { gap: 10 },
  seccionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  seccionTitulo: { fontSize: 17, lineHeight: 22 },
  orden: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
  },
  ordenReporte: { borderWidth: 2, borderColor: '#F4C4C4' },
  ordenPago: { borderWidth: 2, borderColor: colors.mango },
  ordenEntregada: { backgroundColor: 'transparent', borderStyle: 'dashed' },
  derecha: { alignItems: 'flex-end', gap: 2 },
  monto: { fontFamily: fonts.black },
  accion: { flexDirection: 'row', alignItems: 'center' },
});
