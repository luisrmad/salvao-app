import { useState } from 'react';
import { Linking, Pressable, TextInput, View } from 'react-native';

import { Acciones, adminStyles, AdminPantalla, fechaHora, Tarjeta, Vacio } from '@/components/admin-ui';
import { Filas } from '@/components/comercio-ui';
import { Btn, Txt } from '@/components/ui';
import { telefonoLocal, usd } from '@/data';
import { CATEGORIAS, SolicitudAdmin, useAprobarSolicitud, useRechazarSolicitud, useSolicitudesAdmin } from '@/lib/admin';
import { avisar, confirmar } from '@/lib/dialogo';
import { mensajeDeError } from '@/lib/supabase';
import { MEMBRESIA } from '@/plan';
import { colors } from '@/theme';

function Solicitud({ s }: { s: SolicitudAdmin }) {
  const aprobar = useAprobarSolicitud();
  const rechazar = useRechazarSolicitud();
  const [categoria, setCategoria] = useState<string | null>(null);
  const [direccion, setDireccion] = useState('');
  const ocupado = aprobar.isPending || rechazar.isPending;

  const onAprobar = async () => {
    if (!categoria || direccion.trim().length < 5) {
      avisar('Faltan datos', 'Elige la categoría y escribe la dirección del local (la confirmas con el dueño por WhatsApp).');
      return;
    }
    try {
      await aprobar.mutateAsync({ id: s.id, categoria, direccion: direccion.trim() });
      avisar(
        'Local aprobado',
        `${s.nombre} ya puede entrar a su panel con ${s.correo ?? 'su correo'}. Avísale por WhatsApp y pídele que complete sus datos de pago en "Mi local".`,
      );
    } catch (e) {
      avisar('No se pudo aprobar', mensajeDeError(e));
    }
  };

  const onRechazar = async () => {
    const ok = await confirmar('Rechazar solicitud', `¿Rechazar la solicitud de ${s.nombre}?`, 'Rechazar', true);
    if (!ok) return;
    try {
      await rechazar.mutateAsync(s.id);
    } catch (e) {
      avisar('No se pudo rechazar', mensajeDeError(e));
    }
  };

  return (
    <Tarjeta>
      <Txt variant="h2">{s.nombre}</Txt>
      <Txt variant="muted">Recibida el {fechaHora(s.creado_en)}</Txt>
      <Filas
        filas={[
          { label: 'Tipo', valor: s.tipo },
          { label: 'Zona', valor: s.zona },
          { label: 'WhatsApp', valor: telefonoLocal(s.whatsapp) },
          { label: 'Correo de la cuenta', valor: s.correo ?? '—' },
          {
            label: 'Plan',
            valor: `${s.membresia === 'anual' ? `Anual ${usd(MEMBRESIA.anual.precio)}` : `Mensual ${usd(MEMBRESIA.mensual.precio)}`} · cobro ${s.ciclo_cobro}`,
          },
        ]}
      />
      <Btn
        title="Escribirle por WhatsApp"
        kind="outline"
        onPress={() =>
          void Linking.openURL(
            `https://wa.me/${s.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(`¡Hola! Te escribimos de Salvao por la solicitud de ${s.nombre}.`)}`,
          )
        }
      />
      <Txt variant="h3">Categoría en la app</Txt>
      <View style={adminStyles.fila}>
        {CATEGORIAS.map((c) => (
          <Pressable key={c} onPress={() => setCategoria(c)} style={[adminStyles.chip, categoria === c && adminStyles.chipActivo]}>
            <Txt variant="h3" color={categoria === c ? colors.blanco : colors.marron}>
              {c}
            </Txt>
          </Pressable>
        ))}
      </View>
      <Txt variant="h3">Dirección del local</Txt>
      <TextInput
        value={direccion}
        onChangeText={setDireccion}
        placeholder="Calle, edificio o centro comercial, referencia"
        placeholderTextColor={colors.marronSuave}
        maxLength={200}
        style={adminStyles.input}
      />
      <Acciones>
        <Btn title="Aprobar local" disabled={ocupado} onPress={() => void onAprobar()} style={adminStyles.boton} />
        <Btn title="Rechazar" kind="outline" disabled={ocupado} onPress={() => void onRechazar()} style={adminStyles.boton} />
      </Acciones>
    </Tarjeta>
  );
}

// Solicitudes de "Únete como aliado" pendientes.
export default function AdminSolicitudes() {
  const solicitudes = useSolicitudesAdmin();
  return (
    <AdminPantalla
      titulo="Solicitudes"
      subtitulo="Locales que quieren unirse. Confirma sus datos por WhatsApp antes de aprobar."
      consulta={solicitudes}>
      {solicitudes.data?.length ? (
        solicitudes.data.map((s) => <Solicitud key={s.id} s={s} />)
      ) : (
        <Vacio>No hay solicitudes pendientes.</Vacio>
      )}
    </AdminPantalla>
  );
}
