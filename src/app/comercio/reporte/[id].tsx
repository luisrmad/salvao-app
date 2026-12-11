import { router, useLocalSearchParams } from 'expo-router';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';

import { useComercio } from '@/comercio-state';
import { Nota, VolverHeader } from '@/components/comercio-ui';
import { Btn, Card, Foto, scrollDefaults, Txt } from '@/components/ui';
import { bolivares } from '@/data';
import { TASA_EJEMPLO } from '@/comercio-data';
import { colors, radius, screenPadding } from '@/theme';

export default function ReporteCliente() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { reportes, resolverReporte } = useComercio();
  const reporte = reportes.find((item) => item.id === id);

  if (!reporte) {
    return (
      <View style={styles.screen}>
        <VolverHeader titulo="Reporte de un cliente" />
        <Txt style={styles.vacio}>No encontramos este reporte.</Txt>
      </View>
    );
  }

  const nombre = reporte.cliente.split(' ')[0];

  const resolver = (titulo: string, mensaje: string, solucion: string) =>
    Alert.alert(titulo, mensaje, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Confirmar',
        onPress: () => {
          resolverReporte(reporte.id, solucion);
          router.back();
        },
      },
    ]);

  return (
    <View style={styles.screen}>
      <VolverHeader titulo="Reporte de un cliente" />
      <ScrollView {...scrollDefaults} contentContainerStyle={styles.content}>
        <View style={styles.motivo}>
          <Txt variant="h3">{reporte.motivo}</Txt>
          <Txt variant="muted">
            {reporte.cliente} · #SLV-{reporte.codigo} · {reporte.cuando}
          </Txt>
        </View>

        <Card style={styles.gap}>
          <Txt variant="h3" color={colors.marronSuave}>
            Lo que escribió
          </Txt>
          <Txt style={styles.texto}>{reporte.texto}</Txt>
          <Foto color="#E8DACC" height={90} style={styles.foto} />
        </Card>

        {reporte.resuelto ? (
          <Nota color={colors.verdeClaro}>Ya resolviste este reporte: {reporte.resuelto}.</Nota>
        ) : (
          <>
            <Txt variant="h2">¿Cómo lo resuelves?</Txt>
            <Btn
              title="Reponer la caja mañana"
              style={styles.verde}
              onPress={() =>
                resolver(
                  'Reponer la caja mañana',
                  `Le avisamos a ${nombre} que puede retirar otra caja mañana con el mismo ticket.`,
                  'repones la caja mañana'
                )
              }
            />
            <Btn
              title={`Devolver el dinero (${bolivares(reporte.total, TASA_EJEMPLO)})`}
              kind="dark"
              onPress={() =>
                resolver(
                  'Devolver el dinero',
                  `Haz la devolución de ${bolivares(reporte.total, TASA_EJEMPLO)} a ${nombre} por el mismo método con que pagó. Esta venta no contará en tu estado de cuenta.`,
                  'devolviste el dinero'
                )
              }
            />
            <Btn
              title="No estoy de acuerdo: que Salvao revise"
              kind="outline"
              onPress={() =>
                resolver(
                  'Pedir revisión',
                  'El equipo de Salvao habla con el cliente y contigo, y te escribe por WhatsApp.',
                  'Salvao lo está revisando'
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
  foto: { width: 130, borderRadius: 12 },
  verde: { backgroundColor: colors.verde },
});
