import { Image, StyleSheet } from 'react-native';

import { Acciones, adminStyles, AdminPantalla, fechaHora, Tarjeta, Vacio } from '@/components/admin-ui';
import { Estrellas } from '@/components/comercio-ui';
import { Btn, Txt } from '@/components/ui';
import { usd } from '@/data';
import {
  ReporteAdmin,
  ResenaAdmin,
  useFotoReporteAdmin,
  useModerarResena,
  useReportesAdmin,
  useResenasAdmin,
  useResolverReporteAdmin,
} from '@/lib/admin';
import { avisar, confirmar } from '@/lib/dialogo';
import { mensajeDeError } from '@/lib/supabase';
import { radius } from '@/theme';

const MOTIVOS: Record<string, string> = {
  danada: 'La comida estaba en mal estado',
  vencida: 'Productos vencidos',
  no_entregada: 'Dice que no le entregaron la caja',
  incompleta: 'Faltaba comida o era menos de lo prometido',
  otro: 'Otro problema',
};

function Reporte({ r }: { r: ReporteAdmin }) {
  const foto = useFotoReporteAdmin(r.foto_path);
  const resolver = useResolverReporteAdmin();

  const decidir = async (solucion: 'repuesta' | 'reembolsada' | 'cerrado') => {
    const textos = {
      repuesta: ['El local repone la caja', `${r.local_nombre} le entrega otra caja al cliente (${r.cliente}).`],
      reembolsada: [
        'El local devuelve el dinero',
        `${r.local_nombre} le devuelve ${usd(Number(r.total_usd))} al cliente (${r.cliente}). Esa venta deja de cobrar comisión.`,
      ],
      cerrado: ['Cerrar sin cambios', 'El reporte se cierra sin reposición ni devolución.'],
    } as const;
    const [titulo, texto] = textos[solucion];
    const ok = await confirmar(titulo, `${texto} Avísales a ambos por WhatsApp o correo.`, 'Confirmar');
    if (!ok) return;
    try {
      await resolver.mutateAsync({ id: r.id, solucion });
    } catch (e) {
      avisar('No se pudo guardar', mensajeDeError(e));
    }
  };

  return (
    <Tarjeta>
      <Txt variant="h2">{MOTIVOS[r.motivo] ?? r.motivo}</Txt>
      <Txt variant="muted">
        {r.cliente} ({r.correo_cliente ?? 'sin correo'}) en {r.local_nombre} · {usd(Number(r.total_usd))} ·{' '}
        {fechaHora(r.creado_en)}
      </Txt>
      {r.texto ? <Txt>&quot;{r.texto}&quot;</Txt> : null}
      {foto.data ? <Image source={{ uri: foto.data }} style={styles.foto} resizeMode="cover" /> : null}
      <Txt variant="small">El local pidió que Salvao lo revise.</Txt>
      <Acciones>
        <Btn title="Local repone la caja" kind="dark" disabled={resolver.isPending} onPress={() => void decidir('repuesta')} style={adminStyles.boton} />
        <Btn title="Local devuelve el dinero" kind="dark" disabled={resolver.isPending} onPress={() => void decidir('reembolsada')} style={adminStyles.boton} />
        <Btn title="Cerrar sin cambios" kind="outline" disabled={resolver.isPending} onPress={() => void decidir('cerrado')} style={adminStyles.boton} />
      </Acciones>
    </Tarjeta>
  );
}

function Resena({ r }: { r: ResenaAdmin }) {
  const moderar = useModerarResena();
  const decidir = async (ocultar: boolean) => {
    if (ocultar) {
      const ok = await confirmar('Ocultar reseña', 'La reseña deja de verse en la app y no cuenta en el promedio del local.', 'Ocultar', true);
      if (!ok) return;
    }
    try {
      await moderar.mutateAsync({ id: r.id, ocultar });
    } catch (e) {
      avisar('No se pudo guardar', mensajeDeError(e));
    }
  };
  return (
    <Tarjeta>
      <Txt variant="h3">
        {r.autor} sobre {r.local_nombre} · {fechaHora(r.creado_en)}
      </Txt>
      <Estrellas n={r.estrellas} />
      {r.texto ? <Txt>&quot;{r.texto}&quot;</Txt> : <Txt variant="muted">Sin comentario.</Txt>}
      {r.respuesta ? <Txt variant="muted">Respuesta del local: {r.respuesta}</Txt> : null}
      <Acciones>
        <Btn title="Ocultar reseña" kind="dark" disabled={moderar.isPending} onPress={() => void decidir(true)} style={adminStyles.boton} />
        <Btn title="Está bien, dejarla" kind="outline" disabled={moderar.isPending} onPress={() => void decidir(false)} style={adminStyles.boton} />
      </Acciones>
    </Tarjeta>
  );
}

export default function AdminRevisar() {
  const reportes = useReportesAdmin();
  const resenas = useResenasAdmin();
  return (
    <AdminPantalla
      titulo="Reportes y reseñas"
      subtitulo="Casos que un local mandó a revisión de Salvao."
      consulta={reportes.isLoading || reportes.error ? reportes : resenas}>
      <Txt variant="h2">Reportes de clientes</Txt>
      {reportes.data?.length ? reportes.data.map((r) => <Reporte key={r.id} r={r} />) : <Vacio>Nada por revisar.</Vacio>}
      <Txt variant="h2">Reseñas denunciadas por un local</Txt>
      {resenas.data?.length ? resenas.data.map((r) => <Resena key={r.id} r={r} />) : <Vacio>Nada por revisar.</Vacio>}
      <Txt variant="small">
        Oculta una reseña solo si es ofensiva, falsa o no habla de la caja. Las críticas honestas se quedan.
      </Txt>
    </AdminPantalla>
  );
}

const styles = StyleSheet.create({
  foto: { width: '100%', maxWidth: 420, aspectRatio: 4 / 3, borderRadius: radius.card },
});
