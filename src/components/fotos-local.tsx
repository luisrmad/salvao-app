import * as ImagePicker from 'expo-image-picker';
import { Camera, Store } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, View } from 'react-native';

import { Txt } from '@/components/ui';
import { avisar } from '@/lib/dialogo';
import { mensajeDeError, supabase } from '@/lib/supabase';
import { colors } from '@/theme';

export type CampoFoto = 'logo_url' | 'foto_url';

const MAX_BYTES = 5 * 1024 * 1024;

// Elige una imagen y la sube al bucket público "locales", en la carpeta del local. Devuelve la URL pública.
async function elegirYSubir(localId: string, campo: CampoFoto): Promise<string | null> {
  const r = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.8,
    allowsEditing: true,
    aspect: campo === 'logo_url' ? [1, 1] : [4, 3],
  });
  if (r.canceled || !r.assets[0]) return null;
  const foto = r.assets[0];
  const tipo = foto.mimeType && /^image\/(jpeg|png|webp)$/.test(foto.mimeType) ? foto.mimeType : 'image/jpeg';
  const datos = await (await fetch(foto.uri)).arrayBuffer();
  if (datos.byteLength > MAX_BYTES) throw new Error('La foto pesa más de 5 MB. Prueba con una más liviana.');
  const extension = tipo === 'image/png' ? 'png' : tipo === 'image/webp' ? 'webp' : 'jpg';
  const ruta = `${localId}/${campo === 'logo_url' ? 'logo' : 'fachada'}-${Date.now()}.${extension}`;
  const { error } = await supabase.storage.from('locales').upload(ruta, datos, { contentType: tipo, upsert: false });
  if (error) throw error;
  return supabase.storage.from('locales').getPublicUrl(ruta).data.publicUrl;
}

function Foto({
  titulo,
  ayuda,
  url,
  cuadrada,
  puedeEditar,
  onElegir,
}: {
  titulo: string;
  ayuda: string;
  url: string | null;
  cuadrada?: boolean;
  puedeEditar: boolean;
  onElegir: () => Promise<void>;
}) {
  const [subiendo, setSubiendo] = useState(false);
  const elegir = async () => {
    setSubiendo(true);
    try {
      await onElegir();
    } finally {
      setSubiendo(false);
    }
  };
  return (
    <View style={styles.item}>
      <Pressable
        disabled={!puedeEditar || subiendo}
        onPress={() => void elegir()}
        accessibilityRole="button"
        accessibilityLabel={`${url ? 'Cambiar' : 'Subir'} ${titulo.toLowerCase()}`}
        style={[styles.marco, cuadrada ? styles.cuadrada : styles.ancha]}>
        {url ? (
          <Image source={{ uri: url }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        ) : (
          <View style={styles.vacio}>
            {cuadrada ? <Store size={28} color={colors.marronSuave} /> : <Camera size={28} color={colors.marronSuave} />}
          </View>
        )}
        {subiendo ? (
          <View style={styles.cargando}>
            <ActivityIndicator color={colors.blanco} />
          </View>
        ) : null}
      </Pressable>
      <View style={styles.textos}>
        <Txt variant="h3">
          {titulo}
          <Txt variant="h3" color={colors.rojoPrecio}>{' *'}</Txt>
        </Txt>
        <Txt variant="small">{ayuda}</Txt>
        {puedeEditar ? (
          <Txt variant="link" onPress={() => void elegir()}>
            {url ? 'Cambiar foto' : 'Subir foto'}
          </Txt>
        ) : null}
      </View>
    </View>
  );
}

// Logo y foto de la fachada del local. Los usa el panel del local (dueño) y el admin.
export function FotosLocal({
  localId,
  logoUrl,
  fotoUrl,
  puedeEditar,
  guardar,
}: {
  localId: string;
  logoUrl: string | null;
  fotoUrl: string | null;
  puedeEditar: boolean;
  guardar: (campo: CampoFoto, url: string) => Promise<void>;
}) {
  const subir = (campo: CampoFoto) => async () => {
    try {
      const url = await elegirYSubir(localId, campo);
      if (url) await guardar(campo, url);
    } catch (e) {
      avisar('No pudimos subir la foto', mensajeDeError(e));
    }
  };
  return (
    <View style={styles.lista}>
      <Foto
        titulo="Logo"
        ayuda="Obligatorio para publicar. Es la foto de perfil del local en la app; mejor cuadrado y con fondo claro."
        url={logoUrl}
        cuadrada
        puedeEditar={puedeEditar}
        onElegir={subir('logo_url')}
      />
      <Foto
        titulo="Foto del local por fuera"
        ayuda="Obligatoria para publicar. Sale en las tarjetas de tus cajas y ayuda al cliente a reconocer el local al retirar."
        url={fotoUrl}
        puedeEditar={puedeEditar}
        onElegir={subir('foto_url')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  lista: { gap: 16 },
  item: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  marco: {
    overflow: 'hidden',
    backgroundColor: colors.cremaOscura,
    borderWidth: 1,
    borderColor: colors.borde,
    borderStyle: 'dashed',
  },
  cuadrada: { width: 84, height: 84, borderRadius: 22 },
  ancha: { width: 112, height: 84, borderRadius: 16 },
  vacio: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  cargando: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(74,42,32,0.45)', alignItems: 'center', justifyContent: 'center' },
  textos: { flex: 1, gap: 4 },
});
