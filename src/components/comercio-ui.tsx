import { router } from 'expo-router';
import { ChevronLeft, Star } from 'lucide-react-native';
import { ReactNode } from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrecioBs, Txt } from '@/components/ui';
import { colors, fonts, radius, screenPadding } from '@/theme';

const fondosAvatar = ['#FFE3A8', '#FCE6E4', '#E3F0E6', '#E6DDF0', '#D7E8F5', '#F3EADD'];

export function iniciales(nombre: string): string {
  return nombre
    .replace(/[^\p{L}\s]/gu, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0].toUpperCase())
    .join('');
}

export function colorAvatar(nombre: string): string {
  const suma = [...nombre].reduce((total, letra) => total + letra.charCodeAt(0), 0);
  return fondosAvatar[suma % fondosAvatar.length];
}

// "3,50" o "3.50" → 3.5
export function parsePrecio(texto: string): number {
  const numero = parseFloat(texto.replace(',', '.').replace(/[^0-9.]/g, ''));
  return Number.isFinite(numero) ? numero : 0;
}

// Logo "salvao" con la etiqueta COMERCIOS (K01, K03).
export function MarcaComercios({ etiqueta = 'COMERCIOS' }: { etiqueta?: string }) {
  return (
    <View style={styles.marca}>
      <Txt variant="logo" style={styles.logo}>
        salvao
      </Txt>
      <View style={styles.badge}>
        <Txt variant="label" color={colors.marron}>
          {etiqueta}
        </Txt>
      </View>
    </View>
  );
}

// Cabecera simple con botón de volver y título (K06, K09, K11, K13).
export function VolverHeader({ titulo, onBack }: { titulo: string; onBack?: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
      <Pressable accessibilityLabel="Volver" style={styles.back} onPress={onBack ?? (() => router.back())}>
        <ChevronLeft size={22} color={colors.marron} />
      </Pressable>
      <Txt variant="h2" style={styles.flex} numberOfLines={1}>
        {titulo}
      </Txt>
    </View>
  );
}

export function Iniciales({ nombre, size = 46 }: { nombre: string; size?: number }) {
  return (
    <View
      style={[
        styles.iniciales,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: colorAvatar(nombre) },
      ]}>
      <Txt variant="h3" style={{ fontSize: size * 0.34, lineHeight: size * 0.42 }}>
        {iniciales(nombre)}
      </Txt>
    </View>
  );
}

