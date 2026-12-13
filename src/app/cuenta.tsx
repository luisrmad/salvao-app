import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Avatar, AVATARES, nombreAvatar } from '@/components/avatares';
import { Header } from '@/components/header';
import { BottomBar, Btn, scrollDefaults, Txt } from '@/components/ui';
import { telefonoE164, telefonoLocal } from '@/data';
import { useAuth } from '@/lib/auth';
import { mensajeDeError, supabase } from '@/lib/supabase';
import { colors, fonts, radius, screenPadding } from '@/theme';

const COLORES_AVATAR = ['#FFB400', '#FFE3A8', '#FCE6E4', '#E3F0E6', '#DEE7D0', '#E6DDF0', '#D7E8F5', '#F3EADD'];

// C27 · Información de cuenta (incluye C26: personalizar avatar, y borrar la cuenta).
export default function Cuenta() {
  const { session, perfil, salir } = useAuth();
  const queryClient = useQueryClient();
  const [nombre, setNombre] = useState(perfil?.nombre ?? '');
  const [telefono, setTelefono] = useState(telefonoLocal(perfil?.telefono));
  const [color, setColor] = useState(perfil?.avatar_color ?? COLORES_AVATAR[0]);
  const [avatar, setAvatar] = useState(perfil?.avatar ?? 'chiguire');
  const [guardando, setGuardando] = useState(false);

  const telefonoNuevo = telefono.trim() ? telefonoE164(telefono) : null;
  const telefonoValido = !telefono.trim() || !!telefonoNuevo;
  const cambio =
    nombre.trim() !== (perfil?.nombre ?? '') ||
    (telefonoNuevo ?? null) !== (perfil?.telefono ?? null) ||
    color !== perfil?.avatar_color ||
    avatar !== (perfil?.avatar ?? 'chiguire');

  const guardar = async () => {
    if (!session) return;
    setGuardando(true);
    const { error } = await supabase
      .from('perfiles')
      .update({ nombre: nombre.trim().slice(0, 60) || null, telefono: telefonoNuevo, avatar, avatar_color: color })
      .eq('id', session.user.id);
    setGuardando(false);
    if (error) {
      Alert.alert('No pudimos guardar', mensajeDeError(error));
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ['perfil'] });
    router.back();
  };

  const borrarDeVerdad = async () => {
    if (!session) return;
    try {
      // Primero las fotos de reportes (si hay), luego la cuenta.
      const carpeta = session.user.id;
      const { data: fotos } = await supabase.storage.from('reportes').list(carpeta);
      if (fotos?.length) await supabase.storage.from('reportes').remove(fotos.map((f) => `${carpeta}/${f.name}`));
      const { error } = await supabase.rpc('borrar_mi_cuenta');
      if (error) throw error;
      await salir();
      router.replace('/');
    } catch (e) {
      Alert.alert('No pudimos borrar tu cuenta', mensajeDeError(e));
    }
  };

  const borrar = () =>
    Alert.alert(
      '¿Borrar tu cuenta?',
      'Se borran tu perfil, favoritos, reseñas y crédito por panas. Esto no se puede deshacer. Las ventas quedan registradas para el local, sin tus datos.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Borrar mi cuenta', style: 'destructive', onPress: () => void borrarDeVerdad() },
      ]
    );

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <Header titulo="Información de cuenta" />
      <ScrollView {...scrollDefaults} contentContainerStyle={styles.content}>
        <View style={styles.avatar}>
          <Avatar id={avatar} size={104} background={color} />
          <Txt variant="h2" style={styles.avatarNombre}>
            {nombreAvatar(avatar)}
          </Txt>
        </View>
        <Txt variant="label">ESCOGE TU ANIMAL</Txt>
        <View style={styles.animales}>
          {AVATARES.map((a) => {
            const activo = a.id === avatar;
            return (
              <Pressable
                key={a.id}
                accessibilityRole="button"
                accessibilityState={{ selected: activo }}
                accessibilityLabel={a.nombre}
                onPress={() => setAvatar(a.id)}
                style={[styles.animal, activo && styles.animalActivo]}>
                <Avatar id={a.id} size={60} background={activo ? color : colors.cremaOscura} />
                <Txt variant="small" color={colors.marron} style={styles.animalNombre} numberOfLines={2}>
                  {a.nombre}
                </Txt>
              </Pressable>
            );
          })}
        </View>
        <Txt variant="label">COLOR DE FONDO</Txt>
        <View style={styles.colores}>
          {COLORES_AVATAR.map((c) => (
            <Pressable
              key={c}
              accessibilityLabel={`Color ${c}`}
              onPress={() => setColor(c)}
              style={[styles.color, { backgroundColor: c }, color === c && styles.colorActivo]}>
              {color === c ? <Check size={18} color={colors.marron} /> : null}
            </Pressable>
          ))}
        </View>

        <Txt variant="label">NOMBRE</Txt>
        <TextInput
          value={nombre}
          onChangeText={setNombre}
          placeholder="Tu nombre y apellido"
          placeholderTextColor={colors.marronSuave}
          autoComplete="name"
          maxLength={60}
          style={styles.input}
        />
        <Txt variant="small">En tus reseñas se ve solo tu nombre y la inicial del apellido.</Txt>

        <Txt variant="label">TELÉFONO</Txt>
        <TextInput
          value={telefono}
          onChangeText={setTelefono}
          placeholder="0414 123 4567"
          placeholderTextColor={colors.marronSuave}
          keyboardType="phone-pad"
          autoComplete="tel"
          style={[styles.input, !telefonoValido && styles.inputError]}
        />
        {!telefonoValido ? (
          <Txt variant="small" color={colors.rojoPrecio}>
            Escribe un número venezolano, por ejemplo 0414 123 4567.
          </Txt>
        ) : (
          <Txt variant="small">Lo usa el local solo si necesita contactarte por tu caja.</Txt>
        )}

        <Txt variant="label">CORREO</Txt>
        <View style={[styles.input, styles.soloLectura]}>
          <Txt>{session?.user.email ?? '—'}</Txt>
        </View>

        <Pressable style={styles.borrar} onPress={borrar}>
          <Txt variant="h3" color={colors.rojoPrecio}>
            Borrar mi cuenta
          </Txt>
        </Pressable>
      </ScrollView>
      <BottomBar>
        <Btn
          title={guardando ? 'Guardando…' : 'Guardar cambios'}
          disabled={!cambio || !telefonoValido || guardando}
          onPress={guardar}
        />
      </BottomBar>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.crema },
  content: { gap: 8, paddingHorizontal: screenPadding, paddingBottom: 24 },
  avatar: { alignItems: 'center', gap: 10, marginBottom: 8 },
  avatarNombre: { textAlign: 'center' },
  animales: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10, marginBottom: 8 },
  animal: {
    width: '31.5%',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderRadius: 18,
    backgroundColor: colors.blanco,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  animalActivo: { borderColor: colors.marron },
  animalNombre: { textAlign: 'center', fontSize: 11, lineHeight: 14, minHeight: 28 },
  colores: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 8 },
  color: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.borde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorActivo: { borderWidth: 2, borderColor: colors.marron },
  input: {
    height: 52,
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.marron,
  },
  inputError: { borderColor: colors.rojoPrecio },
  soloLectura: { backgroundColor: colors.arena },
  borrar: { alignSelf: 'center', padding: 12, marginTop: 24 },
});
