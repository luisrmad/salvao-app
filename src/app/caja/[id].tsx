import * as Linking from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Clock,
  Heart,
  MessageSquare,
  Minus,
  Package,
  Plus,
  Share as ShareIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CajaAgotada } from '@/components/caja-agotada';
import { Cargando } from '@/components/estado';
import {
  BottomBar,
  Btn,
  Card,
  CircleBtn,
  Foto,
  LocalAvatar,
  NumberBullet,
  Pill,
  scrollDefaults,
  Txt,
} from '@/components/ui';
import { bolivares, descuento, textoTasa, usd } from '@/data';
import { useCatalogo, useTasa } from '@/lib/catalogo';
import { useFavoritos } from '@/lib/ordenes';
import { colors, fonts, radius, screenPadding } from '@/theme';

export default function CajaScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { esFavorito, alternarFavorito } = useFavoritos();
  const { getCaja, getLocal, cargando } = useCatalogo();
  const { tasa } = useTasa();
  const [cantidad, setCantidad] = useState(1);
  const caja = getCaja(id);
  const local = caja ? getLocal(caja.localId) : undefined;

  if (cargando) return <Cargando />;
  if (!caja || !local || caja.quedan <= 0) return <CajaAgotada localId={local?.id} />;

  const favorito = esFavorito(local.id);
  const diaTexto = caja.dia === 'hoy' ? 'hoy' : 'mañana';

  return (
    <View style={styles.screen}>
      <ScrollView {...scrollDefaults} contentContainerStyle={styles.content}>
        <Foto color={local.color} local={local} emojiSize={56} height={190 + insets.top}>
          <View style={[styles.actions, { top: insets.top + 8 }]}>
            <CircleBtn icon={ChevronLeft} label="Volver" onPress={() => router.back()} />
            <View style={styles.row}>
              <CircleBtn
                icon={ShareIcon}
                label="Compartir"
                onPress={() =>
                  Share.share({
                    message: `Mira esta caja de ${local.nombre} en Salvao: ${caja.nombre} a ${usd(caja.precio)}. ${Linking.createURL(`/caja/${caja.id}`)}`,
                  })
                }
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
          <View style={styles.badges}>
            <Pill background={colors.mango}>-{descuento(caja)}%</Pill>
            <Pill background={colors.marron} color={colors.blanco}>
              {caja.quedan === 1 ? 'ÚLTIMA' : `QUEDAN ${caja.quedan}`}
            </Pill>
          </View>

          <Pressable
            style={styles.local}
            onPress={() => router.navigate({ pathname: '/local/[id]', params: { id: local.id } })}>
            <LocalAvatar local={local} />
            <View style={styles.flex}>
              <Txt variant="h3">{local.nombre}</Txt>
              <Txt variant="muted">
                {local.resenas > 0 ? `${local.rating} · ${local.resenas} reseñas · ` : 'Nuevo en Salvao · '}
                {local.zona}
                {local.distancia ? ` · ${local.distancia}` : ''}
              </Txt>
            </View>
            <ChevronRight size={20} color={colors.marronSuave} />
          </Pressable>

          <Txt variant="display">{caja.nombre}</Txt>
          <View style={styles.precios}>
            <Txt style={styles.precio}>{usd(caja.precio)}</Txt>
            <Txt variant="muted" style={styles.tachado}>
              {usd(caja.precioVitrina)}
            </Txt>
            {tasa ? <Txt variant="muted">{bolivares(caja.precio, tasa)}</Txt> : null}
          </View>
          {tasa ? <Txt variant="small">{textoTasa(tasa)}</Txt> : null}

          <Card style={styles.retiro}>
            <View style={styles.reloj}>
              <Clock size={22} color={colors.rojoPrecio} />
            </View>
            <View style={styles.flex}>
              <Txt variant="h3">
                Retiro {diaTexto}, {caja.inicio} a {caja.fin}
              </Txt>
              <Txt variant="muted">Llega cuando puedas dentro de ese horario</Txt>
            </View>
          </Card>

          <Card style={styles.bloque}>
            <View style={styles.bloqueTitulo}>
              <Package size={18} color={colors.marron} />
              <Txt variant="h3">¿Por qué es sorpresa?</Txt>
            </View>
            <Txt variant="bodyBold">Déjate sorprender con comida rica.</Txt>
            <Txt variant="muted">
              El local arma la caja con productos que tiene disponibles. Siempre vale al menos{' '}
              {usd(caja.precioVitrina)} en vitrina, pero el contenido cambia cada día.
            </Txt>
          </Card>

          <Card style={styles.bloque}>
            <View style={styles.bloqueTitulo}>
              <MessageSquare size={18} color={colors.marron} />
              <Txt variant="h3">Lo que dice el local</Txt>
            </View>
            <View style={styles.cita}>
              <Txt>{caja.descripcion ? `“${caja.descripcion}”` : 'El local no agregó una descripción.'}</Txt>
            </View>
          </Card>

          <View style={styles.alergias}>
            <View style={styles.bloqueTitulo}>
              <AlertTriangle size={18} color={colors.marron} />
              <Txt variant="h3">Alergias e intolerancias</Txt>
            </View>
            <Txt variant="muted">
              Como es una caja sorpresa, su contenido cambia cada día y puede incluir gluten, lácteos, huevo, frutos
              secos, maní, soya, pescado, mariscos u otros alérgenos. Ni el local ni Salvao pueden garantizar qué traerá
              ni que esté libre de trazas. Si tienes una alergia o intolerancia alimentaria, te recomendamos no comprar
              cajas sorpresa.
            </Txt>
          </View>

          <Card style={styles.bloque}>
            <Txt variant="h3">Cómo funciona</Txt>
            <View style={styles.paso}>
              <NumberBullet n={1} />
              <Txt style={styles.flex}>Reservas y le pagas directo al local por Pago Móvil o Zelle.</Txt>
            </View>
            <View style={styles.paso}>
              <NumberBullet n={2} />
              <Txt style={styles.flex}>El local confirma tu pago y te llega el ticket con tu código.</Txt>
            </View>
            <View style={styles.paso}>
              <NumberBullet n={3} />
              <Txt style={styles.flex}>
                Llegas entre {caja.inicio} y {caja.fin}, muestras el código y te llevas tu caja.
              </Txt>
            </View>
          </Card>
        </View>
      </ScrollView>

      <BottomBar>
        <View style={styles.barra}>
          <View style={styles.cantidad}>
            <Pressable
              accessibilityLabel="Quitar una"
              disabled={cantidad === 1}
              onPress={() => setCantidad(cantidad - 1)}
              style={[styles.cantidadBtn, cantidad === 1 && styles.disabled]}>
              <Minus size={18} color={colors.marron} />
            </Pressable>
            <Txt variant="h2" style={styles.cantidadText}>
              {cantidad}
            </Txt>
            <Pressable
              accessibilityLabel="Agregar una"
              disabled={cantidad >= caja.quedan}
              onPress={() => setCantidad(cantidad + 1)}
              style={[styles.cantidadBtn, cantidad >= caja.quedan && styles.disabled]}>
              <Plus size={18} color={colors.marron} />
            </Pressable>
          </View>
          <Btn
            title="Reservar"
            right={usd(caja.precio * cantidad)}
            style={styles.flex}
            onPress={() =>
              router.push({ pathname: '/reservar', params: { cajaId: caja.id, cantidad: String(cantidad) } })
            }
          />
        </View>
      </BottomBar>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.crema },
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: 8 },
  content: { paddingBottom: 24 },
  actions: {
    position: 'absolute',
    left: screenPadding,
    right: screenPadding,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  body: {
    paddingHorizontal: screenPadding,
    gap: 8,
    marginTop: -28,
    paddingTop: 6,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    backgroundColor: colors.crema,
  },
  badges: { flexDirection: 'row', gap: 6, marginTop: 12 },
  local: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 8 },
  precios: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  precio: { fontFamily: fonts.bold, letterSpacing: -0.8, fontSize: 32, lineHeight: 40, color: colors.rojoPrecio },
  tachado: { textDecorationLine: 'line-through' },
  retiro: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8, backgroundColor: colors.mangoClaro },
  reloj: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.blanco,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bloque: { gap: 10 },
  bloqueTitulo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cita: {
    padding: 12,
    borderLeftWidth: 3,
    borderLeftColor: colors.mango,
    borderRadius: 10,
    backgroundColor: colors.crema,
  },
  alergias: {
    gap: 10,
    padding: 16,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.mangoClaro,
    backgroundColor: colors.cremaOscura,
  },
  paso: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  barra: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cantidad: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 5,
    borderRadius: radius.button,
    backgroundColor: colors.arena,
  },
  cantidadBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.blanco,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.45 },
  cantidadText: { width: 32, textAlign: 'center' },
});
