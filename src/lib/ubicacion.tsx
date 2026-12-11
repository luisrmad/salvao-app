import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

// Zonas de lanzamiento para elegir a mano (C06) si la persona no comparte su ubicación.
export const ZONAS = [
  { nombre: 'Chacao', lat: 10.4955, lng: -66.8535 },
  { nombre: 'Altamira', lat: 10.4995, lng: -66.849 },
  { nombre: 'Los Palos Grandes', lat: 10.501, lng: -66.844 },
  { nombre: 'Las Mercedes', lat: 10.4835, lng: -66.8595 },
] as const;

type Punto = { lat: number; lng: number };

type Ubicacion = {
  ubicacion: Punto | null;
  zona: string; // lo que se muestra arriba en Explorar
  fuente: 'gps' | 'manual' | 'ninguna';
  permiso: Location.PermissionStatus | null;
  pedirPermiso: () => Promise<boolean>;
  usarActual: () => Promise<boolean>;
  elegirZona: (nombre: string) => Promise<void>;
};

const CLAVE = 'salvao.zona';
const UbicacionContext = createContext<Ubicacion | null>(null);

// La ubicación solo se usa en el teléfono para ordenar por cercanía: no se guarda en el servidor.
export function UbicacionProvider({ children }: { children: ReactNode }) {
  const [ubicacion, setUbicacion] = useState<Punto | null>(null);
  const [zona, setZona] = useState('Chacao');
  const [fuente, setFuente] = useState<Ubicacion['fuente']>('ninguna');
  const [permiso, setPermiso] = useState<Location.PermissionStatus | null>(null);

  const leerGps = useCallback(async () => {
    try {
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setUbicacion({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      setFuente('gps');
      setZona('Tu ubicación');
      await AsyncStorage.removeItem(CLAVE);
      return true;
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    (async () => {
      const guardada = await AsyncStorage.getItem(CLAVE);
      const manual = ZONAS.find((z) => z.nombre === guardada);
      const { status } = await Location.getForegroundPermissionsAsync();
      setPermiso(status);
      if (manual) {
        setUbicacion({ lat: manual.lat, lng: manual.lng });
        setZona(manual.nombre);
        setFuente('manual');
      } else if (status === 'granted') {
        await leerGps();
      }
    })();
  }, [leerGps]);

  const value = useMemo<Ubicacion>(
    () => ({
      ubicacion,
      zona,
      fuente,
      permiso,
      pedirPermiso: async () => {
        const { status } = await Location.requestForegroundPermissionsAsync();
        setPermiso(status);
        return status === 'granted' ? leerGps() : false;
      },
      usarActual: async () => {
        if (permiso !== 'granted') {
          const { status } = await Location.requestForegroundPermissionsAsync();
          setPermiso(status);
          if (status !== 'granted') return false;
        }
        return leerGps();
      },
      elegirZona: async (nombre) => {
        const elegida = ZONAS.find((z) => z.nombre === nombre);
        if (!elegida) return;
        setUbicacion({ lat: elegida.lat, lng: elegida.lng });
        setZona(elegida.nombre);
        setFuente('manual');
        await AsyncStorage.setItem(CLAVE, elegida.nombre);
      },
    }),
    [ubicacion, zona, fuente, permiso, leerGps]
  );

  return <UbicacionContext.Provider value={value}>{children}</UbicacionContext.Provider>;
}

export function useUbicacion(): Ubicacion {
  const u = useContext(UbicacionContext);
  if (!u) throw new Error('useUbicacion debe usarse dentro de UbicacionProvider');
  return u;
}
