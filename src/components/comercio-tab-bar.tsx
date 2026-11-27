import { Href, router, usePathname } from 'expo-router';
import { ChartNoAxesColumn, ClipboardList, LucideIcon, SquarePlus, Star } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useComercio } from '@/comercio-state';
import { Txt } from '@/components/ui';
import { colors, radius } from '@/theme';

const tabs: { label: string; href: Href; icon: LucideIcon; path: string }[] = [
  { label: 'Publicar', href: '/comercio/publicar', icon: SquarePlus, path: '/comercio/publicar' },
  { label: 'Órdenes', href: '/comercio/ordenes', icon: ClipboardList, path: '/comercio/ordenes' },
  { label: 'Ventas', href: '/comercio/ventas', icon: ChartNoAxesColumn, path: '/comercio/ventas' },
  { label: 'Reseñas', href: '/comercio/resenas', icon: Star, path: '/comercio/resenas' },
];

// Barra inferior del modo comercio (componente "Menú del comercio" de los bocetos).
export function ComercioTabBar() {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const { ordenes } = useComercio();
  // Órdenes que piden algo del local: pagos por confirmar y cajas por entregar.
  const pendientes = ordenes.filter((orden) => orden.estado === 'por-confirmar' || orden.estado === 'pagada').length;

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom - 8, 8) }]}>
      {tabs.map(({ label, href, icon: Icon, path }) => {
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
  badgeText: { fontSize: 11, lineHeight: 14 },
});
