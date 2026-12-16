import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { anchoPanel, VolverHeader } from '@/components/comercio-ui';
import { Cargando } from '@/components/estado';
import { FotosLocal } from '@/components/fotos-local';
import { Btn, Card, Etiqueta, scrollDefaults, Txt } from '@/components/ui';
import { telefonoE164, telefonoLocal } from '@/data';
import { useAuth } from '@/lib/auth';
import { LocalPropio, useActualizarLocal, useComercio, useMisLocales } from '@/lib/comercio';
import { avisar } from '@/lib/dialogo';
import { mensajeDeError } from '@/lib/supabase';
import { MEMBRESIA, precioMembresia } from '@/plan';
import { colors, fonts, radius, screenPadding } from '@/theme';

type Form = {
  nombre: string;
  direccion: string;
  horario: string;
  whatsapp: string;
  pago_movil_banco: string;
  pago_movil_telefono: string;
  pago_movil_rif: string;
  zelle_correo: string;
  titular: string;
  ciclo_cobro: LocalPropio['ciclo_cobro'];
  membresia: LocalPropio['membresia'];
};

function aForm(l: LocalPropio): Form {
  return {
    nombre: l.nombre,
    direccion: l.direccion,
    horario: l.horario ?? '',
    whatsapp: telefonoLocal(l.whatsapp),
    pago_movil_banco: l.pago_movil_banco ?? '',
    pago_movil_telefono: telefonoLocal(l.pago_movil_telefono),
    pago_movil_rif: l.pago_movil_rif ?? '',
    zelle_correo: l.zelle_correo ?? '',
    titular: l.titular ?? '',
    ciclo_cobro: l.ciclo_cobro,
    membresia: l.membresia,
  };
}

function Campo({
  label,
  valor,
  onChange,
  placeholder,
  ayuda,
  error,
  teclado,
  requerido,
}: {
  label: string;
  requerido?: boolean;
  valor: string;
  onChange: (v: string) => void;
  placeholder?: string;
  ayuda?: string;
  error?: boolean;
  teclado?: 'phone-pad' | 'email-address';
}) {
  return (
    <View style={styles.campo}>
      <Etiqueta requerido={requerido}>{label}</Etiqueta>
      <TextInput
        value={valor}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.marronSuave}
        keyboardType={teclado}
        autoCapitalize={teclado === 'email-address' ? 'none' : 'sentences'}
        style={[styles.input, error && styles.inputError]}
      />
      {ayuda ? (
        <Txt variant="small" color={error ? colors.rojoPrecio : undefined}>
          {ayuda}
        </Txt>
      ) : null}
    </View>
  );
}

function Opciones<T extends string>({
  opciones,
  valor,
  onChange,
}: {
  opciones: { valor: T; label: string }[];
  valor: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.opciones}>
      {opciones.map((o) => (
        <Pressable key={o.valor} onPress={() => onChange(o.valor)} style={[styles.opcion, valor === o.valor && styles.opcionActiva]}>
          <Txt variant="h3" color={valor === o.valor ? colors.blanco : colors.marron}>
            {o.label}
          </Txt>
        </Pressable>
      ))}
    </View>
  );
}

