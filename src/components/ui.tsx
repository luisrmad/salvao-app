import { CircleAlert, LucideIcon } from 'lucide-react-native';
import { createContext, ReactNode, useContext } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollViewProps,
  StyleProp,
  StyleSheet,
  Text,
  TextProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { bolivares, Caja, Local, usd } from '@/data';
import { useTasa } from '@/lib/catalogo';
import { colors, fonts, fontsPanel, radius, screenPadding, sombra } from '@/theme';

const variants = StyleSheet.create({
  logo: { fontFamily: fonts.logo, fontSize: 28, color: colors.coralLogo },
  display: { fontFamily: fonts.black, fontSize: 32, lineHeight: 36, letterSpacing: -0.6, color: colors.marron },
  h1: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 32, letterSpacing: -0.6, color: colors.marron },
  h2: { fontFamily: fonts.bold, fontSize: 19, lineHeight: 24, letterSpacing: -0.4, color: colors.marron },
  h3: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20, letterSpacing: -0.2, color: colors.marron },
  body: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.marron },
  bodyBold: { fontFamily: fonts.bodyBold, fontSize: 14, lineHeight: 20, color: colors.marron },
  muted: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.marronSuave },
  small: { fontFamily: fonts.body, fontSize: 12, lineHeight: 16, color: colors.marronSuave },
  label: {
    fontFamily: fonts.bold,
    fontSize: 11,
    letterSpacing: 0.8,
    color: colors.marronSuave,
  },
  link: { fontFamily: fonts.bold, fontSize: 13, color: colors.rojoPrecio },
});

type TxtProps = TextProps & {
  variant?: keyof typeof variants;
  color?: string;
};

// true dentro de los paneles: cambia Rubik por Plus Jakarta Sans (menos el logo).
export const TipografiaPanel = createContext(false);

const fuentePanel: Record<string, string> = {
  [fonts.black]: fontsPanel.titulo,
  [fonts.blackItalic]: fontsPanel.titulo,
  [fonts.serif]: fontsPanel.titulo,
  [fonts.bold]: fontsPanel.bold,
};

export function Txt({ variant = 'body', color, style, ...props }: TxtProps) {
  const panel = useContext(TipografiaPanel);
  const estilo = [variants[variant], color ? { color } : null, style];
  if (!panel || variant === 'logo') return <Text {...props} style={estilo} />;
  const plano: TextStyle = StyleSheet.flatten(estilo) ?? {};
  const familia = plano.fontFamily && fuentePanel[plano.fontFamily];
  if (!familia) return <Text {...props} style={estilo} />;
  const titulo = familia === fontsPanel.titulo || (plano.fontSize ?? 0) >= 19;
  return (
    <Text
      {...props}
      style={[plano, { fontFamily: familia, letterSpacing: plano.letterSpacing ?? (titulo ? -0.4 : -0.1) }]}
    />
  );
}

export function proximamente() {
  Alert.alert('Próximamente', 'Esta parte todavía no está en la versión de prueba.');
}

type BtnProps = {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'dark' | 'outline' | 'black';
  disabled?: boolean;
  icon?: ReactNode;
  right?: string;
  style?: StyleProp<ViewStyle>;
};

export function Btn({ title, onPress, kind = 'primary', disabled, icon, right, style }: BtnProps) {
  const textColor = kind === 'outline' ? colors.marron : colors.blanco;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        styles[kind],
        right ? styles.btnSplit : null,
        (pressed || disabled) && { opacity: disabled ? 0.45 : 0.85 },
        style,
      ]}>
      {icon}
      <Txt variant="h3" color={textColor} numberOfLines={1}>
        {title}
      </Txt>
      {right ? (
        <Txt variant="h3" color={textColor}>
          {right}
        </Txt>
      ) : null}
    </Pressable>
  );
}

