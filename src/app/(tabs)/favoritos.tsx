import { router } from 'expo-router';
import { Bell, Heart } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppState } from '@/app-state';
import { CircleBtn, Foto, Pill, scrollDefaults, Txt } from '@/components/ui';
import { cajasDeLocal, getLocal, Local, usd, ventana } from '@/data';
import { colors, radius, screenPadding } from '@/theme';

function FavoritoCard({ local, onQuitar }: { local: Local; onQuitar: () => void }) {
  const cajas = cajasDeLocal(local.id);
  const caja = cajas[0];
  const ultima = cajas.length === 1 && caja.quedan === 1;

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/local/[id]', params: { id: local.id } })}
      style={styles.card}>
      <Foto color={caja ? local.color : '#DDCFBF'} label="" height={caja && !ultima ? 120 : 100}>
        <View style={styles.cardTop}>
          {!caja ? (
            <Pill background={colors.marron} color={colors.blanco}>
              Sin cajas hoy
            </Pill>
          ) : ultima ? (
            <Pill background={colors.rosa} color={colors.rojoPrecio}>
              Última caja
            </Pill>
          ) : (
            <Pill background={colors.verde} color={colors.blanco}>
              {cajas.length} {cajas.length === 1 ? 'caja' : 'cajas'} hoy
            </Pill>
          )}
          <CircleBtn icon={Heart} label="Quitar de favoritos" fill={colors.coral} onPress={onQuitar} />
        </View>
      </Foto>
      <View style={styles.cardBody}>
        <View style={styles.flex}>
          <Txt variant="h3">{local.nombre}</Txt>
          <Txt variant="muted">
            {local.zona} · {local.distancia}
            {caja ? ` · ${ventana(caja)}` : ''}
          </Txt>
          {caja ? null : <Txt variant="muted">Suele publicar entre 4:00 y 5:30 PM</Txt>}
        </View>
        {caja ? (
          <View style={styles.precios}>
            <Txt variant="small" style={styles.tachado}>
              {usd(caja.precioVitrina)}
            </Txt>
            <Txt variant="h2" color={colors.rojoPrecio}>
              {usd(caja.precio)}
            </Txt>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

export default function Favoritos() {
  const insets = useSafeAreaInsets();
  const { favoritos, alternarFavorito } = useAppState();
  const [avisos, setAvisos] = useState(true);

  return (
    <ScrollView {...scrollDefaults} contentContainerStyle={[styles.content, { paddingTop: insets.top + 12 }]}>
      <Txt variant="display">Favoritos</Txt>

      <View style={styles.avisos}>
        <Bell size={20} color={colors.marron} />
        <Txt style={styles.flex}>
          Te avisamos apenas {favoritos.length === 1 ? 'tu favorito publique' : `tus ${favoritos.length} favoritos publiquen`} cajas.
        </Txt>
        <Switch
          value={avisos}
          onValueChange={setAvisos}
          trackColor={{ true: colors.verdeOk, false: colors.borde }}
        />
      </View>

      {favoritos.length === 0 ? (
        <Txt variant="muted">Todavía no tienes favoritos. Toca el corazón en un local para guardarlo aquí.</Txt>
      ) : null}
      {favoritos.map((id) => (
        <FavoritoCard key={id} local={getLocal(id)} onQuitar={() => alternarFavorito(id)} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: screenPadding, paddingBottom: 24, gap: 14 },
  avisos: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: radius.card,
    backgroundColor: colors.cremaOscura,
  },
  card: {
    borderRadius: radius.card,
    backgroundColor: colors.blanco,
    borderWidth: 1,
    borderColor: colors.borde,
    overflow: 'hidden',
  },
  cardTop: {
    position: 'absolute',
    top: 10,
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  cardBody: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 },
  precios: { alignItems: 'flex-end' },
  tachado: { textDecorationLine: 'line-through' },
});
