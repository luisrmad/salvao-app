import { Href, router, usePathname } from 'expo-router';
import { Compass, Heart, LucideIcon, ShoppingBag, User } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Txt } from '@/components/ui';
import { colors, sombra } from '@/theme';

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
    <View style={[styles.contenedor, { paddingBottom: Math.max(insets.bottom - 6, 10) }]}>
      <View style={styles.bar}>
      {tabs.map(({ label, href, icon: Icon, activeFor }) => {
        const active = activeFor.some((path) => pathname.startsWith(path));
        const color = active ? colors.blanco : colors.marronSuave;
        return (
          <Pressable
            key={label}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => router.navigate(href)}
            style={[styles.tab, active && styles.tabActive]}>
            <Icon size={21} color={active ? colors.mango : color} strokeWidth={active ? 2.4 : 2} />
            <Txt variant="h3" color={color} style={styles.label}>
              {label}
            </Txt>
          </Pressable>
        );
      })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { backgroundColor: colors.crema, paddingHorizontal: 14, paddingTop: 6 },
  bar: {
    flexDirection: 'row',
    gap: 4,
    backgroundColor: colors.blanco,
    borderRadius: 28,
    padding: 6,
    ...sombra,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: 8,
    borderRadius: 22,
  },
  tabActive: { backgroundColor: colors.marron },
  label: { fontSize: 11, lineHeight: 14 },
});