export function CircleBtn({
  icon: Icon,
  onPress,
  label,
  fill,
}: {
  icon: LucideIcon;
  onPress: () => void;
  label: string;
  fill?: string;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.circle}>
      <Icon size={20} color={fill ?? colors.marron} fill={fill ?? 'transparent'} />
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const EMOJI_CATEGORIA: Record<string, string> = {
  Panaderías: '🥐',
  'Pastelerías y dulces': '🍰',
  Restaurantes: '🍲',
  Cafés: '☕',
  Mercados: '🧺',
};

// Acompañantes del sticker cuando el local aún no tiene foto: así el espacio se ve lleno y con apetito.
const EMOJIS_FONDO: Record<string, string[]> = {
  Panaderías: ['🥖', '🍞', '🥯', '🧁'],
  'Pastelerías y dulces': ['🧁', '🍩', '🍪', '🎂'],
  Restaurantes: ['🍝', '🥘', '🍛', '🥗'],
  Cafés: ['🥐', '🍪', '🧁', '🥯'],
  Mercados: ['🥑', '🍎', '🥕', '🧀'],
};
const POSICIONES_FONDO = [
  { top: '8%', left: '6%', rotate: '-16deg' },
  { top: '12%', right: '8%', rotate: '14deg' },
  { bottom: '10%', left: '14%', rotate: '10deg' },
  { bottom: '6%', right: '16%', rotate: '-10deg' },
] as const;

// Foto del local si la subió; si no, un sticker de comida sobre el color del local (como en la web).
export function Foto({
  color,
  local,
  label = '',
  height,
  emojiSize = 44,
  style,
  children,
}: {
  color: string;
  local?: Pick<Local, 'categoria' | 'fotoUrl'>;
  label?: string;
  height?: number;
  emojiSize?: number;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  const emoji = local ? (EMOJI_CATEGORIA[local.categoria] ?? '🥖') : null;
  return (
    <View style={[styles.foto, { backgroundColor: color, height }, style]}>
      {local?.fotoUrl ? (
        <Image source={{ uri: local.fotoUrl }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      ) : emoji ? (
        <View style={styles.fotoSticker} pointerEvents="none">
          {(EMOJIS_FONDO[local!.categoria] ?? EMOJIS_FONDO['Panaderías']).map((e, i) => {
            const { rotate, ...pos } = POSICIONES_FONDO[i];
            return (
              <Text
                key={e}
                style={[styles.fotoFondo, pos, { fontSize: emojiSize * 0.62, lineHeight: emojiSize * 0.8, transform: [{ rotate }] }]}>
                {e}
              </Text>
            );
          })}
          <View style={[styles.fotoBurbuja, { width: emojiSize * 1.9, height: emojiSize * 1.9, borderRadius: emojiSize }]}>
            <Text style={{ fontSize: emojiSize, lineHeight: emojiSize * 1.25 }}>{emoji}</Text>
          </View>
        </View>
      ) : null}
      {children}
      {label ? (
        <Txt variant="label" style={styles.fotoLabel} numberOfLines={1}>
          {label}
        </Txt>
      ) : null}
    </View>
  );
}

export function Pill({
  children,
  color = colors.marron,
  background = colors.mangoClaro,
  style,
  textStyle,
}: {
  children: ReactNode;
  color?: string;
  background?: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}) {
  return (
    <View style={[styles.pill, { backgroundColor: background }, style]}>
      <Txt variant="h3" color={color} style={[styles.pillText, textStyle]}>
        {children}
      </Txt>
    </View>
  );
}

export function Prices({ caja, size = 'md' }: { caja: Caja; size?: 'md' | 'lg' }) {
  return (
    <View>
      <View style={styles.prices}>
        <Txt variant="small" style={styles.tachado}>
          {usd(caja.precioVitrina)}
        </Txt>
        <Txt variant={size === 'lg' ? 'display' : 'h2'} color={colors.rojoPrecio} style={styles.precio}>
          {usd(caja.precio)}
        </Txt>
      </View>
      <PrecioBs monto={caja.precio} style={styles.precioBsDerecha} />
    </View>
  );
}

// Nombre de un campo; los obligatorios llevan un asterisco rojo (Andrea, 15 dic 2026).
export function Etiqueta({
  children,
  requerido,
  color,
  style,
}: {
  children: ReactNode;
  requerido?: boolean;
  color?: string;
  style?: StyleProp<TextStyle>;
}) {
  return (
    <Txt variant="small" color={color} style={style}>
      {children}
      {requerido ? <Txt variant="small" style={styles.asterisco}>{' *'}</Txt> : null}
    </Txt>
  );
}

// Aviso en rojo junto a un campo, mientras la persona escribe (sin esperar al botón).
export function AvisoCampo({ children }: { children: ReactNode }) {
  return (
    <View style={styles.aviso} accessibilityRole="alert">
      <CircleAlert size={18} color={colors.rojoPrecio} />
      <Txt variant="small" color={colors.rojoPrecio} style={styles.avisoTexto}>
        {children}
      </Txt>
    </View>
  );
}

// Lo que cuesta en bolívares a la tasa oficial del BCV (Andrea, 12 dic 2026: debajo de cada precio en dólares).
export function PrecioBs({ monto, style }: { monto: number; style?: StyleProp<TextStyle> }) {
  const { tasa } = useTasa();
  if (!tasa) return null;
  return (
    <Txt variant="small" style={[styles.precioBs, style]}>
      {bolivares(monto, tasa)}
    </Txt>
  );
}

export function LocalAvatar({ local, size = 40 }: { local: Pick<Local, 'inicial'> & Partial<Pick<Local, 'logoUrl'>>; size?: number }) {
  const forma = { width: size, height: size, borderRadius: size * 0.28 };
  if (local.logoUrl) {
    return <Image source={{ uri: local.logoUrl }} style={[forma, styles.logoImagen]} resizeMode="cover" />;
  }
  return (
    <View style={[styles.avatar, forma]}>
      <Txt variant="h2" color={colors.blanco} style={{ fontSize: size * 0.42, lineHeight: size * 0.5 }}>
        {local.inicial}
      </Txt>
    </View>
  );
}

export function NumberBullet({
  n,
  background = colors.marron,
  color = colors.blanco,
}: {
  n: number;
  background?: string;
  color?: string;
}) {
  return (
    <View style={[styles.bullet, { backgroundColor: background }]}>
      <Txt variant="h3" color={color} style={styles.bulletText}>
        {n}
      </Txt>
    </View>
  );
}

export function SectionHeader({
  title,
  subtitle,
  action,
  onAction,
}: {
  title: string;
  subtitle?: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionText}>
        <Txt variant="h2">{title}</Txt>
        {subtitle ? <Txt variant="muted">{subtitle}</Txt> : null}
      </View>
      {action ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Txt variant="link">{action}</Txt>
        </Pressable>
      ) : null}
    </View>
  );
}

export function BottomBar({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>{children}</View>;
}

export const scrollDefaults: ScrollViewProps = {
  showsVerticalScrollIndicator: false,
  keyboardShouldPersistTaps: 'handled',
};

const styles = StyleSheet.create({
  btn: {
    minHeight: 52,
    borderRadius: radius.button,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  btnSplit: { justifyContent: 'space-between' },
  primary: { backgroundColor: colors.coral },
  dark: { backgroundColor: colors.marron },
  black: { backgroundColor: colors.negro },
  outline: { backgroundColor: colors.blanco, borderWidth: 1, borderColor: colors.borde },
  circle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    ...sombra,
    backgroundColor: colors.blanco,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: colors.blanco,
    borderRadius: radius.card,
    padding: 16,
    ...sombra,
  },
  foto: { justifyContent: 'flex-end', overflow: 'hidden' },
  fotoFondo: { position: 'absolute', opacity: 0.55 },
  fotoSticker: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  fotoBurbuja: {
    backgroundColor: 'rgba(255,255,255,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-8deg' }],
  },
  fotoLabel: { color: 'rgba(74,42,32,0.55)', padding: 10 },
  pill: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pillText: { fontSize: 12, lineHeight: 16 },
  prices: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tachado: { textDecorationLine: 'line-through' },
  precio: { fontFamily: fonts.bold, letterSpacing: -0.6 },
  precioBs: { fontSize: 12, lineHeight: 16 },
  precioBsDerecha: { textAlign: 'right' },
  avatar: { backgroundColor: colors.marron, alignItems: 'center', justifyContent: 'center' },
  logoImagen: { backgroundColor: colors.blanco, borderWidth: 1, borderColor: colors.borde },
  bullet: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bulletText: { fontSize: 12, lineHeight: 16 },
  section: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: screenPadding,
    marginBottom: 12,
  },
  sectionText: { flex: 1 },
  bottomBar: {
    backgroundColor: colors.blanco,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    ...sombra,
    paddingHorizontal: screenPadding,
    paddingTop: 12,
  },
  asterisco: { color: colors.rojoPrecio, fontFamily: fonts.bold },
  aviso: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radius.button,
    backgroundColor: colors.rosa,
    borderWidth: 1,
    borderColor: 'rgba(174, 42, 56, 0.35)',
  },
  avisoTexto: { flex: 1, fontFamily: fonts.bodyBold, lineHeight: 18 },
});