// K13 · Datos del local: dirección, horario, WhatsApp y cuentas donde recibe los pagos.
export default function AjustesLocal() {
  const { local, localId } = useComercio();
  const { data: misLocales } = useMisLocales();
  const { session } = useAuth();
  const actualizar = useActualizarLocal();
  const [form, setForm] = useState<Form | null>(null);

  if (!local) return <Cargando />;
  const f = form ?? aForm(local);
  const cambiar = (c: Partial<Form>) => setForm({ ...f, ...c });
  const esDueno = misLocales?.find((l) => l.id === localId)?.rol === 'dueno';

  const whatsapp = f.whatsapp.trim() ? telefonoE164(f.whatsapp) : null;
  const pmTelefono = f.pago_movil_telefono.trim() ? telefonoE164(f.pago_movil_telefono) : null;
  const rifValido = !f.pago_movil_rif.trim() || /^[VEJGP]-?[0-9]{6,9}-?[0-9]?$/i.test(f.pago_movil_rif.trim());
  const correoValido = !f.zelle_correo.trim() || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.zelle_correo.trim());
  const errores = {
    whatsapp: !!f.whatsapp.trim() && !whatsapp,
    pm: !!f.pago_movil_telefono.trim() && !pmTelefono,
    rif: !rifValido,
    correo: !correoValido,
  };
  const valido = !Object.values(errores).some(Boolean) && f.nombre.trim().length >= 2 && f.direccion.trim().length >= 5;

  const guardar = async () => {
    try {
      await actualizar.mutateAsync({
        nombre: f.nombre.trim(),
        direccion: f.direccion.trim(),
        horario: f.horario.trim() || null,
        whatsapp,
        pago_movil_banco: f.pago_movil_banco.trim() || null,
        pago_movil_telefono: pmTelefono,
        pago_movil_rif: f.pago_movil_rif.trim().toUpperCase() || null,
        zelle_correo: f.zelle_correo.trim().toLowerCase() || null,
        titular: f.titular.trim() || null,
        ciclo_cobro: 'mensual',
        membresia: f.membresia,
      });
      setForm(null);
      avisar('Guardado', 'Los cambios ya se ven en la app.');
    } catch (e) {
      avisar('No pudimos guardar', mensajeDeError(e));
    }
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <VolverHeader titulo="Datos del local" />
      <ScrollView {...scrollDefaults} contentContainerStyle={[styles.content, anchoPanel]}>
        {!esDueno ? (
          <Txt variant="muted">Solo el dueño del local puede cambiar estos datos.</Txt>
        ) : null}
        <Card style={styles.gap}>
          <Txt variant="h3">Fotos</Txt>
          <FotosLocal
            localId={local.id}
            logoUrl={local.logo_url}
            fotoUrl={local.foto_url}
            puedeEditar={esDueno}
            guardar={async (campo, url) => {
              await actualizar.mutateAsync({ [campo]: url });
              avisar('Listo', 'La foto ya se ve en la app.');
            }}
          />
        </Card>

        <Card style={styles.gap}>
          <Txt variant="h3">El local</Txt>
          <Campo requerido label="Nombre" valor={f.nombre} onChange={(nombre) => cambiar({ nombre })} />
          <Campo requerido label="Dirección" valor={f.direccion} onChange={(direccion) => cambiar({ direccion })} />
          <Campo
            label="Horario"
            valor={f.horario}
            onChange={(horario) => cambiar({ horario })}
            placeholder="Lun a sáb, 7:00 AM – 7:00 PM"
          />
          <Campo
            label="WhatsApp para clientes"
            valor={f.whatsapp}
            onChange={(v) => cambiar({ whatsapp: v })}
            placeholder="0414 123 4567"
            teclado="phone-pad"
            error={errores.whatsapp}
            ayuda={errores.whatsapp ? 'Escribe un número venezolano.' : 'Los clientes lo usan para preguntarte por su caja.'}
          />
        </Card>

        <Card style={styles.gap}>
          <Txt variant="h3">Dónde te pagan los clientes</Txt>
          <Txt variant="muted">
            Para publicar cajas necesitas el titular y tu Pago Móvil completo (banco, teléfono y RIF o cédula). Zelle es
            opcional: si lo agregas, el cliente podrá escoger cómo pagarte. Solo lo ve un cliente que ya apartó una caja tuya,
            en el momento de pagar. Revisa bien: si un dato está mal, el pago no te llega.
          </Txt>
          <Campo requerido label="Titular" valor={f.titular} onChange={(titular) => cambiar({ titular })} placeholder="Panadería La Esquina C.A." />
          <Campo requerido label="Banco (Pago Móvil)" valor={f.pago_movil_banco} onChange={(v) => cambiar({ pago_movil_banco: v })} placeholder="0102 · Banco de Venezuela" />
          <Campo
            requerido
            label="Teléfono (Pago Móvil)"
            valor={f.pago_movil_telefono}
            onChange={(v) => cambiar({ pago_movil_telefono: v })}
            placeholder="0414 123 4567"
            teclado="phone-pad"
            error={errores.pm}
            ayuda={errores.pm ? 'Escribe un número venezolano.' : undefined}
          />
          <Campo
            requerido
            label="RIF o cédula (Pago Móvil)"
            valor={f.pago_movil_rif}
            onChange={(v) => cambiar({ pago_movil_rif: v })}
            placeholder="J-12345678-9"
            error={errores.rif}
            ayuda={errores.rif ? 'Ejemplo: J-12345678-9 o V-12345678.' : undefined}
          />
          <Campo
            label="Correo de Zelle (opcional)"
            valor={f.zelle_correo}
            onChange={(v) => cambiar({ zelle_correo: v })}
            placeholder="pagos@tulocal.com"
            teclado="email-address"
            error={errores.correo}
            ayuda={errores.correo ? 'Revisa el correo.' : undefined}
          />
        </Card>

        <Card style={styles.gap}>
          <Txt variant="h3">Plan con Salvao</Txt>
          <Txt variant="small">Membresía</Txt>
          <Opciones
            opciones={[
              { valor: 'mensual', label: `${precioMembresia('mensual')} ${MEMBRESIA.mensual.etiqueta}` },
              { valor: 'anual', label: `${precioMembresia('anual')} ${MEMBRESIA.anual.etiqueta}` },
            ]}
            valor={f.membresia}
            onChange={(membresia) => cambiar({ membresia })}
          />
          <Txt variant="small">Te enviamos el estado de cuenta cada mes.</Txt>
          <Txt variant="small">Los cambios de plan aplican desde el próximo período.</Txt>
        </Card>

        <Txt variant="small">
          Los campos con <Txt variant="small" color={colors.rojoPrecio}>*</Txt> son obligatorios.
        </Txt>
        <Txt variant="small">Entraste como {session?.user.email}.</Txt>
        <Btn
          title={actualizar.isPending ? 'Guardando…' : 'Guardar cambios'}
          disabled={!esDueno || !form || !valido || actualizar.isPending}
          onPress={() => void guardar()}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.crema },
  content: { paddingHorizontal: screenPadding, paddingBottom: 32, gap: 14 },
  gap: { gap: 12 },
  campo: { gap: 4 },
  input: {
    height: 50,
    paddingHorizontal: 14,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.marron,
  },
  inputError: { borderColor: colors.rojoPrecio },
  opciones: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  opcion: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
  },
  opcionActiva: { backgroundColor: colors.marron, borderColor: colors.marron },
});
