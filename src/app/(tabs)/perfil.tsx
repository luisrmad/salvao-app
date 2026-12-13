import { router } from 'expo-router';
import {
  Bell,
  ChevronRight,
  FileText,
  Flame,
  LayoutDashboard,
  LogOut,
  LucideIcon,
  Mail,
  MessageCircle,
  Pencil,
  Store,
  User,
} from 'lucide-react-native';
import { Alert, Linking, Pressable, RefreshControl, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar, nombreAvatar } from '@/components/avatares';
import { Pill, scrollDefaults, Txt } from '@/components/ui';
import { usd } from '@/data';
import { useAuth } from '@/lib/auth';
import { useMiResumen } from '@/lib/ordenes';
import { SOPORTE } from '@/plan';
import { colors, fonts, radius, screenPadding, sombra } from '@/theme';

type Ajuste = { titulo: string; detalle: string; icon: LucideIcon; onPress: () => void };

// Niveles por cajas rescatadas (C25).
function nivel(cajas: number): string {
  if (cajas >= 50) return 'Chigüire Leyenda';
  if (cajas >= 20) return 'Chigüire Echao';
  if (cajas >= 5) return 'Chigüire Pilas';
  return 'Chigüire Novato';
}

function Grupo({ titulo, items }: { titulo: string; items: Ajuste[] }) {
  return (
    <View style={styles.grupo}>
      <Txt variant="label">{titulo}</Txt>
      <View style={styles.lista}>
        {items.map(({ titulo: nombre, detalle, icon: Icon, onPress }, index) => (
          <Pressable key={nombre} onPress={onPress} style={[styles.item, index > 0 && styles.itemBorde]}>
            <View style={styles.itemIcon}>
              <Icon size={18} color={colors.marron} />
            </View>
            <View style={styles.flex}>
              <Txt>{nombre}</Txt>
              <Txt variant="small">{detalle}</Txt>
            </View>
            <ChevronRight size={18} color={colors.marronSuave} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export default function Perfil() {
  const insets = useSafeAreaInsets();
  const { perfil, salir, referidosActivos } = useAuth();
  const { data: resumen, refetch } = useMiResumen();
  const codigo = perfil?.codigo_referido ?? '';
  const cajas = resumen?.cajas ?? 0;
  const racha = resumen?.racha_semanas ?? 0;

  const cuenta: Ajuste[] = [
    {
      titulo: 'Información de cuenta',
      detalle: 'Nombre, teléfono, correo y borrar cuenta',
      icon: User,
      onPress: () => router.push('/cuenta'),
    },
    {
      titulo: 'Avisos',
      detalle: 'Novedades de tus cajas y tus favoritos',
      icon: Bell,
      onPress: () => router.push('/notificaciones'),
    },
  ];

  const soporte: Ajuste[] = [
    ...(SOPORTE.whatsapp
      ? [
          {
            titulo: 'Ayuda de Salvao por WhatsApp',
            detalle: 'Soporte de la app: pagos, tickets y reportes',
            icon: MessageCircle,
            onPress: () => Linking.openURL(`https://wa.me/${SOPORTE.whatsapp.replace(/\D/g, '')}`),
          },
        ]
      : []),
    ...(SOPORTE.correo
      ? [
          {
            titulo: 'Escríbenos por correo',
            detalle: SOPORTE.correo,
            icon: Mail,
            onPress: () => Linking.openURL(`mailto:${SOPORTE.correo}?subject=${encodeURIComponent('Ayuda con Salvao')}`),
          },
        ]
      : []),
    {
      titulo: 'Registra tu negocio',
      detalle: 'Ofrece tus cajas sorpresa en Salvao',
      icon: Store,
      onPress: () => router.push('/aliado'),
    },
    {
      titulo: 'Entrar al panel de mi local',
      detalle: 'Si ya eres aliado de Salvao',
      icon: LayoutDashboard,
      onPress: () => router.push('/aliado/acceso'),
    },
    { titulo: 'Términos y privacidad', detalle: 'Cómo funciona Salvao y tus datos', icon: FileText, onPress: () => router.push('/legal') },
    {
      titulo: 'Cerrar sesión',
      detalle: perfil?.nombre ?? 'Salir de esta cuenta',
      icon: LogOut,
      onPress: () =>
        Alert.alert('¿Cerrar sesión?', 'Podrás volver a entrar con tu correo, Google o Apple.', [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Cerrar sesión', style: 'destructive', onPress: () => void salir().then(() => router.replace('/')) },
        ]),
    },
  ];

  return (
    <ScrollView
      {...scrollDefaults}
      refreshControl={<RefreshControl refreshing={false} onRefresh={() => void refetch()} />}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 12 }]}>
      <View style={styles.header}>
        <View>
          <Avatar id={perfil?.avatar} size={84} background={perfil?.avatar_color ?? colors.mangoClaro} />
          <Pressable accessibilityLabel="Personalizar avatar" style={styles.editar} onPress={() => router.push('/cuenta')}>
            <Pencil size={13} color={colors.blanco} />
          </Pressable>
        </View>
        <View style={styles.flex}>
          <Txt variant="display" style={styles.nombre} numberOfLines={2}>
            {perfil?.nombre || 'Rescatista'}
          </Txt>
          <Txt variant="muted" numberOfLines={1}>
            {nombreAvatar(perfil?.avatar)}
          </Txt>
          <Pill background={colors.verdeClaro} color={colors.verde}>
            Rescatista · {nivel(cajas)}
          </Pill>
        </View>
      </View>

      <Txt variant="h3">Mi impacto</Txt>
      <View style={styles.stats}>
        <View style={styles.stat}>
          <Txt variant="h1" style={styles.statValue}>
            {cajas}
          </Txt>
          <Txt variant="muted">{cajas === 1 ? 'Caja salvada' : 'Cajas salvadas'}</Txt>
        </View>
        <View style={styles.stat}>
          <Txt variant="h1" color={colors.verde} style={styles.statValue}>
            {usd(resumen?.ahorro ?? 0)}
          </Txt>
          <Txt variant="muted">Ahorrado</Txt>
        </View>
      </View>

      <View style={styles.racha}>
        <View style={styles.rachaIcon}>
          <Flame size={22} color={colors.marron} fill={colors.marron} />
        </View>
        <View style={styles.flex}>
          <Txt variant="h3" color={colors.blanco}>
            {racha > 0 ? `Racha de ${racha} ${racha === 1 ? 'semana' : 'semanas'}` : 'Empieza tu racha'}
          </Txt>
          <Txt variant="small" color={colors.cremaOscura}>
            {racha > 0
              ? `Rescata al menos una caja esta semana para llegar a ${racha + 1}`
              : 'Rescata una caja esta semana para empezar'}
          </Txt>
        </View>
      </View>

      {referidosActivos ? (
        <View style={styles.pana}>
          <Txt variant="h3">¡Pana invita pana!</Txt>
          <Txt>Cuando un pana haga su primer rescate con tu código, tú ganas $1 de descuento para tu próxima caja.</Txt>
          <View style={styles.codigo}>
            <Txt variant="h3" style={styles.codigoText} numberOfLines={1}>
              {codigo}
            </Txt>
            <Pressable
              style={styles.compartir}
              disabled={!codigo}
              onPress={() =>
                Share.share({
                  message: `Rescata comida rica a mitad de precio en Salvao. Usa mi código ${codigo} en tu primera caja.`,
                })
              }>
              <Txt variant="h3" color={colors.blanco} style={styles.compartirText}>
                Compartir
              </Txt>
            </Pressable>
          </View>
          <Txt variant="small" color={colors.marron}>
            Has invitado a{' '}
            <Txt variant="small" color={colors.marron} style={styles.negrita}>
              {resumen?.panas ?? 0} {resumen?.panas === 1 ? 'pana' : 'panas'}
            </Txt>{' '}
            · Tienes{' '}
            <Txt variant="small" color={colors.marron} style={styles.negrita}>
              {usd(resumen?.credito_disponible ?? 0)}
            </Txt>{' '}
            de descuento
          </Txt>
        </View>
      ) : (
        <View style={styles.pana}>
          <Txt variant="h3">Invita a tus panas</Txt>
          <Txt>Mientras más gente rescate comida, más locales se suman y más cajas hay cerca de ti.</Txt>
          <Pressable
            style={[styles.compartir, styles.compartirSolo]}
            onPress={() =>
              Share.share({
                message: 'Estoy rescatando comida rica a mitad de precio con Salvao. ¡Bájate la app y rescata tú también!',
              })
            }>
            <Txt variant="h3" color={colors.blanco} style={styles.compartirText}>
              Compartir Salvao
            </Txt>
          </Pressable>
        </View>
      )}

      <Grupo titulo="AJUSTES DE CUENTA" items={cuenta} />
      <Grupo titulo="SOPORTE Y COMUNIDAD" items={soporte} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: screenPadding, paddingBottom: 24, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 6 },
  nombre: { fontSize: 25, marginBottom: 4 },
  editar: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.marron,
    borderWidth: 2,
    borderColor: colors.crema,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stats: { flexDirection: 'row', gap: 10 },
  stat: {
    flex: 1,
    padding: 14,
    borderRadius: radius.card,
    backgroundColor: colors.blanco,
    ...sombra,
  },
  statValue: { fontFamily: fonts.bold, letterSpacing: -0.8 },
  racha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: radius.card,
    backgroundColor: colors.marron,
  },
  rachaIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.mango,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pana: { gap: 10, padding: 16, borderRadius: radius.card, backgroundColor: colors.mango },
  codigo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 6,
    paddingLeft: 14,
    borderRadius: 14,
    backgroundColor: colors.blanco,
  },
  codigoText: { flex: 1, letterSpacing: 0.8 },
  compartir: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, backgroundColor: colors.marron },
  compartirText: { fontSize: 13 },
  compartirSolo: { alignSelf: 'flex-start' },
  negrita: { fontFamily: fonts.bodyBold },
  grupo: { gap: 8, marginTop: 8 },
  lista: {
    borderRadius: radius.card,
    backgroundColor: colors.blanco,
    ...sombra,
  },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  itemBorde: { borderTopWidth: 1, borderTopColor: colors.borde },
  itemIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.cremaOscura,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