// Lista de pares "dato · valor" con separadores (K06, K07, K08, K11).
export function Filas({
  filas,
  oscuro,
  style,
}: {
  filas: { label: string; valor: string; detalle?: string; color?: string; bs?: number }[];
  oscuro?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const textoSuave = oscuro ? 'rgba(255,255,255,0.8)' : colors.marronSuave;
  const textoFuerte = oscuro ? colors.blanco : colors.marron;
  return (
    <View style={[styles.filas, oscuro ? styles.filasOscuras : null, style]}>
      {filas.map(({ label, valor, detalle, color, bs }, index) => (
        <View key={label} style={[styles.fila, index > 0 && (oscuro ? styles.filaBordeOscuro : styles.filaBorde)]}>
          <View style={styles.flex}>
            <Txt color={textoSuave}>{label}</Txt>
            {detalle ? <Txt variant="small">{detalle}</Txt> : null}
          </View>
          <View style={styles.valorCol}>
            <Txt variant="bodyBold" color={color ?? textoFuerte} style={styles.valor}>
              {valor}
            </Txt>
            {bs !== undefined ? <PrecioBs monto={bs} style={styles.valorBs} /> : null}
          </View>
        </View>
      ))}
    </View>
  );
}

export function Segmentado<T extends string>({
  opciones,
  valor,
  onChange,
  oscuro,
}: {
  opciones: { valor: T; label: string }[];
  valor: T;
  onChange: (valor: T) => void;
  oscuro?: boolean;
}) {
  return (
    <View style={[styles.segmentado, oscuro && styles.segmentadoOscuro]}>
      {opciones.map((opcion) => {
        const activo = opcion.valor === valor;
        return (
          <Pressable
            key={opcion.valor}
            accessibilityRole="tab"
            accessibilityState={{ selected: activo }}
            onPress={() => onChange(opcion.valor)}
            style={[styles.segmento, activo && (oscuro ? styles.segmentoActivoOscuro : styles.segmentoActivo)]}>
            <Txt variant="h3" color={oscuro && !activo ? colors.cremaOscura : colors.marron}>
              {opcion.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Estrellas({ n, size = 15 }: { n: number; size?: number }) {
  return (
    <View style={styles.estrellas} accessibilityLabel={`${n} de 5 estrellas`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={size}
          color={i <= Math.round(n) ? colors.mango : colors.borde}
          fill={i <= Math.round(n) ? colors.mango : colors.borde}
        />
      ))}
    </View>
  );
}

export function Contador({
  n,
  color = colors.marron,
  background = colors.arena,
}: {
  n: number;
  color?: string;
  background?: string;
}) {
  return (
    <View style={[styles.contador, { backgroundColor: background }]}>
      <Txt variant="h3" color={color} style={styles.contadorTexto}>
        {n}
      </Txt>
    </View>
  );
}

export function Nota({ children, color = colors.arena }: { children: ReactNode; color?: string }) {
  return (
    <View style={[styles.nota, { backgroundColor: color }]}>
      <Txt>{children}</Txt>
    </View>
  );
}

// Círculo grande con un ícono, para pantallas de resultado (K02, K07, K08).
export function Sello({ children, fondo, aro }: { children: ReactNode; fondo: string; aro: string }) {
  return (
    <View style={[styles.aro, { backgroundColor: aro }]}>
      <View style={[styles.sello, { backgroundColor: fondo }]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  marca: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { fontFamily: fonts.logo, fontSize: 30, lineHeight: 36, color: colors.crema },
  badge: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: radius.pill, backgroundColor: colors.mango },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: screenPadding,
    paddingBottom: 12,
  },
  back: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.blanco,
    borderWidth: 1,
    borderColor: colors.borde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iniciales: { alignItems: 'center', justifyContent: 'center' },
  filas: {
    backgroundColor: colors.blanco,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.borde,
    paddingHorizontal: 16,
  },
  filasOscuras: { backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 0 },
  fila: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 13 },
  filaBorde: { borderTopWidth: 1, borderTopColor: colors.borde },
  filaBordeOscuro: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.18)' },
  valor: { textAlign: 'right', flexShrink: 1 },
  valorCol: { alignItems: 'flex-end', flexShrink: 1 },
  valorBs: { textAlign: 'right' },
  segmentado: {
    flexDirection: 'row',
    padding: 4,
    gap: 4,
    borderRadius: radius.button,
    backgroundColor: colors.arena,
  },
  segmentadoOscuro: { backgroundColor: 'rgba(255,255,255,0.12)' },
  segmento: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 11 },
  segmentoActivo: { backgroundColor: colors.blanco },
  segmentoActivoOscuro: { backgroundColor: colors.crema },
  estrellas: { flexDirection: 'row', gap: 2 },
  contador: {
    minWidth: 34,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
    alignItems: 'center',
  },
  contadorTexto: { fontSize: 13, lineHeight: 18 },
  nota: { padding: 14, borderRadius: radius.card },
  aro: {
    alignSelf: 'center',
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sello: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export const comercioStyles = StyleSheet.create({
  heroTitulo: { fontFamily: fonts.black, fontSize: 30, lineHeight: 36, color: colors.blanco },
  centro: { textAlign: 'center' },
});

// En la web el contenido no se estira de lado a lado.
export const anchoPanel = { width: '100%', maxWidth: 960, alignSelf: 'center' } as const;
