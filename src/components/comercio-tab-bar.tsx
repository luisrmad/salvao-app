import { Href, router, usePathname } from 'expo-router';
import {
  ChartNoAxesColumn,
  ClipboardList,
  Hash,
  LogOut,
  LucideIcon,
  Receipt,
  Settings,
  SquarePlus,
  Star,
} from 'lucide-react-native';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MarcaComercios } from '@/components/comercio-ui';
import { Txt } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useComercio, useOrdenesLocal } from '@/lib/comercio';
import { colors, radius } from '@/theme';

type Tab = { label: string; href: Href; icon: LucideIcon; path: string; soloEscritorio?: boolean };

const tabs: Tab[] = [
  { label: 'Órdenes', href: '/comercio/ordenes', icon: ClipboardList, path: '/comercio/ordenes' },
  { label: 'Publicar', href: '/comercio/publicar', icon: SquarePlus, path: '/comercio/publicar' },
  { label: 'Ventas', href: '/comercio/ventas', icon: ChartNoAxesColumn, path: '/comercio/ventas' },
  { label: 'Reseñas', href: '/comercio/resenas', icon: Star, path: '/comercio/resenas' },
  { label: 'Validar código', href: '/comercio/codigo', icon: Hash, path: '/comercio/codigo', soloEscritorio: true },
  { label: 'Estado de cuenta', href: '/comercio/estado-cuenta', icon: Receipt, path: '/comercio/estado-cuenta', soloEscritorio: true },
  { label: 'Mi local', href: '/comercio/ajustes', icon: Settings, path: '/comercio/ajustes', soloEscritorio: true },
];

// En pantallas anchas (computadora) el panel usa un menú lateral.
export function useEsEscritorio() {
  const { width } = useWindowDimensions();
  return width >= 900;
}

function usePendientes() {
  const { data } = useOrdenesLocal();
  // Órdenes que piden algo del local: pagos por confirmar.
  return (data ?? []).filter((orden) => orden.estado === 'por_confirmar').length;
}

// Barra inferior del modo comercio en el teléfono (componente "Menú del comercio").
export function ComercioTabBar() {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const pendientes = usePendientes();

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom - 8, 8) }]}>
      {tabs
        .filter((t) => !t.soloEscritorio)
        .map(({ label, href, icon: Icon, path }) => {
          const active = pathname.startsWith(path);
          const color = active ? colors.marron : colors.cremaOscura;
          return (
            <Pressable
              key={label}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => router.navigate(href)}
              style={[styles.tab, active && styles.tabActive]}>
              <View>
                <Icon size={22} color={color} />
                {label === 'Órdenes' && pendientes > 0 ? (
                  <View style={styles.badge}>
                    <Txt variant="h3" style={styles.badgeText}>
                      {pendientes}
                    </Txt>
                  </View>
                ) : null}
              </View>
              <Txt variant="h3" color={color} style={styles.label}>
                {label}
              </Txt>
            </Pressable>
          );
        })}
    </View>
  );
}

// Menú lateral del panel web.
export function ComercioSidebar() {
  const pathname = usePathname();
  const pendientes = usePendientes();
  const { local, locales, cambiarLocal, localId } = useComercio();
  const { salir } = useAuth();

  return (
    <View style={styles.sidebar}>
      <View style={styles.sidebarMarca}>
        <MarcaComercios />
        <Txt variant="h3" color={colors.blanco} numberOfLines={2}>
          {local?.nombre ?? ''}
        </Txt>
        {locales.length > 1 ? (
          <View style={styles.otrosLocales}>
            {locales
              .filter((l) => l.id !== localId)
              .map((l) => (
                <Pressable key={l.id} onPress={() => cambiarLocal(l.id)}>
                  <Txt variant="small" color={colors.mango}>
                    Cambiar a {l.nombre}
                  </Txt>
                </Pressable>
              ))}
          </View>
        ) : null}
      </View>
      {tabs.map(({ label, href, icon: Icon, path }) => {
        const active = pathname.startsWith(path);
        const color = active ? colors.marron : colors.cremaOscura;
        return (
          <Pressable
            key={label}
            accessibilityRole="link"
            onPress={() => router.navigate(href)}
            style={[styles.item, active && styles.tabActive]}>
            <Icon size={20} color={color} />
            <Txt variant="h3" color={color} style={styles.itemTexto}>
              {label}
            </Txt>
            {label === 'Órdenes' && pendientes > 0 ? (
              <View style={styles.badgeLinea}>
                <Txt variant="h3" style={styles.badgeText}>
                  {pendientes}
                </Txt>
              </View>
            ) : null}
          </Pressable>
        );
      })}
      <Pressable style={[styles.item, styles.salir]} onPress={() => void salir()}>
        <LogOut size={20} color={colors.cremaOscura} />
        <Txt variant="h3" color={colors.cremaOscura} style={styles.itemTexto}>
          Cerrar sesión
        </Txt>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    gap: 4,
    backgroundColor: colors.marron,
    paddingHorizontal: 10,
    paddingTop: 8,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
    paddingVertical: 8,
    borderRadius: radius.button,
  },
  tabActive: { backgroundColor: colors.crema },
  label: { fontSize: 12, lineHeight: 15 },
  badge: {
    position: 'absolute',
    top: -8,
    right: -12,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: colors.mango,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeLinea: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: 11,
    backgroundColor: colors.mango,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 11, lineHeight: 14 },
  sidebar: { width: 250, gap: 4, padding: 16, backgroundColor: colors.marron },
  sidebarMarca: { gap: 10, paddingBottom: 20, paddingHorizontal: 4 },
  otrosLocales: { gap: 4 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 12, borderRadius: radius.button },
  itemTexto: { flex: 1, fontSize: 14 },
  salir: { marginTop: 'auto' },
});
