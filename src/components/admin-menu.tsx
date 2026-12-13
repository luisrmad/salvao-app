import { Href, router, usePathname } from 'expo-router';
import {
  CircleDollarSign,
  Flag,
  LayoutDashboard,
  LogOut,
  LucideIcon,
  Store,
  UserPlus,
  UserRound,
  Users,
} from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MarcaComercios } from '@/components/comercio-ui';
import { Txt } from '@/components/ui';
import { useResumenAdmin } from '@/lib/admin';
import { useAuth } from '@/lib/auth';
import { colors, radius } from '@/theme';

type Item = { label: string; href: Href; icon: LucideIcon; path: string; contador?: 'solicitudes' | 'pagos' | 'revisar' };

const items: Item[] = [
  { label: 'Inicio', href: '/admin', icon: LayoutDashboard, path: '/admin' },
  { label: 'Solicitudes', href: '/admin/solicitudes', icon: UserPlus, path: '/admin/solicitudes', contador: 'solicitudes' },
  { label: 'Pagos de locales', href: '/admin/pagos', icon: CircleDollarSign, path: '/admin/pagos', contador: 'pagos' },
  { label: 'Locales', href: '/admin/locales', icon: Store, path: '/admin/locales' },
  { label: 'Usuarios', href: '/admin/usuarios', icon: UserRound, path: '/admin/usuarios' },
  { label: 'Reportes y reseñas', href: '/admin/revisar', icon: Flag, path: '/admin/revisar', contador: 'revisar' },
  { label: 'Equipo', href: '/admin/equipo', icon: Users, path: '/admin/equipo' },
];

function useContadores() {
  const { data } = useResumenAdmin();
  return {
    solicitudes: data?.solicitudes_pendientes ?? 0,
    pagos: data?.pagos_reportados ?? 0,
    revisar: (data?.reportes_en_revision ?? 0) + (data?.resenas_reportadas ?? 0),
  };
}

function activo(pathname: string, path: string) {
  return path === '/admin' ? pathname === '/admin' : pathname.startsWith(path);
}

// Menú lateral del panel de administración (computadora).
export function AdminSidebar() {
  const pathname = usePathname();
  const contadores = useContadores();
  const { salir, session } = useAuth();
  return (
    <View style={styles.sidebar}>
      <View style={styles.marca}>
        <MarcaComercios etiqueta="ADMIN" />
        <Txt variant="small" color={colors.cremaOscura} numberOfLines={1}>
          {session?.user.email}
        </Txt>
      </View>
      {items.map(({ label, href, icon: Icon, path, contador }) => {
        const on = activo(pathname, path);
        const color = on ? colors.marron : colors.cremaOscura;
        const n = contador ? contadores[contador] : 0;
        return (
          <Pressable
            key={label}
            accessibilityRole="link"
            onPress={() => router.navigate(href)}
            style={[styles.item, on && styles.itemActivo]}>
            <Icon size={20} color={color} />
            <Txt variant="h3" color={color} style={styles.itemTexto}>
              {label}
            </Txt>
            {n > 0 ? (
              <View style={styles.badge}>
                <Txt variant="h3" style={styles.badgeTexto}>
                  {n}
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

// En el teléfono: pestañas arriba, con scroll horizontal.
export function AdminPestanas() {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const contadores = useContadores();
  const { salir } = useAuth();
  return (
    <View style={[styles.barra, { paddingTop: insets.top + 8 }]}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pestanas}>
        {items.map(({ label, href, path, contador }) => {
          const on = activo(pathname, path);
          const n = contador ? contadores[contador] : 0;
          return (
            <Pressable key={label} onPress={() => router.navigate(href)} style={[styles.pestana, on && styles.itemActivo]}>
              <Txt variant="h3" color={on ? colors.marron : colors.cremaOscura}>
                {label}
                {n > 0 ? ` (${n})` : ''}
              </Txt>
            </Pressable>
          );
        })}
        <Pressable onPress={() => void salir()} style={styles.pestana}>
          <Txt variant="h3" color={colors.cremaOscura}>
            Salir
          </Txt>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: { width: 250, gap: 4, padding: 16, backgroundColor: colors.marron },
  marca: { gap: 10, paddingBottom: 20, paddingHorizontal: 4 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 12, borderRadius: radius.button },
  itemActivo: { backgroundColor: colors.crema },
  itemTexto: { flex: 1, fontSize: 14 },
  badge: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: 11,
    backgroundColor: colors.mango,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeTexto: { fontSize: 11, lineHeight: 14 },
  salir: { marginTop: 'auto' },
  barra: { backgroundColor: colors.marron, paddingBottom: 8 },
  pestanas: { gap: 6, paddingHorizontal: 12 },
  pestana: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.button },
});
