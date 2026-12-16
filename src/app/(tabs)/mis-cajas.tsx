import { router } from 'expo-router';
import { AlertCircle, Check, ChevronRight, Flag, LucideIcon, Mail, MessageCircle, ShoppingBag } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Cargando, ErrorCarga } from '@/components/estado';
import { Btn, scrollDefaults, Txt } from '@/components/ui';
import { formatoBs, horaCaracas, Local, usd } from '@/data';
import { useCatalogo } from '@/lib/catalogo';
import { abrir, abrirCorreo, comoLlegar, escribirAlLocal } from '@/lib/contacto';
import { NOMBRE_METODO, OrdenConCaja, useMisOrdenes, useMisResenas } from '@/lib/ordenes';
import { registrarPush } from '@/lib/push';
import { SOPORTE } from '@/plan';
import { colors, fonts, radius, screenPadding, sombra } from '@/theme';

const ACTIVAS = ['apartada', 'por_confirmar', 'rechazada', 'pagada'] as const;

function Inicial({ local }: { local?: Local }) {
  return (
    <View style={[styles.inicial, { backgroundColor: local?.color ?? colors.arena }]}>
      <Txt variant="h3">{local?.inicial ?? 'S'}</Txt>
    </View>
  );
}

function Cabecera({ orden, local }: { orden: OrdenConCaja; local?: Local }) {
  return (
    <View style={styles.ordenRow}>
      <Inicial local={local} />
      <View style={styles.flex}>
        <Txt variant="h3">{local?.nombre ?? 'Local'}</Txt>
        <Txt variant="muted" numberOfLines={1}>
          {orden.cantidad} × {orden.publicaciones?.nombre ?? 'Caja sorpresa'} · {usd(orden.total)}
        </Txt>
      </View>
    </View>
  );
}

function OrdenPendiente({ orden, local }: { orden: OrdenConCaja; local?: Local }) {
  const rechazada = orden.estado === 'rechazada';
  const porPagar = orden.estado === 'apartada';
  const monto = orden.metodo === 'zelle' ? usd(orden.total) : formatoBs(orden.total_bs);
  return (
    <View style={[styles.verificando, rechazada && styles.alerta]}>
      <Cabecera orden={orden} local={local} />
      <View style={styles.estado}>
        <View style={[styles.estadoDot, rechazada && styles.alertaDot]} />
        <Txt variant="h3" style={styles.estadoText}>
          {rechazada ? 'Pago no encontrado' : porPagar ? 'Apartada · Falta pagar' : 'Verificando pago'}
        </Txt>
      </View>
      <Txt variant="muted">
        {rechazada
          ? 'El local no encontró tu pago. Revisa el monto y la referencia y vuelve a enviarla antes de que se acabe el tiempo.'
          : porPagar
            ? `Tienes hasta las ${horaCaracas(orden.apartada_hasta)} para pagar y enviar la referencia.`
            : `El local está revisando tu ${orden.metodo ? NOMBRE_METODO[orden.metodo] : 'pago'} (${monto}, ref. ${orden.referencia}). Tu código de retiro aparece aquí apenas lo confirme.`}
      </Txt>
      <Pressable
        hitSlop={8}
        onPress={() =>
          router.push({ pathname: porPagar || rechazada ? '/pagar' : '/verificando', params: { orden: orden.id } })
        }>
        <Txt variant="link">{porPagar || rechazada ? 'Ir a pagar' : 'Ver estado del pago'}</Txt>
      </Pressable>
    </View>
  );
}

function OrdenConfirmada({ orden, local }: { orden: OrdenConCaja; local?: Local }) {
  const caja = orden.publicaciones;
  return (
    <View style={styles.confirmada}>
      <View style={styles.confirmadaHeader}>
        <Check size={16} color={colors.verde} />
        <Txt variant="h3" color={colors.verde} style={styles.confirmadaText}>
          Pago confirmado · Lista para retirar
        </Txt>
      </View>
      <View style={styles.confirmadaBody}>
        <Cabecera orden={orden} local={local} />
        <View style={styles.ordenRow}>
          <Txt variant="muted">Código de retiro</Txt>
          <View style={styles.digitos} accessibilityLabel={`Código de retiro ${(orden.codigo_retiro ?? '').split('').join(' ')}`}>
            {(orden.codigo_retiro ?? '').split('').map((d, i) => (
              <View key={i} style={styles.digito}>
                <Txt style={styles.codigo}>{d}</Txt>
              </View>
            ))}
          </View>
        </View>
        {caja ? (
          <View style={styles.retiro}>
            <Txt>
              Retira entre{' '}
              <Txt variant="bodyBold">
                {horaCaracas(caja.retiro_inicio)} y {horaCaracas(caja.retiro_fin)}
              </Txt>
            </Txt>
          </View>
        ) : null}
        <View style={styles.botones}>
          <Btn
            title="Ver ticket"
            style={styles.flex}
            onPress={() => router.navigate({ pathname: '/ticket', params: { orden: orden.id } })}
          />
          {local ? (
            <Btn title="Cómo llegar" kind="outline" style={styles.flex} onPress={() => comoLlegar(local)} />
          ) : null}
        </View>
      </View>
    </View>
  );
}

