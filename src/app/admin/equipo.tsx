import { Acciones, AdminPantalla, Tarjeta } from '@/components/admin-ui';
import { Btn, Pill, Txt } from '@/components/ui';
import { MiembroEquipo, useEquipoAdmin, useReiniciarSegundoFactor } from '@/lib/admin';
import { avisar, confirmar } from '@/lib/dialogo';
import { mensajeDeError } from '@/lib/supabase';
import { colors } from '@/theme';

function Miembro({ m }: { m: MiembroEquipo }) {
  const reiniciar = useReiniciarSegundoFactor();
  const onReiniciar = async () => {
    const ok = await confirmar(
      'Reiniciar segundo factor',
      `Úsalo solo si ${m.nombre ?? m.correo} perdió o cambió su teléfono y te lo pidió en persona o por llamada. Se le cierra la sesión y, al volver a entrar, configura Google Authenticator de nuevo.`,
      'Reiniciar',
      true,
    );
    if (!ok) return;
    try {
      await reiniciar.mutateAsync(m.id);
      avisar('Listo', 'Ya puede entrar y configurar su app de autenticación otra vez.');
    } catch (e) {
      avisar('No se pudo reiniciar', mensajeDeError(e));
    }
  };
  return (
    <Tarjeta>
      <Txt variant="h3">
        {m.nombre ?? 'Sin nombre'}
        {m.soy_yo ? ' (tú)' : ''}
      </Txt>
      <Txt variant="muted">{m.correo}</Txt>
      <Pill background={m.con_segundo_factor ? colors.verdeClaro : colors.rosa}>
        {m.con_segundo_factor ? 'Segundo factor activo' : 'Aún no configura el segundo factor'}
      </Pill>
      {!m.soy_yo && m.con_segundo_factor ? (
        <Acciones>
          <Btn title="Reiniciar su segundo factor" kind="outline" disabled={reiniciar.isPending} onPress={() => void onReiniciar()} />
        </Acciones>
      ) : null}
    </Tarjeta>
  );
}

export default function AdminEquipo() {
  const equipo = useEquipoAdmin();
  return (
    <AdminPantalla
      titulo="Equipo"
      subtitulo="Personas que pueden entrar a este panel. Conviene que haya al menos dos."
      consulta={equipo}>
      {(equipo.data ?? []).map((m) => (
        <Miembro key={m.id} m={m} />
      ))}
      <Txt variant="small">
        Para sumar a alguien al equipo: que entre una vez a la app con su correo y luego se le da acceso desde el SQL
        Editor de Supabase (ver supabase/README-salvao.md). Se hace a mano a propósito, para que nadie pueda volverse
        admin desde la web.
      </Txt>
    </AdminPantalla>
  );
}
