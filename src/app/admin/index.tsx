import { Href, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { adminStyles, AdminPantalla, fechaDia, fechaHora, Tarjeta } from '@/components/admin-ui';
import { Btn, Txt } from '@/components/ui';
import { fechaCaracas, formatoBs } from '@/data';
import { useRegistrarTasa, useResumenAdmin, useTasasRecientes } from '@/lib/admin';
import { avisar, confirmar } from '@/lib/dialogo';
import { mensajeDeError } from '@/lib/supabase';
import { colors, fonts, radius } from '@/theme';

function Cifra({ n, label, href, alerta }: { n: number; label: string; href: Href; alerta?: boolean }) {
  return (
    <Pressable onPress={() => router.navigate(href)} style={[styles.cifra, alerta && n > 0 && styles.cifraAlerta]}>
      <Txt style={styles.numero}>{n}</Txt>
      <Txt variant="h3">{label}</Txt>
    </Pressable>
  );
}

// Inicio del panel de admin: lo pendiente de un vistazo y la tasa BCV.
export default function AdminInicio() {
  const resumen = useResumenAdmin();
  const tasas = useTasasRecientes();
  const registrar = useRegistrarTasa();
  const [valor, setValor] = useState('');
  const r = resumen.data;
  const hoy = fechaCaracas();
  // Al día si la tasa vigente es de hace 3 días o menos (el BCV no publica fines de semana ni feriados).
  const tasaDeHoy =
    !!r?.tasa_fecha && Date.parse(hoy) - Date.parse(r.tasa_fecha) <= 3 * 24 * 60 * 60 * 1000;

  const guardar = async () => {
    const numero = Number(valor.replace(/\./g, '').replace(',', '.'));
    if (!(numero > 0)) {
      avisar('Revisa la tasa', 'Escribe los bolívares por dólar, por ejemplo 41,50.');
      return;
    }
    const ok = await confirmar(
      'Cargar la tasa a mano',
      `Vas a fijar la tasa de hoy (${fechaDia(hoy)}) en ${formatoBs(numero)} por dólar. Todos los precios en bolívares usarán este valor.`,
      'Cargar tasa',
    );
    if (!ok) return;
    try {
      await registrar.mutateAsync({ fecha: hoy, valor: numero });
      setValor('');
    } catch (e) {
      avisar('No se pudo guardar la tasa', mensajeDeError(e));
    }
  };

  return (
    <AdminPantalla titulo="Hola, equipo" subtitulo="Esto es lo que necesita atención hoy." consulta={resumen}>
      <View style={styles.cifras}>
        <Cifra n={r?.solicitudes_pendientes ?? 0} label="Solicitudes por revisar" href="/admin/solicitudes" alerta />
        <Cifra n={r?.pagos_reportados ?? 0} label="Pagos por confirmar" href="/admin/pagos" alerta />
        <Cifra n={r?.estados_vencidos ?? 0} label="Estados de cuenta vencidos" href="/admin/pagos" alerta />
        <Cifra n={r?.locales_ocultos ?? 0} label="Locales ocultos por falta de pago" href="/admin/locales" />
        <Cifra
          n={(r?.reportes_en_revision ?? 0) + (r?.resenas_reportadas ?? 0)}
          label="Reportes y reseñas por revisar"
          href="/admin/revisar"
          alerta
        />
      </View>

      <Tarjeta destacada={!tasaDeHoy}>
        <Txt variant="h2">Tasa BCV</Txt>
        {r?.tasa_valor ? (
          <Txt>
            Vigente: <Txt variant="bodyBold">{formatoBs(Number(r.tasa_valor))}</Txt> por dólar, del{' '}
            {fechaDia(r.tasa_fecha!)} ({r.tasa_fuente === 'manual' ? 'cargada a mano' : 'automática'}).
          </Txt>
        ) : (
          <Txt color={colors.coral}>Todavía no hay ninguna tasa cargada.</Txt>
        )}
        {r?.tasa_fecha && !tasaDeHoy ? (
          <Txt color={colors.coral}>
            La tasa tiene más de 3 días sin actualizarse. La automática se revisa varias veces al día; si el BCV no
            responde, cárgala aquí.
          </Txt>
        ) : null}
        <View style={adminStyles.fila}>
          <TextInput
            value={valor}
            onChangeText={setValor}
            placeholder="Bs. por dólar, ej. 41,50"
            placeholderTextColor={colors.marronSuave}
            keyboardType="decimal-pad"
            style={[adminStyles.input, styles.tasaInput]}
          />
          <Btn title="Cargar tasa de hoy" kind="dark" disabled={!valor || registrar.isPending} onPress={() => void guardar()} />
        </View>
        {tasas.data?.length ? (
          <View style={styles.historial}>
            <Txt variant="label">ÚLTIMAS TASAS</Txt>
            {tasas.data.map((t) => (
              <View key={t.fecha} style={styles.tasaFila}>
                <Txt>{fechaDia(t.fecha)}</Txt>
                <Txt variant="bodyBold">{formatoBs(Number(t.valor))}</Txt>
                <Txt variant="small">
                  {t.fuente === 'manual' ? 'a mano' : t.fuente} · {fechaHora(t.obtenida_en)}
                </Txt>
              </View>
            ))}
          </View>
        ) : null}
      </Tarjeta>
    </AdminPantalla>
  );
}

const styles = StyleSheet.create({
  cifras: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  cifra: {
    flexGrow: 1,
    flexBasis: 140,
    gap: 4,
    padding: 16,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
  },
  cifraAlerta: { backgroundColor: colors.mangoClaro, borderColor: colors.mango },
  numero: { fontFamily: fonts.black, fontSize: 34, lineHeight: 40, color: colors.marron },
  tasaInput: { flexGrow: 1, flexBasis: 200 },
  historial: { gap: 6, marginTop: 6 },
  tasaFila: { flexDirection: 'row', gap: 12, alignItems: 'center' },
});
