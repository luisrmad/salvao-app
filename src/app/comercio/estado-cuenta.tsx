import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { anchoPanel, Filas, VolverHeader } from '@/components/comercio-ui';
import { Cargando } from '@/components/estado';
import { Btn, Pill, PrecioBs, scrollDefaults, Txt } from '@/components/ui';
import { bolivares, telefonoLocal, textoTasa, usd } from '@/data';
import { useTasa } from '@/lib/catalogo';
import {
  useComercio,
  useDatosPagoSalvao,
  useEstadosCuenta,
  usePeriodoActual,
  useReportarPagoEstadoCuenta,
} from '@/lib/comercio';
import { avisar } from '@/lib/dialogo';
import { MetodoPago, NOMBRE_METODO } from '@/lib/ordenes';
import { mensajeDeError } from '@/lib/supabase';
import { COMISION, DIAS_PARA_PAGAR, MEMBRESIA, SOPORTE } from '@/plan';
import { colors, fonts, radius, screenPadding } from '@/theme';

type Vista = {
  id: string | null; // null = período en curso
  desde: string;
  hasta: string;
  cajas: number;
  vendido: number;
  comision: number;
  membresia: number;
  creditos: number;
  total: number;
  vence: string | null;
  estado: 'abierto' | 'por_pagar' | 'pago_reportado' | 'pagado' | 'vencido';
};

function fecha(f: string) {
  const [, m, d] = f.split('-');
  return `${Number(d)}/${Number(m)}`;
}

const ESTADO: Record<Vista['estado'], string> = {
  abierto: 'En curso',
  por_pagar: 'Por pagar',
  pago_reportado: 'Pago en revisión',
  pagado: 'Pagado',
  vencido: 'Vencido',
};