const DETALLE: Partial<Record<OrdenConCaja['estado'], string>> = {
  entregada: 'Retirada',
  no_retirada: 'No la retiraste',
  expirada: 'No se pagó a tiempo',
  cancelada_local: 'Cancelada por el local',
};

function fechaDe(iso: string): string {
  return new Date(iso).toLocaleDateString('es-VE', { day: 'numeric', month: 'short', timeZone: 'America/Caracas' });
}

export default function MisCajas() {
  const insets = useSafeAreaInsets();
  const { data: ordenes, isLoading, error, refetch } = useMisOrdenes();
  const { data: calificadas } = useMisResenas();
  const { getLocal } = useCatalogo();
  const [pestana, setPestana] = useState<'activas' | 'historial'>('activas');

  if (isLoading) return <Cargando />;
  if (error) return <ErrorCarga error={error} reintentar={refetch} />;

  const activas = (ordenes ?? []).filter((o) => (ACTIVAS as readonly string[]).includes(o.estado));
  // Las que nunca se pagaron (expiradas) no son compras: no van al historial (Andrea, 13 dic).
  const historial = (ordenes ?? []).filter(
    (o) => !(ACTIVAS as readonly string[]).includes(o.estado) && o.estado !== 'expirada'
  );
  const ultima = activas[0] ?? historial[0];
  const localUltima = ultima ? getLocal(ultima.local_id) : undefined;

  const ayudas: { label: string; icon: LucideIcon; onPress: () => void }[] = [];
  if (localUltima?.whatsapp && ultima) {
    ayudas.push({
      label: `Escribirle a ${localUltima.nombre}`,
      icon: MessageCircle,
      onPress: () =>
        escribirAlLocal(localUltima, `Hola, soy cliente de Salvao (orden #${ultima.numero}). Tengo una pregunta sobre mi caja.`),
    });
  }
  if (ultima && ['pagada', 'entregada', 'no_retirada'].includes(ultima.estado)) {
    ayudas.push({
      label: 'Reportar un problema con mi caja',
      icon: Flag,
      onPress: () => router.push({ pathname: '/reportar', params: { orden: ultima.id } }),
    });
  }
  if (SOPORTE.whatsapp) {
    ayudas.push({
      label: 'Ayuda de Salvao por WhatsApp',
      icon: AlertCircle,
      onPress: () => abrir(`https://wa.me/${SOPORTE.whatsapp.replace(/\D/g, '')}`),
    });
  } else if (SOPORTE.correo) {
    ayudas.push({
      label: 'Ayuda de Salvao por correo',
      icon: Mail,
      onPress: () => void abrirCorreo(SOPORTE.correo, 'Ayuda con mi caja'),
    });
  }

  return (
    <ScrollView
      {...scrollDefaults}
      refreshControl={<RefreshControl refreshing={false} onRefresh={() => void refetch()} />}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 12 }]}>
      <Txt variant="display">Mis cajas</Txt>

      <View style={styles.segmento}>
        <Pressable
          onPress={() => setPestana('activas')}
          style={[styles.segmentoItem, pestana === 'activas' && styles.segmentoActivo]}>
          <Txt variant="h3" style={styles.segmentoText}>
            Activas
          </Txt>
          {activas.length > 0 ? (
            <View style={styles.badge}>
              <Txt variant="small" color={colors.blanco} style={styles.badgeText}>
                {activas.length}
              </Txt>
            </View>
          ) : null}
        </Pressable>
        <Pressable
          onPress={() => setPestana('historial')}
          style={[styles.segmentoItem, pestana === 'historial' && styles.segmentoActivo]}>
          <Txt variant="h3" style={styles.segmentoText}>
            Historial · {historial.length}
          </Txt>
        </Pressable>
      </View>

      {pestana === 'activas' ? (
        <>
          {activas.length === 0 ? (
            <View style={styles.vacio}>
              <View style={styles.vacioIcono}>
                <ShoppingBag size={40} color={colors.marron} />
              </View>
              <Txt variant="h2" style={styles.centro}>
                Tu próxima caja te espera
              </Txt>
              <Txt variant="muted" style={styles.centro}>
                No tienes cajas por retirar. Los locales suelen publicar en la tarde, antes del cierre.
              </Txt>
              <Btn title="Ver cajas cerca de mí" onPress={() => router.navigate('/explorar')} />
              <Pressable
                hitSlop={8}
                onPress={async () => {
                  const ok = await registrarPush(true);
                  if (ok) router.navigate('/favoritos');
                  else
                    Alert.alert(
                      'Avisos de tus favoritos',
                      'Para recibirlos, permite las notificaciones de Salvao en los ajustes de tu teléfono y guarda tus locales favoritos con el corazón.'
                    );
                }}>
                <Txt variant="link">Activar avisos de mis favoritos</Txt>
              </Pressable>
            </View>
          ) : null}
          {activas.map((orden) =>
            orden.estado === 'pagada' ? (
              <OrdenConfirmada key={orden.id} orden={orden} local={getLocal(orden.local_id)} />
            ) : (
              <OrdenPendiente key={orden.id} orden={orden} local={getLocal(orden.local_id)} />
            )
          )}
        </>
      ) : (
        <>
          {historial.length === 0 ? <Txt variant="muted">Aquí verás las cajas que ya retiraste.</Txt> : null}
          {historial.map((orden) => {
            const local = getLocal(orden.local_id);
            const estrellas = calificadas?.get(orden.id);
            const puedeCalificar = orden.estado === 'entregada' && estrellas == null;
            return (
              <View key={orden.id} style={styles.reciente}>
                <Inicial local={local} />
                <View style={styles.flex}>
                  <Txt variant="h3">{local?.nombre ?? 'Local'}</Txt>
                  <Txt variant="muted">
                    {fechaDe(orden.creado_en)} · {DETALLE[orden.estado] ?? ''}
                    {estrellas != null ? ` · Calificaste ${estrellas} de 5` : ''}
                  </Txt>
                </View>
                {puedeCalificar ? (
                  <Pressable
                    style={styles.calificar}
                    onPress={() => router.push({ pathname: '/calificar', params: { orden: orden.id } })}>
                    <Txt variant="h3" style={styles.calificarText}>
                      Calificar
                    </Txt>
                  </Pressable>
                ) : null}
              </View>
            );
          })}
        </>
      )}

      {ayudas.length > 0 ? (
        <View>
          {ayudas.map(({ label, icon: Icon, onPress }) => (
            <Pressable key={label} onPress={onPress} style={styles.ayuda}>
              <Icon size={20} color={colors.marron} />
              <Txt style={styles.flex}>{label}</Txt>
              <ChevronRight size={18} color={colors.marronSuave} />
            </Pressable>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: screenPadding, paddingBottom: 24, gap: 14 },
  segmento: { flexDirection: 'row', padding: 4, borderRadius: 16, backgroundColor: colors.arena },
  segmentoItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    borderRadius: 12,
  },
  segmentoActivo: { backgroundColor: colors.blanco },
  segmentoText: { fontSize: 14 },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.coral,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 11, lineHeight: 14 },
  verificando: {
    gap: 8,
    padding: 16,
    borderRadius: radius.card,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.mango,
    backgroundColor: colors.blanco,
  },
  ordenRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  inicial: {
    width: 46,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  estado: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.cremaOscura,
  },
  estadoDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.mango },
  estadoText: { fontSize: 12 },
  confirmada: {
    borderRadius: radius.card,
    ...sombra,
    backgroundColor: colors.blanco,
    overflow: 'hidden',
  },
  confirmadaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.verdeClaro,
  },
  confirmadaText: { fontSize: 13 },
  confirmadaBody: { padding: 16, gap: 12 },
  codigo: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 28, color: colors.marron },
  digitos: { flexDirection: 'row', gap: 6 },
  digito: {
    width: 36,
    height: 44,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: colors.marron,
    backgroundColor: colors.cremaOscura,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alerta: { borderColor: colors.coral },
  alertaDot: { backgroundColor: colors.coral },
  vacio: { alignItems: 'center', gap: 12, paddingVertical: 28 },
  centro: { textAlign: 'center' },
  vacioIcono: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.mangoClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retiro: { padding: 12, borderRadius: 12, backgroundColor: colors.cremaOscura },
  botones: { flexDirection: 'row', gap: 8 },
  ayuda: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.borde,
  },
  reciente: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: radius.card,
    backgroundColor: colors.blanco,
    ...sombra,
  },
  calificar: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: colors.cremaOscura,
  },
  calificarText: { fontSize: 13 },
});
