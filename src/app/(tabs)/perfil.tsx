import { router } from 'expo-router';
import { Bell, ChevronRight, FileText, Flame, LayoutDashboard, LucideIcon, MessageCircle, Pencil, Store, User } from 'lucide-react-native';
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chiguire } from '@/components/chiguire';
import { Pill, proximamente, scrollDefaults, Txt } from '@/components/ui';
import { colors, fonts, radius, screenPadding } from '@/theme';

const CODIGO = 'MARIANA-SALVAO';

type Ajuste = { titulo: string; detalle: string; icon: LucideIcon; onPress?: () => void };

const cuenta: Ajuste[] = [
  { titulo: 'Información de cuenta', detalle: 'Nombre, teléfono y correo', icon: User },
  { titulo: 'Avisos y notificaciones', detalle: 'Cajas nuevas de tus favoritos y recordatorios', icon: Bell },
];

const soporte: Ajuste[] = [
  { titulo: 'Ayuda de Salvao por WhatsApp', detalle: 'Soporte de la app: pagos, tickets y reportes', icon: MessageCircle },
  { titulo: 'Registra tu negocio', detalle: 'Vende tu excedente del día en Salvao', icon: Store, onPress: () => router.push('/aliado') },
  { titulo: 'Entrar al panel de mi local', detalle: 'Si ya eres aliado de Salvao', icon: LayoutDashboard, onPress: () => router.push('/aliado/acceso') },
  { titulo: 'Términos y privacidad', detalle: 'Cómo funciona Salvao y tus datos', icon: FileText },
];

function Grupo({ titulo, items }: { titulo: string; items: Ajuste[] }) {
  return (
    <View style={styles.grupo}>
      <Txt variant="label">{titulo}</Txt>
      <View style={styles.lista}>
        {items.map(({ titulo: nombre, detalle, icon: Icon, onPress }, index) => (
          <Pressable
            key={nombre}
            onPress={onPress ?? proximamente}
            style={[styles.item, index > 0 && styles.itemBorde]}>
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

  return (
    <ScrollView {...scrollDefaults} contentContainerStyle={[styles.content, { paddingTop: insets.top + 12 }]}>
      <View style={styles.header}>
        <View>
          <Chiguire size={84} />
          <Pressable accessibilityLabel="Personalizar avatar" style={styles.editar} onPress={proximamente}>
            <Pencil size={13} color={colors.blanco} />
          </Pressable>
        </View>
        <View style={styles.flex}>
          <Txt variant="display" style={styles.nombre}>
            Mariana Silva
          </Txt>
          <Pill background={colors.verdeClaro} color={colors.verde}>
            Rescatista · Chigüire Echao
          </Pill>
        </View>
      </View>

      <Txt variant="h3">Mi impacto</Txt>
      <View style={styles.stats}>
        <View style={styles.stat}>
          <Txt variant="h1" style={styles.statValue}>
            14
          </Txt>
          <Txt variant="muted">Cajas salvadas</Txt>
        </View>
        <View style={styles.stat}>
          <Txt variant="h1" color={colors.verde} style={styles.statValue}>
            $58.40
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
            Racha de 3 semanas
          </Txt>
          <Txt variant="small" color={colors.cremaOscura}>
            Rescata al menos una caja esta semana para llegar a 4
          </Txt>
        </View>
      </View>
      <Txt variant="small">Datos de ejemplo</Txt>

      <View style={styles.pana}>
        <Txt variant="h3">¡Pana invita pana!</Txt>
        <Txt>Cuando un pana haga su primer rescate con tu código, tú ganas $1 de descuento para tu próxima caja.</Txt>
        <View style={styles.codigo}>
          <Txt variant="h3" style={styles.codigoText} numberOfLines={1}>
            {CODIGO}
          </Txt>
          <Pressable
            style={styles.compartir}
            onPress={() => Share.share({ message: `Rescata comida en Salvao con mi código ${CODIGO}` })}>
            <Txt variant="h3" color={colors.blanco} style={styles.compartirText}>
              Compartir
            </Txt>
          </Pressable>
        </View>
        <Txt variant="small" color={colors.marron}>
          Has invitado a <Txt variant="small" color={colors.marron} style={styles.negrita}>2 panas</Txt> · Te quedan{' '}
          <Txt variant="small" color={colors.marron} style={styles.negrita}>$2</Txt> de descuento
        </Txt>
      </View>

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
    borderWidth: 1,
    borderColor: colors.borde,
  },
  statValue: { fontFamily: fonts.black },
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
  negrita: { fontFamily: fonts.bodyBold },
  grupo: { gap: 8, marginTop: 8 },
  lista: {
    borderRadius: radius.card,
    backgroundColor: colors.blanco,
    borderWidth: 1,
    borderColor: colors.borde,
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
