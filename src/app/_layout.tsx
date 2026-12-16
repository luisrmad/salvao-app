import { Fraunces_800ExtraBold } from '@expo-google-fonts/fraunces/800ExtraBold';
import { Fraunces_900Black } from '@expo-google-fonts/fraunces/900Black';
import { Fraunces_900Black_Italic } from '@expo-google-fonts/fraunces/900Black_Italic';
import { PlusJakartaSans_400Regular } from '@expo-google-fonts/plus-jakarta-sans/400Regular';
import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { PlusJakartaSans_600SemiBold } from '@expo-google-fonts/plus-jakarta-sans/600SemiBold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans/800ExtraBold';
import { Rubik_700Bold } from '@expo-google-fonts/rubik/700Bold';
import { Rubik_900Black } from '@expo-google-fonts/rubik/900Black';
import NetInfo from '@react-native-community/netinfo';
import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';

import { ANCHO_ESCRITORIO } from '@/components/aliado-web';
import { SinConexion } from '@/components/sin-conexion';
import { TipografiaPanel } from '@/components/ui';
import { AuthProvider, useAuth } from '@/lib/auth';
import { usePush } from '@/lib/push';
import { UbicacionProvider } from '@/lib/ubicacion';
import { colors } from '@/theme';

SplashScreen.preventAutoHideAsync();

// Con conexión inestable, react-query espera a que vuelva el internet en vez de fallar.
onlineManager.setEventListener((setOnline) => NetInfo.addEventListener((estado) => setOnline(!!estado.isConnected)));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 2, staleTime: 30_000 },
    mutations: { retry: 0 },
  },
});

// En la web con pantalla ancha, la app del cliente se muestra con ancho de teléfono.
// Los paneles de comercio y de admin tienen su propio diseño de escritorio.
function MarcoWeb({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { width } = useWindowDimensions();
  const esPanel =
    pathname === '/' ||
    /^\/(comercio|admin|legal)(\/|$)/.test(pathname) ||
    (width >= ANCHO_ESCRITORIO && /^\/aliado(\/|$)/.test(pathname));
  // Comercio, admin y registro de locales usan una tipografía más sobria (ver TipografiaPanel).
  const tipografiaPanel = /^\/(comercio|admin|aliado)(\/|$)/.test(pathname);
  const contenido = <TipografiaPanel.Provider value={tipografiaPanel}>{children}</TipografiaPanel.Provider>;
  if (Platform.OS !== 'web' || esPanel || width < 600) return contenido;
  return (
    <View style={marco.fondo}>
      <View style={marco.telefono}>{contenido}</View>
    </View>
  );
}

const marco = StyleSheet.create({
  fondo: { flex: 1, alignItems: 'center', backgroundColor: colors.arena },
  telefono: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
    overflow: 'hidden',
    backgroundColor: colors.crema,
    boxShadow: '0 0 40px rgba(74, 42, 32, 0.12)',
  },
});

function Rutas() {
  const { cargando, session, debeAceptarTerminos } = useAuth();
  usePush(!!session && !debeAceptarTerminos);

  // Solo esperamos la primera carga. Si después volvemos a devolver null (por ejemplo,
  // mientras llega el perfil tras iniciar sesión), el Stack se desmonta y Expo Router
  // cae en una ruta cualquiera (/legal) en vez de llevar a "terminos".
  const [listo, setListo] = useState(false);
  if (!cargando && !listo) setListo(true);
  useEffect(() => {
    if (listo) SplashScreen.hideAsync();
  }, [listo]);

  if (!listo) return null;

  const conCuenta = !!session;
  // En la web solo hay página informativa, panel de comercios y admin: la app del cliente es solo móvil.
  const web = Platform.OS === 'web' && !process.env.EXPO_PUBLIC_VISTA_APP;
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.crema } }}>
      {/* Sin cuenta: bienvenida y acceso */}
      {/* Bienvenida sin cuenta; con cuenta redirige a términos o a la app */}
      <Stack.Screen name="index" />
      <Stack.Protected guard={!conCuenta && !web}>
        <Stack.Screen name="entrar" />
      </Stack.Protected>

      {/* Con cuenta pero sin aceptar los términos vigentes */}
      <Stack.Protected guard={conCuenta && debeAceptarTerminos && !web}>
        <Stack.Screen name="terminos" />
      </Stack.Protected>

      {/* La app */}
      <Stack.Protected guard={conCuenta && !debeAceptarTerminos && !web}>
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
      <Stack.Screen name="admin" />
    </Stack>
  );
}

export default function RootLayout() {
  const [fuentes, errorFuentes] = useFonts({
    Fraunces_800ExtraBold,
    Fraunces_900Black,
    Fraunces_900Black_Italic,
    Rubik_700Bold,
    Rubik_900Black,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  if (!fuentes && !errorFuentes) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <UbicacionProvider>
          <StatusBar style="dark" />
          <MarcoWeb>
            <Rutas />
          </MarcoWeb>
          <SinConexion />
        </UbicacionProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