// K12 · Estado de cuenta con Salvao: comisión del 15% + membresía − créditos.
export default function EstadoCuenta() {
  const { local } = useComercio();
  const actual = usePeriodoActual();
  const cerrados = useEstadosCuenta();
  const salvao = useDatosPagoSalvao();
  const { tasa } = useTasa();
  const reportar = useReportarPagoEstadoCuenta();
  const [elegido, setElegido] = useState<string | null | undefined>(undefined);
  const [metodo, setMetodo] = useState<MetodoPago>('pago_movil');
  const [referencia, setReferencia] = useState('');

  if (actual.isLoading || cerrados.isLoading) return <Cargando />;

  const vistas: Vista[] = [
    ...(actual.data ? [{ ...actual.data, id: null, vence: null, estado: 'abierto' as const }] : []),
    ...(cerrados.data ?? []).map((e) => ({
      id: e.id,
      desde: e.desde,
      hasta: e.hasta,
      cajas: e.cajas,
      vendido: Number(e.vendido),
      comision: Number(e.comision),
      membresia: Number(e.membresia),
      creditos: Number(e.creditos),
      total: Number(e.total),
      vence: e.vence,
      estado: e.estado,
    })),
  ];
  // Por defecto, el que hay que pagar; si no, el en curso.
  const pendiente = vistas.find((v) => v.estado === 'vencido' || v.estado === 'por_pagar');
  const vista = vistas.find((v) => v.id === (elegido === undefined ? (pendiente?.id ?? null) : elegido)) ?? vistas[0];

  if (!vista) {
    return (
      <View style={styles.screen}>
        <VolverHeader titulo="Estado de cuenta" />
        <Txt style={{ padding: screenPadding }}>Todavía no hay movimientos.</Txt>
      </View>
    );
  }

  const enCurso = vista.id === null;
  const porPagar = vista.estado === 'por_pagar' || vista.estado === 'vencido';
  const filas: { label: string; detalle?: string; valor: string; color?: string; bs?: number }[] = [
    { label: 'Vendiste en Salvao', detalle: `${vista.cajas} cajas · te lo pagaron directo`, valor: usd(vista.vendido), bs: vista.vendido },
    { label: `Comisión ${Math.round(COMISION * 100)}%`, detalle: 'Sobre el total vendido', valor: usd(vista.comision), bs: vista.comision },
  ];
  if (vista.membresia > 0) {
    filas.push({
      label: 'Membresía',
      detalle: local?.membresia === 'anual' ? `Plan anual (${usd(MEMBRESIA.anual.precio)})` : 'Plan mensual',
      valor: usd(vista.membresia),
      bs: vista.membresia,
    });
  }
  if (vista.creditos > 0) {
    filas.push({
      label: 'Créditos de referidos',
      detalle: 'Clientes que pagaron con su crédito · lo pone Salvao',
      valor: `−${usd(vista.creditos)}`,
      color: colors.verde,
    });
  }

  const datos = metodo === 'pago_movil' ? salvao.data?.pago_movil : salvao.data?.zelle;
  const lineasPago: { label: string; valor: string }[] = [];
  if (metodo === 'pago_movil' && salvao.data?.pago_movil) {
    const pm = salvao.data.pago_movil;
    if (pm.banco) lineasPago.push({ label: 'Banco', valor: pm.banco });
    lineasPago.push({ label: 'Teléfono', valor: telefonoLocal(pm.telefono) });
    if (pm.rif) lineasPago.push({ label: 'RIF', valor: pm.rif });
    if (tasa) lineasPago.push({ label: 'Monto en bolívares', valor: bolivares(vista.total, tasa) });
  }
  if (metodo === 'zelle' && salvao.data?.zelle) {
    lineasPago.push({ label: 'Correo', valor: salvao.data.zelle.correo });
  }

  const enviar = async () => {
    if (!vista.id) return;
    try {
      await reportar.mutateAsync({ estado: vista.id, metodo, referencia });
      setReferencia('');
      avisar('¡Gracias!', 'Revisamos tu pago y te confirmamos. Si tu local estaba oculto, vuelve a aparecer al confirmarlo.');
    } catch (e) {
      avisar('No pudimos enviar tu pago', mensajeDeError(e));
    }
  };

  return (
    <View style={styles.screen}>
      <VolverHeader titulo="Estado de cuenta" />
      <ScrollView {...scrollDefaults} contentContainerStyle={[styles.content, anchoPanel]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {vistas.map((item) => {
            const activa = item.id === vista.id;
            return (
              <Pressable
                key={item.id ?? 'actual'}
                onPress={() => setElegido(item.id)}
                style={[styles.chip, activa && styles.chipActivo]}>
                <Txt variant="h3" color={activa ? colors.blanco : colors.marron}>
                  {fecha(item.desde)} – {fecha(item.hasta)} · {ESTADO[item.estado].toLowerCase()}
                </Txt>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.total}>
          <Txt color={colors.cremaOscura}>{enCurso ? 'Llevas acumulado' : 'Total a pagar a Salvao'}</Txt>
          <Txt style={styles.totalCifra}>{usd(vista.total)}</Txt>
          <PrecioBs monto={vista.total} style={styles.totalBs} />
          <Pill background={vista.estado === 'vencido' ? colors.rosa : colors.mango}>
            {enCurso
              ? `Se cierra el ${fecha(vista.hasta)}`
              : porPagar
                ? `${vista.estado === 'vencido' ? 'Venció' : 'Vence'} el ${vista.vence ? fecha(vista.vence) : ''}`
                : ESTADO[vista.estado]}
          </Pill>
        </View>

        <View>
          <Filas filas={filas} style={styles.sinBordeAbajo} />
          <View style={styles.totalFila}>
            <Txt variant="h3">Total</Txt>
            <View style={styles.totalDerecha}>
              <Txt variant="h2" style={styles.negro}>
                {usd(vista.total)}
              </Txt>
              <PrecioBs monto={vista.total} />
            </View>
          </View>
        </View>

        {tasa ? (
          <Txt variant="small">Bolívares a la {textoTasa(tasa).charAt(0).toLowerCase() + textoTasa(tasa).slice(1)}. Si pagas por Pago Móvil, usa la tasa del día en que pagas.</Txt>
        ) : null}

        {vista.creditos > 0 ? (
          <View style={styles.notaVerde}>
            <Txt color={colors.verde}>
              Cuando un cliente usa su crédito de $1, te paga $1 menos. Salvao te lo descuenta aquí, así no pierdes nada.
            </Txt>
          </View>
        ) : null}

        {enCurso ? <Txt variant="muted">Podrás pagar cuando cierre este período.</Txt> : null}
        {vista.estado === 'pago_reportado' ? (
          <View style={styles.estado}>
            <Txt>Recibimos tu reporte de pago. Lo estamos revisando.</Txt>
          </View>
        ) : null}
        {vista.estado === 'pagado' ? (
          <View style={styles.estado}>
            <Txt>Este período está pagado. ¡Gracias!</Txt>
          </View>
        ) : null}

        {porPagar ? (
          <>
            <Txt variant="h3">Págale a Salvao por</Txt>
            <View style={styles.metodos}>
              {(['pago_movil', 'zelle'] as const).map((item) => (
                <Pressable
                  key={item}
                  onPress={() => setMetodo(item)}
                  style={[styles.metodo, metodo === item && styles.metodoActivo]}>
                  <Txt variant="h3">{NOMBRE_METODO[item]}</Txt>
                </Pressable>
              ))}
            </View>
            {datos ? (
              <Filas filas={lineasPago} />
            ) : (
              <Txt variant="muted">
                {salvao.isLoading ? 'Cargando datos…' : 'Salvao todavía no cargó sus datos para este método. Elige el otro.'}
              </Txt>
            )}
            <Txt variant="h3">Referencia del pago</Txt>
            <TextInput
              value={referencia}
              onChangeText={(t) => setReferencia(t.slice(0, 40))}
              placeholder="Número de referencia o confirmación"
              placeholderTextColor={colors.marronSuave}
              style={styles.referencia}
            />
            <Btn
              title={reportar.isPending ? 'Enviando…' : 'Ya pagué, enviar referencia'}
              disabled={!datos || referencia.trim().length < 4 || reportar.isPending}
              onPress={() => void enviar()}
            />
          </>
        ) : null}

        <Txt variant="small" style={styles.centro}>
          Tienes {DIAS_PARA_PAGAR} días para pagar desde que cierra el período. Si no pagas, tu local deja de aparecer en la
          app hasta que te pongas al día.
        </Txt>
        {salvao.data?.soporte_whatsapp || SOPORTE.correo ? (
          <Txt variant="small" style={styles.centro}>
            ¿Dudas con tu cobro? Escríbenos
            {salvao.data?.soporte_whatsapp ? ` por WhatsApp al ${telefonoLocal(salvao.data.soporte_whatsapp)}` : ''}
            {salvao.data?.soporte_whatsapp && SOPORTE.correo ? ' o' : ''}
            {SOPORTE.correo ? ` a ${SOPORTE.correo}` : ''}.
          </Txt>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  totalBs: { color: colors.cremaOscura, fontSize: 14 },
  totalDerecha: { alignItems: 'flex-end' },
  screen: { flex: 1, backgroundColor: colors.crema },
  content: { paddingHorizontal: screenPadding, paddingBottom: 32, gap: 16 },
  chips: { gap: 8 },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
  },
  chipActivo: { backgroundColor: colors.marron, borderColor: colors.marron },
  total: { gap: 6, padding: 20, borderRadius: radius.card, backgroundColor: colors.marron },
  totalCifra: { fontFamily: fonts.black, fontSize: 40, lineHeight: 48, color: colors.blanco },
  sinBordeAbajo: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0, borderBottomWidth: 0 },
  totalFila: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderWidth: 1,
    borderTopWidth: 2,
    borderColor: colors.borde,
    borderBottomLeftRadius: radius.card,
    borderBottomRightRadius: radius.card,
    backgroundColor: colors.blanco,
  },
  negro: { fontFamily: fonts.black },
  notaVerde: { padding: 14, borderRadius: radius.card, backgroundColor: colors.verdeClaro },
  metodos: { flexDirection: 'row', gap: 10 },
  metodo: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 16,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
  },
  metodoActivo: { borderWidth: 2, borderColor: colors.coral },
  referencia: {
    height: 52,
    paddingHorizontal: 14,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.marron,
  },
  estado: { padding: 14, borderRadius: radius.card, backgroundColor: colors.arena },
  centro: { textAlign: 'center' },
});
