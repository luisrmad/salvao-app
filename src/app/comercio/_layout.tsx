import { Redirect, router, Stack } from 'expo-router';
import { Store } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AvisoPagos } from '@/components/aviso-pagos';
import { ComercioSidebar, useEsEscritorio } from '@/components/comercio-tab-bar';
import { MarcaComercios } from '@/components/comercio-ui';
import { Cargando, ErrorCarga } from '@/components/estado';
import { Legal } from '@/components/legal';
import { Btn, Txt } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { ComercioProvider, useMiSolicitud, useMisLocales } from '@/lib/comercio';
import { colors, screenPadding } from '@/theme';

function SinLocal() {
  const insets = useSafeAreaInsets();
  const { salir } = useAuth();
  const { data: solicitud } = useMiSolicitud();
  const pendiente = solicitud?.estado === 'pendiente';
  return (
    <View style={[styles.centro, { paddingTop: insets.top + 40 }]}>
      <MarcaComercios />
      <Store size={40} color={colors.marronSuave} />
      <Txt variant="h2" style={styles.texto}>
        {pendiente ? 'Estamos revisando tu solicitud' : 'Esta cuenta no tiene un local activo'}
      </Txt>
      <Txt variant="muted" style={styles.texto}>
        {pendiente
          ? `Te escribiremos al WhatsApp de ${solicitud?.nombre} apenas la aprobemos. Suele tomar 1 o 2 días hábiles.`
          : 'Si ya eres aliado, entra con el correo con el que registraste el local. Si no, regístralo aquí.'}
      </Txt>
      {!pendiente ? <Btn title="Registrar mi local" onPress={() => router.push('/aliado')} /> : null}
      <Btn title="Entrar con otro correo" kind="outline" onPress={() => void salir()} />
    </View>
  );
}

// Panel del comercio: pide sesión, términos aceptados y ser miembro de un local.
export default function ComercioLayout() {
  const { session, debeAceptarTerminos, aceptarTerminos } = useAuth();
  const misLocales = useMisLocales();
  const escritorio = useEsEscritorio();
  const insets = useSafeAreaInsets();

  if (!session) return <Redirect href="/aliado/acceso" />;
  if (debeAceptarTerminos) {
    return (
      <View style={[styles.legal, { paddingTop: insets.top + 16 }]}>
        <Txt variant="display" style={styles.legalTitulo}>
          Antes de entrar
        </Txt>
        <Legal onAceptar={aceptarTerminos} />
      </View>
    );
  }
  if (misLocales.isLoading) return <Cargando />;
  if (misLocales.error) return <ErrorCarga error={misLocales.error} reintentar={() => void misLocales.refetch()} />;
  if (!misLocales.data?.length) return <SinLocal />;

  return (
    <ComercioProvider locales={misLocales.data}>
      <AvisoPagos />
      <View style={styles.fila}>
        {escritorio ? <ComercioSidebar /> : null}
        <View style={styles.flex}>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.crema } }} />
        </View>
      </View>
    </ComercioProvider>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  fila: { flex: 1, flexDirection: 'row', backgroundColor: colors.crema },
  centro: { flex: 1, alignItems: 'center', gap: 14, padding: screenPadding, backgroundColor: colors.crema },
  texto: { textAlign: 'center', maxWidth: 420 },
  legal: { flex: 1, backgroundColor: colors.crema },
  legalTitulo: { paddingHorizontal: screenPadding, marginBottom: 12 },
});
