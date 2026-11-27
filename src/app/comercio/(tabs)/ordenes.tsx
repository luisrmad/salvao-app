import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ChevronRight, Hash } from 'lucide-react-native';
import { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OrdenComercio, plantillasIniciales } from '@/comercio-data';
import { useComercio } from '@/comercio-state';
import { Contador, Iniciales, Nota } from '@/components/comercio-ui';
import { Pill, scrollDefaults, Txt } from '@/components/ui';
import { usd } from '@/data';
import { colors, fonts, radius, screenPadding } from '@/theme';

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

function detalle(orden: OrdenComercio) {
  return `#SLV-${orden.codigo} · ${orden.cantidad} ${orden.cantidad === 1 ? 'caja' : 'cajas'} · ${orden.metodo}`;
}

function FilaOrden({
  orden,
  derecha,
  linea,
  estilo,
  onPress,
}: {
  orden: OrdenComercio;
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
        <Txt variant="muted">{linea ?? `Llega a las ${orden.llega}`}</Txt>
      </View>
      {derecha}
    </Pressable>
  );
}

export default function Ordenes() {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { ordenes, reportes } = useComercio();

  const pendientesReporte = reportes.filter((reporte) => !reporte.resuelto);
  const porConfirmar = ordenes.filter((orden) => orden.estado === 'por-confirmar');
  const pagadas = ordenes.filter((orden) => orden.estado === 'pagada');
  const entregadas = ordenes.filter((orden) => orden.estado === 'entregada');
  const rechazadas = ordenes.filter((orden) => orden.estado === 'rechazada');
  const cierre = plantillasIniciales[0].fin;

  return (
    <ScrollView {...scrollDefaults} contentContainerStyle={styles.content}>
      {focused ? <StatusBar style="light" /> : null}
      <View style={[styles.hero, { paddingTop: insets.top + 12 }]}>
        <View style={styles.heroRow}>
          <Txt style={styles.titulo}>Órdenes de hoy</Txt>
          <Txt color={colors.cremaOscura}>
            Retiro {plantillasIniciales[0].inicio.replace(' PM', '')} – {cierre}
          </Txt>
        </View>
        <Pressable style={styles.validar} onPress={() => router.push('/comercio/codigo')}>
          <View style={styles.validarIcono}>
            <Hash size={30} color={colors.mango} />
          </View>
          <View style={styles.flex}>
            <Txt variant="h2">Validar entrega</Txt>
            <Txt>Escribe los 4 números del ticket del cliente</Txt>
          </View>
        </Pressable>
      </View>

      <View style={styles.body}>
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
                    #SLV-{reporte.codigo} · {reporte.motivo}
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
                key={orden.codigo}
                orden={orden}
                estilo={styles.ordenPago}
                onPress={() => router.push({ pathname: '/comercio/pago/[codigo]', params: { codigo: orden.codigo } })}
                derecha={
                  <View style={styles.derecha}>
                    <Txt variant="h2" style={styles.monto}>
                      {usd(orden.total)}
                    </Txt>
                    <View style={styles.accion}>
                      <Txt variant="link">Revisar</Txt>
                      <ChevronRight size={14} color={colors.rojoPrecio} />
                    </View>
                  </View>
                }
              />
            ))
          )}
          <Txt variant="muted">Revisa tu banco y confirma. El cliente ve su ticket cuando lo apruebas.</Txt>
        </Seccion>

        <Seccion titulo="Pagadas · por entregar" n={pagadas.length} color={colors.verde} fondo={colors.verdeClaro}>
          {pagadas.length === 0 ? <Txt variant="muted">No hay cajas esperando retiro.</Txt> : null}
          {pagadas.map((orden) => (
            <FilaOrden
              key={orden.codigo}
              orden={orden}
              derecha={
                <Pill background={colors.verdeClaro} color={colors.verde}>
                  Pagado
                </Pill>
              }
            />
          ))}
        </Seccion>

        <Seccion titulo="Entregadas" n={entregadas.length}>
          {entregadas.map((orden) => (
            <FilaOrden
              key={orden.codigo}
              orden={orden}
              estilo={styles.ordenEntregada}
              linea={`Entregada a las ${orden.entregadaA}`}
              derecha={<Pill background={colors.arena}>Entregada</Pill>}
            />
          ))}
        </Seccion>

        {rechazadas.length > 0 ? (
          <Seccion titulo="Pago no encontrado" n={rechazadas.length}>
            {rechazadas.map((orden) => (
              <FilaOrden
                key={orden.codigo}
                orden={orden}
                estilo={styles.ordenEntregada}
                linea="Le pedimos al cliente revisar su comprobante"
                derecha={<Pill background={colors.rosa} color={colors.rojoPrecio}>En revisión</Pill>}
              />
            ))}
          </Seccion>
        ) : null}

        <Nota>
          Si un cliente no llega antes de las {cierre}, la caja queda como{' '}
          <Txt variant="bodyBold">no retirada</Txt>. Como ya te pagó, puedes guardarla hasta mañana o donarla.
        </Nota>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingBottom: 24 },
  hero: { backgroundColor: colors.marron, paddingHorizontal: screenPadding, paddingBottom: 20, gap: 16 },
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
