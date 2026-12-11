import { router, useLocalSearchParams } from 'expo-router';
import { Image, ScrollView, StyleSheet, View } from 'react-native';

import { anchoPanel, Nota, VolverHeader } from '@/components/comercio-ui';
import { Cargando } from '@/components/estado';
import { Btn, Card, scrollDefaults, Txt } from '@/components/ui';
import { formatoBs, usd } from '@/data';
import { useFotoReporte, useReportesDelLocal, useResolverReporte } from '@/lib/comercio';
import { avisar, confirmar } from '@/lib/dialogo';
import { mensajeDeError } from '@/lib/supabase';
import { colors, radius, screenPadding } from '@/theme';

const MOTIVOS: Record<string, string> = {
  danada: 'La comida estaba en mal estado',
  vencida: 'Productos vencidos',
  no_entregada: 'Dice que no le entregaron la caja',
  incompleta: 'Faltaba comida o era menos de lo prometido',
  otro: 'Otro problema',
};

const RESUELTO: Record<string, string> = {
  repuesta: 'le repusiste la caja',
  reembolsada: 'le devolviste el dinero',
  en_revision: 'el equipo de Salvao lo está revisando',
  cerrado: 'reporte cerrado',
};

// K09 · Reporte de un cliente sobre su caja.
export default function ReporteCliente() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, isLoading } = useReportesDelLocal();
  const resolverReporte = useResolverReporte();
  const reporte = data?.find((item) => item.id === id);
  const foto = useFotoReporte(reporte?.foto_path ?? null);

  if (isLoading) return <Cargando />;
  if (!reporte) {
    return (
      <View style={styles.screen}>
        <VolverHeader titulo="Reporte de un cliente" />
        <Txt style={styles.vacio}>No encontramos este reporte.</Txt>
      </View>
    );
  }

  const nombre = reporte.cliente.split(' ')[0];
  const monto = reporte.metodo === 'zelle' ? usd(reporte.total) : formatoBs(reporte.total_bs);
  const cuando = new Date(reporte.creado_en).toLocaleString('es-VE', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'America/Caracas',
  });

  const resolver = async (
    titulo: string,
    mensaje: string,
    solucion: 'repuesta' | 'reembolsada' | 'en_revision'
  ) => {
    if (!(await confirmar(titulo, mensaje, 'Confirmar'))) return;
    try {
      await resolverReporte.mutateAsync({ reporte: reporte.id, solucion });
      router.back();
    } catch (e) {
      avisar('No pudimos guardar tu respuesta', mensajeDeError(e));
    }
  };

  return (
    <View style={styles.screen}>
      <VolverHeader titulo="Reporte de un cliente" />
      <ScrollView {...scrollDefaults} contentContainerStyle={[styles.content, anchoPanel]}>
        <View style={styles.motivo}>
          <Txt variant="h3">{MOTIVOS[reporte.motivo] ?? reporte.motivo}</Txt>
          <Txt variant="muted">
            {reporte.cliente} · #{reporte.numero} · {reporte.caja} · {cuando}
          </Txt>
        </View>

        <Card style={styles.gap}>
          <Txt variant="h3" color={colors.marronSuave}>
            Lo que escribió
          </Txt>
          <Txt style={styles.texto}>{reporte.texto || 'No escribió detalles.'}</Txt>
          {foto.data ? <Image source={{ uri: foto.data }} style={styles.foto} resizeMode="cover" /> : null}
        </Card>

        {reporte.estado !== 'abierto' ? (
          <Nota color={colors.verdeClaro}>Ya resolviste este reporte: {RESUELTO[reporte.estado] ?? reporte.estado}.</Nota>
        ) : (
          <>
            <Txt variant="h2">¿Cómo lo resuelves?</Txt>
            <Btn
              title="Reponer la caja"
              style={styles.verde}
              disabled={resolverReporte.isPending}
              onPress={() =>
                resolver(
                  'Reponer la caja',
                  `Coordina con ${nombre} cuándo pasa a buscar otra caja. La venta sigue contando normal.`,
                  'repuesta'
                )
              }
            />
            <Btn
              title={`Devolver el dinero (${monto})`}
              kind="dark"
              disabled={resolverReporte.isPending}
              onPress={() =>
                resolver(
                  'Devolver el dinero',
                  `Haz la devolución de ${monto} a ${nombre} por el mismo método con que pagó. Esta venta no contará en tu estado de cuenta.`,
                  'reembolsada'
                )
              }
            />
            <Btn
              title="No estoy de acuerdo: que Salvao revise"
              kind="outline"
              disabled={resolverReporte.isPending}
              onPress={() =>
                resolver(
                  'Pedir revisión',
                  'El equipo de Salvao habla con el cliente y contigo, y te escribe por WhatsApp.',
                  'en_revision'
                )
              }
            />
            <Nota>
              Responde en menos de 24 horas. Si devuelves el dinero, esa venta no cuenta en tu estado de cuenta.
            </Nota>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.crema },
  vacio: { padding: screenPadding },
  content: { paddingHorizontal: screenPadding, paddingBottom: 32, gap: 14 },
  motivo: {
    gap: 4,
    padding: 16,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: '#F4C4C4',
    backgroundColor: colors.rosa,
  },
  gap: { gap: 10 },
  texto: { fontSize: 15 },
  foto: { width: '100%', maxWidth: 420, height: 260, borderRadius: 12 },
  verde: { backgroundColor: colors.verde },
});
