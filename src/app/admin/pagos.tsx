import { Acciones, AdminPantalla, fechaDia, fechaHora, Tarjeta, Vacio } from '@/components/admin-ui';
import { Filas } from '@/components/comercio-ui';
import { Btn, Pill, Txt } from '@/components/ui';
import { bolivares, usd } from '@/data';
import { EstadoCuentaAdmin, useConfirmarPagoEstadoCuenta, useEstadosCuentaAdmin } from '@/lib/admin';
import { useTasa } from '@/lib/catalogo';
import { avisar, confirmar } from '@/lib/dialogo';
import { NOMBRE_METODO } from '@/lib/ordenes';
import { mensajeDeError } from '@/lib/supabase';
import { colors } from '@/theme';

function EstadoCuenta({ e }: { e: EstadoCuentaAdmin }) {
  const confirmarPago = useConfirmarPagoEstadoCuenta();
  const { tasa } = useTasa();
  const reportado = e.estado === 'pago_reportado';

  const onConfirmar = async () => {
    const detalle = reportado
      ? `Confirma que recibiste ${usd(Number(e.total))} de ${e.local_nombre} (${e.pago_metodo ? NOMBRE_METODO[e.pago_metodo] : ''}, referencia ${e.pago_referencia}).`
      : `${e.local_nombre} no ha reportado este pago. Confírmalo solo si ya lo recibiste por otra vía.`;
    const ok = await confirmar('Confirmar pago', `${detalle} Si el local estaba oculto, vuelve a aparecer en la app.`, 'Confirmar');
    if (!ok) return;
    try {
      await confirmarPago.mutateAsync(e.id);
    } catch (err) {
      avisar('No se pudo confirmar', mensajeDeError(err));
    }
  };

  const filas = [
    { label: 'Período', valor: `${fechaDia(e.desde)} al ${fechaDia(e.hasta)}` },
    { label: 'Cajas vendidas', valor: String(e.cajas) },
    { label: 'Comisión', valor: usd(Number(e.comision)) },
    { label: 'Membresía', valor: usd(Number(e.membresia)) },
  ];
  if (Number(e.creditos) > 0) filas.push({ label: 'Créditos de referidos', valor: `−${usd(Number(e.creditos))}` });
  filas.push({ label: 'Total', valor: `${usd(Number(e.total))}${tasa ? ` · ${bolivares(Number(e.total), tasa)}` : ''}` });
  if (reportado) {
    filas.push({ label: 'Pagó por', valor: e.pago_metodo ? NOMBRE_METODO[e.pago_metodo] : '—' });
    filas.push({ label: 'Referencia', valor: e.pago_referencia ?? '—' });
    if (e.pago_reportado_en) filas.push({ label: 'Reportado', valor: fechaHora(e.pago_reportado_en) });
  } else if (e.vence) {
    filas.push({ label: e.estado === 'vencido' ? 'Venció' : 'Vence', valor: fechaDia(e.vence) });
  }

  return (
    <Tarjeta destacada={reportado}>
      <Txt variant="h2">{e.local_nombre}</Txt>
      <Pill background={reportado ? colors.mangoClaro : e.estado === 'vencido' ? colors.rosa : colors.arena}>
        {reportado ? 'Pago reportado' : e.estado === 'vencido' ? 'Vencido' : 'Por pagar'}
        {e.local_estado === 'oculto_por_pago' ? ' · local oculto' : ''}
      </Pill>
      <Filas filas={filas} />
      <Acciones>
        <Btn
          title={reportado ? 'Ya lo vi en el banco, confirmar' : 'Marcar como pagado'}
          kind={reportado ? 'primary' : 'outline'}
          disabled={confirmarPago.isPending}
          onPress={() => void onConfirmar()}
        />
      </Acciones>
    </Tarjeta>
  );
}

// Estados de cuenta: pagos reportados por confirmar y deudas abiertas.
export default function AdminPagos() {
  const estados = useEstadosCuentaAdmin();
  const lista = estados.data ?? [];
  const reportados = lista.filter((e) => e.estado === 'pago_reportado');
  const otros = lista.filter((e) => e.estado !== 'pago_reportado');
  return (
    <AdminPantalla
      titulo="Pagos de locales"
      subtitulo="Revisa en el banco que el pago llegó antes de confirmarlo."
      consulta={estados}>
      <Txt variant="h2">Por confirmar</Txt>
      {reportados.length ? reportados.map((e) => <EstadoCuenta key={e.id} e={e} />) : <Vacio>No hay pagos reportados.</Vacio>}
      <Txt variant="h2">Sin pagar</Txt>
      {otros.length ? otros.map((e) => <EstadoCuenta key={e.id} e={e} />) : <Vacio>Ningún local debe nada.</Vacio>}
    </AdminPantalla>
  );
}
