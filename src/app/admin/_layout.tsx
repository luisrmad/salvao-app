import { Redirect, Stack } from 'expo-router';
import { ShieldAlert } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AdminPestanas, AdminSidebar } from '@/components/admin-menu';
import { useEsEscritorio } from '@/components/comercio-tab-bar';
import { Cargando, ErrorCarga } from '@/components/estado';
import { SegundoFactor } from '@/components/segundo-factor';
import { Btn, Txt } from '@/components/ui';
import { useNivelSeguridad } from '@/lib/admin';
import { useAuth } from '@/lib/auth';
import { colors, screenPadding } from '@/theme';

// Panel del equipo de Salvao. Pide, en orden: sesión, ser admin y el segundo
// factor. Aunque alguien se saltara esta pantalla, el servidor rechaza todo
// lo de admin sin esas tres cosas.
export default function AdminLayout() {
  const { session, perfil, cargando, salir } = useAuth();
  const nivel = useNivelSeguridad(session?.access_token);
  const escritorio = useEsEscritorio();

  if (!session) return <Redirect href={{ pathname: '/aliado/acceso', params: { volver: '/admin' } }} />;
  if (cargando || nivel.isLoading) return <Cargando />;

  if (!perfil?.es_admin) {
    return (
      <View style={styles.centro}>
        <ShieldAlert size={40} color={colors.marronSuave} />
        <Txt variant="h2" style={styles.texto}>
          Esta parte es solo para el equipo de Salvao
        </Txt>
        <Txt variant="muted" style={styles.texto}>
          Entraste con {session.user.email}. Si eres parte del equipo, entra con tu correo de Salvao.
        </Txt>
        <Btn title="Entrar con otro correo" kind="outline" onPress={() => void salir()} />
      </View>
    );
  }

  if (nivel.error) return <ErrorCarga error={nivel.error} reintentar={() => void nivel.refetch()} />;
  if (!nivel.data?.conSegundoFactor) {
    return <SegundoFactor factorId={nivel.data?.factor?.id ?? null} onSalir={() => void salir()} />;
  }

  return (
    <View style={[styles.fila, !escritorio && styles.columna]}>
      {escritorio ? <AdminSidebar /> : <AdminPestanas />}
      <View style={styles.flex}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.crema } }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  fila: { flex: 1, flexDirection: 'row', backgroundColor: colors.crema },
  columna: { flexDirection: 'column' },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: screenPadding, backgroundColor: colors.crema },
  texto: { textAlign: 'center', maxWidth: 420 },
});
