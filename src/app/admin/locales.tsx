import { useState } from 'react';
import { TextInput } from 'react-native';

import { Acciones, adminStyles, AdminPantalla, Tarjeta, Vacio } from '@/components/admin-ui';
import { Filas } from '@/components/comercio-ui';
import { FotosLocal } from '@/components/fotos-local';
import { Btn, Pill, Txt } from '@/components/ui';
import { telefonoLocal, usd } from '@/data';
import {
  EstadoLocal,
  LocalAdmin,
  useCambiarEstadoLocal,
  useFotoLocalAdmin,
  useFotosLocales,
  useLocalesAdmin,
} from '@/lib/admin';
import { avisar, confirmar } from '@/lib/dialogo';
import { mensajeDeError } from '@/lib/supabase';
import { colors } from '@/theme';

const ESTADO: Record<EstadoLocal, { texto: string; fondo: string }> = {
  activo: { texto: 'Activo', fondo: colors.verdeClaro },
  oculto_por_pago: { texto: 'Oculto por falta de pago', fondo: colors.rosa },
  suspendido: { texto: 'Suspendido', fondo: colors.arena },
};

function Local({ l, fotos }: { l: LocalAdmin; fotos?: { logo_url: string | null; foto_url: string | null } }) {
  const cambiar = useCambiarEstadoLocal();
  const cambiarFoto = useFotoLocalAdmin();

  const cambiarA = async (estado: EstadoLocal) => {
    const textos: Record<EstadoLocal, string> = {
      suspendido: `${l.nombre} dejará de aparecer en la app y no podrá publicar cajas hasta que lo reactives.`,
      activo: `${l.nombre} vuelve a aparecer en la app.`,
      oculto_por_pago: '',
    };
    const ok = await confirmar(
      estado === 'suspendido' ? 'Suspender local' : 'Reactivar local',
      textos[estado],
      estado === 'suspendido' ? 'Suspender' : 'Reactivar',
      estado === 'suspendido',
    );
    if (!ok) return;
    try {
      await cambiar.mutateAsync({ id: l.id, estado });
    } catch (e) {
      avisar('No se pudo cambiar', mensajeDeError(e));
    }
  };

  return (
    <Tarjeta>
      <Txt variant="h2">{l.nombre}</Txt>
      <Pill background={ESTADO[l.estado].fondo}>{ESTADO[l.estado].texto}</Pill>
      <Filas
        filas={[
          { label: 'Tipo y zona', valor: `${l.tipo} · ${l.zona}` },
          { label: 'Dueño', valor: l.correo_dueno ?? '—' },
          { label: 'WhatsApp', valor: telefonoLocal(l.whatsapp) || '—' },
          { label: 'Plan', valor: `${l.membresia} · cobro ${l.ciclo_cobro}` },
          { label: 'Entregas en 30 días', valor: String(l.ventas_30d) },
          {
            label: 'Debe a Salvao',
            valor: usd(Number(l.deuda)),
            color: Number(l.deuda) > 0 ? colors.coral : undefined,
          },
        ]}
      />
      <FotosLocal
        localId={l.id}
        logoUrl={fotos?.logo_url ?? null}
        fotoUrl={fotos?.foto_url ?? null}
        puedeEditar
        guardar={async (campo, url) => {
          await cambiarFoto.mutateAsync({ local: l.id, campo, url });
        }}
      />
      <Acciones>
        {l.estado === 'suspendido' ? (
          <Btn title="Reactivar" kind="dark" disabled={cambiar.isPending} onPress={() => void cambiarA('activo')} />
        ) : (
          <Btn title="Suspender" kind="outline" disabled={cambiar.isPending} onPress={() => void cambiarA('suspendido')} />
        )}
      </Acciones>
      {l.estado === 'oculto_por_pago' ? (
        <Txt variant="small">Vuelve a aparecer solo cuando confirmes su pago en &quot;Pagos de locales&quot;.</Txt>
      ) : null}
    </Tarjeta>
  );
}

export default function AdminLocales() {
  const locales = useLocalesAdmin();
  const fotos = useFotosLocales();
  const [buscar, setBuscar] = useState('');
  const q = buscar.trim().toLowerCase();
  const lista = (locales.data ?? []).filter(
    (l) => !q || l.nombre.toLowerCase().includes(q) || l.zona.toLowerCase().includes(q),
  );
  return (
    <AdminPantalla titulo="Locales" subtitulo={`${locales.data?.length ?? 0} locales aliados`} consulta={locales}>
      <TextInput
        value={buscar}
        onChangeText={setBuscar}
        placeholder="Buscar por nombre o zona"
        placeholderTextColor={colors.marronSuave}
        style={adminStyles.input}
      />
      {lista.length ? lista.map((l) => <Local key={l.id} l={l} fotos={fotos.data?.get(l.id)} />) : <Vacio>No hay locales que coincidan.</Vacio>}
    </AdminPantalla>
  );
}
