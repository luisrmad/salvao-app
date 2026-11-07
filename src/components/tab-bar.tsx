import { Href, router, usePathname } from 'expo-router';
import { Compass, Heart, LucideIcon, ShoppingBag, User } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Txt } from '@/components/ui';
import { colors, radius } from '@/theme';

const tabs: { label: string; href: Href; icon: LucideIcon; activeFor: string[] }[] = [
  { label: 'Explorar', href: '/explorar', icon: Compass, activeFor: ['/explorar', '/mapa', '/local'] },
  { label: 'Favoritos', href: '/favoritos', icon: Heart, activeFor: ['/favoritos'] },
  { label: 'Mis cajas', href: '/mis-cajas', icon: ShoppingBag, activeFor: ['/mis-cajas', '/ticket'] },
  { label: 'Perfil', href: '/perfil', icon: User, activeFor: ['/perfil'] },
];

export function TabBar() {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom - 8, 8) }]}>
      {tabs.map(({ label, href, icon: Icon, activeFor }) => {
        const active = activeFor.some((path) => pathname.startsWith(path));
        const color = active ? colors.rojoPrecio : colors.marronSuave;
        return (
          <Pressable
            key={label}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => router.navigate(href)}
            style={[styles.tab, active && styles.tabActive]}>
            <Icon size={22} color={color} />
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
    backgroundColor: colors.blanco,
    borderTopWidth: 1,
    borderTopColor: colors.borde,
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
  tabActive: { backgroundColor: colors.rosa },
  label: { fontSize: 12, lineHeight: 15 },
});
