import { PlusJakartaSans_400Regular } from '@expo-google-fonts/plus-jakarta-sans/400Regular';
import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { Rubik_700Bold } from '@expo-google-fonts/rubik/700Bold';
import { Rubik_900Black } from '@expo-google-fonts/rubik/900Black';
import NetInfo from '@react-native-community/netinfo';
import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { ComercioProvider } from '@/comercio-state';
import { SinConexion } from '@/components/sin-conexion';
import { AuthProvider, useAuth } from '@/lib/auth';
import { UbicacionProvider } from '@/lib/ubicacion';
import { colors } from '@/theme';

SplashScreen.preventAutoHideAsync();

// Con conexión inestable, react-query espera a que vuelva el internet en vez de fallar.
onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((estado) => setOnline(!!estado.isConnected))
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 2, staleTime: 30_000 },
    mutations: { retry: 0 },
  },
});

function Rutas() {
  const { cargando, session, debeAceptarTerminos } = useAuth();

  useEffect(() => {
    if (!cargando) SplashScreen.hideAsync();
  }, [cargando]);

  if (cargando) return null;

  const conCuenta = !!session;
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.crema } }}>
      {/* Sin cuenta: bienvenida y acceso */}
      <Stack.Protected guard={!conCuenta}>
        <Stack.Screen name="index" />
        <Stack.Screen name="entrar" />
      </Stack.Protected>

      {/* Con cuenta pero sin aceptar los términos vigentes */}
      <Stack.Protected guard={conCuenta && debeAceptarTerminos}>
        <Stack.Screen name="terminos" />
      </Stack.Protected>

      {/* La app */}
      <Stack.Protected guard={conCuenta && !debeAceptarTerminos}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="permisos" />
        <Stack.Screen name="ubicacion" />
        <Stack.Screen name="caja/[id]" />
        <Stack.Screen name="reservar" />
        <Stack.Screen name="pagar" />
        <Stack.Screen name="verificando" />
        <Stack.Screen name="buscar" />
        <Stack.Screen name="cajas" />
        <Stack.Screen name="top" />
        <Stack.Screen name="aliados" />
        <Stack.Screen name="resenas/[id]" />
        <Stack.Screen name="calificar" />
        <Stack.Screen name="reportar" />
        <Stack.Screen name="notificaciones" />
        <Stack.Screen name="cuenta" />
      </Stack.Protected>

      {/* Siempre visibles */}
      <Stack.Screen name="legal" />
      <Stack.Screen name="aliado" />
      <Stack.Screen name="comercio" />
    </Stack>
  );
}

export default function RootLayout() {
  const [fuentes, errorFuentes] = useFonts({
    Rubik_700Bold,
    Rubik_900Black,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_700Bold,
  });

  if (!fuentes && !errorFuentes) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <UbicacionProvider>
          <ComercioProvider>
            <StatusBar style="dark" />
            <Rutas />
            <SinConexion />
          </ComercioProvider>
        </UbicacionProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
