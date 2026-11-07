import { router } from 'expo-router';
import { AlertCircle, Check, ChevronRight, Flag, LucideIcon, MessageCircle, QrCode } from 'lucide-react-native';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Orden, useAppState } from '@/app-state';
import { Btn, proximamente, scrollDefaults, Txt } from '@/components/ui';
import { getCaja, getLocal, usd } from '@/data';
import { colors, radius, screenPadding } from '@/theme';

const ayudas: { label: string; icon: LucideIcon }[] = [
  { label: 'Escribirle al local', icon: MessageCircle },
  { label: 'Reportar un problema con mi caja', icon: Flag },
  { label: 'Ayuda de Salvao por WhatsApp', icon: AlertCircle },
];

const recientes = [
  { id: 'cafe', detalle: 'Ayer · Retirada', calificar: true, color: colors.mango },
  { id: 'pasteleria', detalle: 'Hace 3 días · Calificaste 5 de 5', calificar: false, color: '#FBD8D5' },
];

function OrdenVerificando({ orden }: { orden: Orden }) {
  const caja = getCaja(orden.cajaId);
  const local = getLocal(caja.localId);
  return (
    <View style={styles.verificando}>
      <View style={styles.ordenRow}>
        <View style={[styles.inicial, { backgroundColor: local.color }]}>
          <Txt variant="h3">{local.inicial}</Txt>
        </View>
        <View style={styles.flex}>
          <Txt variant="h3">{local.nombre}</Txt>
          <Txt variant="muted">
            {orden.cantidad} × {caja.nombre} · {usd(orden.total)}
          </Txt>
        </View>
      </View>
      <View style={styles.estado}>
        <View style={styles.estadoDot} />
        <Txt variant="h3" style={styles.estadoText}>
          Verificando pago
        </Txt>
      </View>
      <Txt variant="muted">
        El local está revisando tu {orden.metodo} (ref. {orden.referencia}). Tu ticket aparece aquí apenas lo confirme.
      </Txt>
      <Pressable
        hitSlop={8}
        onPress={() => router.push({ pathname: '/verificando', params: { orden: orden.id } })}>
        <Txt variant="link">Ver estado del pago</Txt>
      </Pressable>
    </View>
  );
}

function OrdenConfirmada({ orden }: { orden: Orden }) {
  const caja = getCaja(orden.cajaId);
  const local = getLocal(caja.localId);
  return (
    <View style={styles.confirmada}>
      <View style={styles.confirmadaHeader}>
        <Check size={16} color={colors.verde} />
        <Txt variant="h3" color={colors.verde} style={styles.confirmadaText}>
          Pago confirmado · Lista para retirar
        </Txt>
      </View>
      <View style={styles.confirmadaBody}>
        <View style={styles.ordenRow}>
          <View style={styles.qr}>
            <QrCode size={34} color={colors.marron} />
          </View>
          <View style={styles.flex}>
            <Txt variant="h3">{local.nombre}</Txt>
            <Txt variant="muted" numberOfLines={1}>
              {orden.cantidad} × {caja.nombre} · {usd(orden.total)}
            </Txt>
            <Txt variant="h2">#SLV-{orden.referencia}</Txt>
          </View>
        </View>
        <View style={styles.retiro}>
          <Txt>
            Retira entre <Txt variant="bodyBold">{caja.inicio} y {caja.fin}</Txt>
          </Txt>
        </View>
        <View style={styles.botones}>
          <Btn
            title="Ver ticket"
            style={styles.flex}
            onPress={() => router.navigate({ pathname: '/ticket', params: { orden: orden.id } })}
          />
          <Btn
            title="Cómo llegar"
            kind="outline"
            style={styles.flex}
            onPress={() => Linking.openURL(`https://maps.apple.com/?daddr=${local.lat},${local.lng}`)}
          />
        </View>
      </View>
    </View>
  );
}

export default function MisCajas() {
  const insets = useSafeAreaInsets();
  const { ordenes } = useAppState();
  const [pestana, setPestana] = useState<'activas' | 'historial'>('activas');

  return (
    <ScrollView {...scrollDefaults} contentContainerStyle={[styles.content, { paddingTop: insets.top + 12 }]}>
      <Txt variant="display">Mis cajas</Txt>

      <View style={styles.segmento}>
        <Pressable
          onPress={() => setPestana('activas')}
          style={[styles.segmentoItem, pestana === 'activas' && styles.segmentoActivo]}>
          <Txt variant="h3" style={styles.segmentoText}>
            Activas
          </Txt>
          <View style={styles.badge}>
            <Txt variant="small" color={colors.blanco} style={styles.badgeText}>
              {ordenes.length}
            </Txt>
          </View>
        </Pressable>
        <Pressable
          onPress={() => setPestana('historial')}
          style={[styles.segmentoItem, pestana === 'historial' && styles.segmentoActivo]}>
          <Txt variant="h3" style={styles.segmentoText}>
            Historial · {recientes.length}
          </Txt>
        </Pressable>
      </View>

      {pestana === 'activas' ? (
        <>
          {ordenes.map((orden) =>
            orden.estado === 'verificando' ? (
              <OrdenVerificando key={orden.id} orden={orden} />
            ) : (
              <OrdenConfirmada key={orden.id} orden={orden} />
            )
          )}
          <View>
            {ayudas.map(({ label, icon: Icon }) => (
              <Pressable key={label} onPress={proximamente} style={styles.ayuda}>
                <Icon size={20} color={colors.marron} />
                <Txt style={styles.flex}>{label}</Txt>
                <ChevronRight size={18} color={colors.marronSuave} />
              </Pressable>
            ))}
          </View>
        </>
      ) : null}

      <Txt variant="h2">Recientes</Txt>
      {recientes.map((reciente) => {
        const local = getLocal(reciente.id);
        return (
          <View key={reciente.id} style={styles.reciente}>
            <View style={[styles.inicial, { backgroundColor: reciente.color }]}>
              <Txt variant="h3">{local.inicial}</Txt>
            </View>
            <View style={styles.flex}>
              <Txt variant="h3">{local.nombre}</Txt>
              <Txt variant="muted">{reciente.detalle}</Txt>
            </View>
            {reciente.calificar ? (
              <Pressable style={styles.calificar} onPress={proximamente}>
                <Txt variant="h3" style={styles.calificarText}>
                  Calificar
                </Txt>
              </Pressable>
            ) : null}
          </View>
        );
      })}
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
    borderWidth: 1,
    borderColor: colors.borde,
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
  qr: {
    width: 68,
    height: 68,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.marron,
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
    borderWidth: 1,
    borderColor: colors.borde,
  },
  calificar: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: colors.cremaOscura,
  },
  calificarText: { fontSize: 13 },
});
