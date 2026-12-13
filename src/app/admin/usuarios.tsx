import { useEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { Acciones, adminStyles, AdminPantalla, fechaHora, Tarjeta, Vacio } from '@/components/admin-ui';
import { Filas } from '@/components/comercio-ui';
import { Btn, Pill, Txt } from '@/components/ui';
import { useHistorialAdmin, UsuarioAdmin, useSuspenderUsuario, useUsuariosAdmin } from '@/lib/admin';
import { avisar, confirmar } from '@/lib/dialogo';
import { mensajeDeError } from '@/lib/supabase';
import { colors } from '@/theme';

const ACCION: Record<string, string> = {
  suspender: 'Suspendió',
  reactivar: 'Reactivó',
};

function Usuario({ u }: { u: UsuarioAdmin }) {
  const suspender = useSuspenderUsuario();
  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState('');
  const historial = useHistorialAdmin('usuario', u.id, abierto);
  const suspendido = !!u.suspendido_en;

  const cambiar = async () => {
    if (motivo.trim().length < 5) {
      avisar('Falta el motivo', 'Escribe por qué, en una frase. Queda guardado en el registro.');
      return;
    }
    const ok = await confirmar(
      suspendido ? 'Reactivar cuenta' : 'Suspender cuenta',
      suspendido
        ? `${u.correo} podrá volver a reservar cajas.`
        : `${u.correo} no podrá reservar cajas ni escribir reseñas. Si tenía cajas apartadas sin pagar, se liberan.`,
      suspendido ? 'Reactivar' : 'Suspender',
      !suspendido,
    );
    if (!ok) return;
    try {
      await suspender.mutateAsync({ id: u.id, suspender: !suspendido, motivo: motivo.trim() });
      setMotivo('');
    } catch (e) {
      avisar('No se pudo cambiar', mensajeDeError(e));
    }
  };

  return (
    <Tarjeta destacada={suspendido}>
      <Pressable onPress={() => setAbierto(!abierto)} style={adminStyles.fila}>
        <View style={{ flex: 1 }}>
          <Txt variant="h3">{u.nombre || 'Sin nombre'}</Txt>
          <Txt variant="muted">{u.correo}</Txt>
        </View>
        {suspendido ? <Pill background={colors.rosa}>Suspendido</Pill> : null}
        {u.es_admin ? <Pill background={colors.mangoClaro}>Equipo</Pill> : null}
        {u.es_aliado ? <Pill background={colors.verdeClaro}>Aliado</Pill> : null}
      </Pressable>
      <Filas
        filas={[
          { label: 'Se registró', valor: fechaHora(u.creado_en) },
          { label: 'Cajas reservadas', valor: `${u.ordenes} · ${u.retiradas} retiradas` },
          {
            label: 'Apartadas sin pagar',
            valor: String(u.sin_pagar),
            color: u.sin_pagar >= 3 ? colors.coral : undefined,
          },
          { label: 'Reseñas', valor: u.resenas_ocultas ? `${u.resenas} · ${u.resenas_ocultas} ocultas` : String(u.resenas) },
          { label: 'Reportes que hizo', valor: String(u.reportes) },
        ]}
      />
      {suspendido && u.motivo_suspension ? <Txt variant="small">Motivo: {u.motivo_suspension}</Txt> : null}
      {abierto ? (
        <>
          {!u.es_admin ? (
            <>
              <TextInput
                value={motivo}
                onChangeText={setMotivo}
                maxLength={300}
                placeholder={suspendido ? 'Motivo para reactivar' : 'Motivo (ej. comprobantes de pago falsos)'}
                placeholderTextColor={colors.marronSuave}
                style={adminStyles.input}
              />
              <Acciones>
                <Btn
                  title={suspendido ? 'Reactivar cuenta' : 'Suspender cuenta'}
                  kind={suspendido ? 'dark' : 'outline'}
                  disabled={suspender.isPending}
                  onPress={() => void cambiar()}
                />
              </Acciones>
            </>
          ) : (
            <Txt variant="small">Es parte del equipo. Para suspenderlo, primero quítale el acceso de admin.</Txt>
          )}
          {historial.data?.length ? (
            <View style={{ gap: 4 }}>
              <Txt variant="h3">Registro</Txt>
              {historial.data.map((h) => (
                <Txt key={h.creado_en} variant="small">
                  {fechaHora(h.creado_en)} · {ACCION[h.accion] ?? h.accion} ({h.admin}){h.motivo ? `: ${h.motivo}` : ''}
                </Txt>
              ))}
            </View>
          ) : null}
        </>
      ) : (
        <Pressable onPress={() => setAbierto(true)} hitSlop={8}>
          <Txt variant="link">{suspendido ? 'Reactivar o ver registro' : 'Suspender o ver registro'}</Txt>
        </Pressable>
      )}
    </Tarjeta>
  );
}

export default function AdminUsuarios() {
  const [texto, setTexto] = useState('');
  const [buscar, setBuscar] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setBuscar(texto.trim()), 350);
    return () => clearTimeout(t);
  }, [texto]);
  const usuarios = useUsuariosAdmin(buscar);
  const lista = usuarios.data ?? [];

  return (
    <AdminPantalla
      titulo="Usuarios"
      subtitulo="Busca a quien use la app. Solo ves lo necesario para resolver problemas.">
      <TextInput
        value={texto}
        onChangeText={setTexto}
        placeholder="Buscar por correo o nombre"
        placeholderTextColor={colors.marronSuave}
        autoCapitalize="none"
        style={adminStyles.input}
      />
      {usuarios.isLoading ? <Txt variant="muted">Buscando…</Txt> : null}
      {usuarios.error ? <Txt color={colors.coral}>{mensajeDeError(usuarios.error)}</Txt> : null}
      {!usuarios.isLoading && !usuarios.error && !lista.length ? <Vacio>No hay usuarios que coincidan.</Vacio> : null}
      {lista.map((u) => (
        <Usuario key={u.id} u={u} />
      ))}
      {lista.length === 100 ? <Txt variant="small">Se muestran los primeros 100. Escribe más para afinar.</Txt> : null}
    </AdminPantalla>
  );
}
