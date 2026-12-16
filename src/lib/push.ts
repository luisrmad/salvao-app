import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { supabase } from '@/lib/supabase';

// Notificaciones al celular (Andrea, 16 dic 2026): cuando un local favorito publica una caja.
// El servidor las envía con el servicio push de Expo; aquí solo pedimos permiso y guardamos el token.

const nativo = Platform.OS === 'ios' || Platform.OS === 'android';

if (nativo) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

function projectId(): string | undefined {
  return Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
}

// Pide permiso (solo si `preguntar`) y guarda el token del teléfono en la cuenta.
export async function registrarPush(preguntar: boolean): Promise<boolean> {
  try {
    if (!nativo || !Device.isDevice || !projectId()) return false;
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Cajas de tus favoritos',
        importance: AndroidImportance.HIGH,
      });
    }
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted' && preguntar) status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== 'granted') return false;
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId: projectId() });
    const { error } = await supabase.rpc('guardar_push_token', { p_token: token, p_plataforma: Platform.OS });
    return !error;
  } catch {
    // Expo Go en Android no recibe push: no es un error para la persona.
    return false;
  }
}

// En la app con sesión: refresca el token si ya dio permiso y abre el local al tocar una notificación.
export function usePush(conSesion: boolean) {
  useEffect(() => {
    if (conSesion) void registrarPush(false);
  }, [conSesion]);

  const respuesta = Notifications.useLastNotificationResponse();
  useEffect(() => {
    const url = respuesta?.notification.request.content.data?.url;
    if (conSesion && typeof url === 'string' && url.startsWith('/')) router.push(url as never);
  }, [respuesta, conSesion]);
}
