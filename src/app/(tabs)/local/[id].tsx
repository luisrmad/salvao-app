import { router, useLocalSearchParams } from 'expo-router';
import { ChevronLeft, Clock, Heart, MapPin, Share as ShareIcon, ShoppingBag, Star } from 'lucide-react-native';
import { Linking, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppState } from '@/app-state';
import { Card, CircleBtn, Foto, LocalAvatar, Pill, Prices, proximamente, scrollDefaults, Txt } from '@/components/ui';
import { cajasDeLocal, descuento, getLocal, resenas, ventana } from '@/data';
import { colors, radius, screenPadding } from '@/theme';

export default function LocalScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { esFavorito, alternarFavorito } = useAppState();
  const local = getLocal(id);
  const cajas = cajasDeLocal(local.id);
  const favorito = esFavorito(local.id);

  return (
    <ScrollView {...scrollDefaults} contentContainerStyle={styles.content}>
      <Foto color={local.color} label="FOTO REAL DEL LOCAL" height={190 + insets.top} style={styles.foto}>
        <View style={[styles.actions, { top: insets.top + 8 }]}>
          <CircleBtn icon={ChevronLeft} label="Volver" onPress={() => router.back()} />
          <View style={styles.row}>
            <CircleBtn
              icon={ShareIcon}
              label="Compartir"
              onPress={() => Share.share({ message: `Mira ${local.nombre} en Salvao` })}
            />
            <CircleBtn
              icon={Heart}
              label={favorito ? 'Quitar de favoritos' : 'Agregar a favoritos'}
              fill={favorito ? colors.coral : undefined}
              onPress={() => alternarFavorito(local.id)}
            />
          </View>
        </View>
      </Foto>

      <View style={styles.body}>
        <View style={styles.avatarBorde}>
          <LocalAvatar local={local} size={72} />
        </View>
        <Txt variant="display">{local.nombre}</Txt>
        <Txt variant="muted">
          {local.tipo} · {local.zona}
        </Txt>
        <View style={styles.pills}>
          <Pill>
            <Star size={11} color={colors.marron} fill={colors.marron} /> {local.rating} · {local.resenas} reseñas
          </Pill>
          <Pill background={colors.verdeClaro} color={colors.verde}>
            Puesto {local.puestoTop} del Top 10
          </Pill>
        </View>

        <Card style={styles.info}>
          <View style={styles.infoRow}>
            <MapPin size={18} color={colors.coral} />
            <Txt style={styles.flex}>
              {local.direccion} · {local.distancia}
            </Txt>
            <Pressable
              hitSlop={8}
              onPress={() => Linking.openURL(`https://maps.apple.com/?daddr=${local.lat},${local.lng}`)}>
              <Txt variant="link">Cómo llegar</Txt>
            </Pressable>
          </View>
          <View style={styles.infoRow}>
            <Clock size={18} color={colors.coral} />
            <Txt style={styles.flex}>{local.horario}</Txt>
          </View>
          <View style={styles.infoRow}>
            <ShoppingBag size={18} color={colors.coral} />
            <Txt style={styles.flex}>Retiras en el mostrador · Te la dan empacada</Txt>
          </View>
        </Card>

        <View style={styles.sectionRow}>
          <Txt variant="h2">Cajas de hoy</Txt>
          <Txt variant="muted">
            {cajas.length} {cajas.length === 1 ? 'disponible' : 'disponibles'}
          </Txt>
        </View>
        {cajas.length === 0 ? <Txt variant="muted">Este local no tiene cajas publicadas hoy.</Txt> : null}
        {cajas.map((caja) => (
          <Pressable
            key={caja.id}
            onPress={() => router.push({ pathname: '/caja/[id]', params: { id: caja.id } })}
            style={styles.caja}>
            <View style={styles.cajaTop}>
              <View style={styles.flex}>
                <Txt variant="h3">{caja.nombre}</Txt>
                <Txt variant="muted">{caja.descripcion}</Txt>
              </View>
              <Pill background={colors.mango}>-{descuento(caja)}%</Pill>
            </View>
            <View style={styles.cajaFooter}>
              <Txt variant="small" color={caja.quedan === 1 ? colors.rojoPrecio : undefined} style={styles.flex}>
                {ventana(caja)} · {caja.quedan === 1 ? 'Última' : `Quedan ${caja.quedan}`}
              </Txt>
              <Prices caja={caja} />
            </View>
          </Pressable>
        ))}

        <View style={styles.sectionRow}>
          <Txt variant="h2">Lo que dicen</Txt>
          <Pressable onPress={proximamente} hitSlop={8}>
            <Txt variant="link">Ver las {local.resenas}</Txt>
          </Pressable>
        </View>
        {resenas.map((resena) => (
          <View key={resena.autor} style={styles.resena}>
            <View style={styles.resenaTop}>
              <Txt variant="bodyBold">{resena.autor}</Txt>
              <Txt variant="small">{resena.fecha}</Txt>
            </View>
            <Txt>{resena.texto}</Txt>
          </View>
        ))}
        <Txt variant="small">Reseñas de ejemplo</Txt>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: 8 },
  content: { paddingBottom: 24 },
  foto: { alignItems: 'flex-end' },
  actions: {
    position: 'absolute',
    left: screenPadding,
    right: screenPadding,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  body: { paddingHorizontal: screenPadding, gap: 4 },
  avatarBorde: {
    alignSelf: 'flex-start',
    marginTop: -40,
    marginBottom: 8,
    padding: 4,
    borderRadius: 24,
    backgroundColor: colors.crema,
  },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  info: { gap: 12, marginTop: 14 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 22,
    marginBottom: 8,
  },
  caja: {
    gap: 10,
    padding: 14,
    marginBottom: 10,
    borderRadius: radius.card,
    backgroundColor: colors.blanco,
    borderWidth: 1,
    borderColor: colors.borde,
  },
  cajaTop: { flexDirection: 'row', gap: 8 },
  cajaFooter: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  resena: {
    gap: 4,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borde,
  },
  resenaTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
});
