import { router, useLocalSearchParams } from 'expo-router';
import * as Linking from 'expo-linking';
import {
  ChevronLeft,
  Clock,
  Heart,
  MapPin,
  MessageCircle,
  Share as ShareIcon,
  ShoppingBag,
  Star,
} from 'lucide-react-native';
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Cargando, ErrorCarga } from '@/components/estado';
import { ResenaItem } from '@/components/resena-item';
import { Card, CircleBtn, Foto, LocalAvatar, Pill, Prices, scrollDefaults, Txt } from '@/components/ui';
import { descuento, ventana } from '@/data';
import { useCatalogo, useResenasLocal } from '@/lib/catalogo';
import { comoLlegar, escribirAlLocal } from '@/lib/contacto';
import { useFavoritos } from '@/lib/ordenes';
import { colors, radius, screenPadding } from '@/theme';

export default function LocalScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { esFavorito, alternarFavorito } = useFavoritos();
  const { getLocal, cajasDeLocal, cargando, error, recargar } = useCatalogo();
  const { data: resenas } = useResenasLocal(id);

  if (cargando) return <Cargando />;
  const local = getLocal(id);
  if (error) return <ErrorCarga error={error} reintentar={recargar} />;
  if (!local) return <ErrorCarga error={new Error('Este local no está disponible en Salvao.')} reintentar={recargar} />;

  const cajas = cajasDeLocal(local.id);
  const favorito = esFavorito(local.id);
  const enlace = Linking.createURL(`/local/${local.id}`);

  return (
    <ScrollView {...scrollDefaults} contentContainerStyle={styles.content}>
      <Foto color={local.color} local={local} emojiSize={56} height={190 + insets.top} style={styles.foto}>
        <View style={[styles.actions, { top: insets.top + 8 }]}>
          <CircleBtn icon={ChevronLeft} label="Volver" onPress={() => router.back()} />
          <View style={styles.row}>
            <CircleBtn
              icon={ShareIcon}
              label="Compartir"
              onPress={() => Share.share({ message: `Mira las cajas sorpresa de ${local.nombre} en Salvao: ${enlace}` })}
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
          {local.resenas > 0 ? (
            <Pill>
              <Star size={11} color={colors.marron} fill={colors.marron} /> {local.rating.toFixed(1)} · {local.resenas}{' '}
              {local.resenas === 1 ? 'reseña' : 'reseñas'}
            </Pill>
          ) : (
            <Pill>Nuevo en Salvao</Pill>
          )}
          {local.puestoTop ? (
            <Pill background={colors.verdeClaro} color={colors.verde}>
              Puesto {local.puestoTop} del Top 10
            </Pill>
          ) : null}
        </View>

        <Card style={styles.info}>
          <View style={styles.infoRow}>
            <MapPin size={18} color={colors.coral} />
            <Txt style={styles.flex}>{[local.direccion, local.distancia].filter(Boolean).join(' · ')}</Txt>
            <Pressable hitSlop={8} onPress={() => comoLlegar(local)}>
              <Txt variant="link">Cómo llegar</Txt>
            </Pressable>
          </View>
          {local.horario ? (
            <View style={styles.infoRow}>
              <Clock size={18} color={colors.coral} />
              <Txt style={styles.flex}>{local.horario}</Txt>
            </View>
          ) : null}
          {local.whatsapp ? (
            <View style={styles.infoRow}>
              <MessageCircle size={18} color={colors.coral} />
              <Txt style={styles.flex}>¿Dudas sobre alergias o ingredientes?</Txt>
              <Pressable
                hitSlop={8}
                onPress={() => escribirAlLocal(local, `Hola ${local.nombre}, te escribo desde Salvao. `)}>
                <Txt variant="link">Escribir</Txt>
              </Pressable>
            </View>
          ) : null}
          <View style={styles.infoRow}>
            <ShoppingBag size={18} color={colors.coral} />
            <Txt style={styles.flex}>Retiras en el mostrador · Te la dan empacada</Txt>
          </View>
        </Card>

        <View style={styles.sectionRow}>
          <Txt variant="h2">Cajas disponibles</Txt>
          <Txt variant="muted">
            {cajas.length} {cajas.length === 1 ? 'disponible' : 'disponibles'}
          </Txt>
        </View>
        {cajas.length === 0 ? (
          <Txt variant="muted">
            Este local no tiene cajas publicadas ahora. Guárdalo en favoritos para encontrarlo rápido.
          </Txt>
        ) : null}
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
          {(resenas?.length ?? 0) > 3 ? (
            <Pressable
              onPress={() => router.push({ pathname: '/resenas/[id]', params: { id: local.id } })}
              hitSlop={8}>
              <Txt variant="link">Ver las {resenas?.length}</Txt>
            </Pressable>
          ) : null}
        </View>
        {resenas?.length === 0 ? <Txt variant="muted">Todavía no tiene reseñas.</Txt> : null}
        {resenas?.slice(0, 3).map((resena) => (
          <ResenaItem key={resena.id} resena={resena} />
        ))}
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
});
