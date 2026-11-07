import { createContext, ReactNode, useContext, useMemo, useState } from 'react';

export type Metodo = 'Pago Móvil' | 'Zelle' | 'Zinli';

export type Orden = {
  id: string;
  cajaId: string;
  cantidad: number;
  total: number;
  metodo: Metodo;
  referencia: string;
  estado: 'verificando' | 'confirmada';
};

type AppState = {
  favoritos: string[];
  esFavorito: (localId: string) => boolean;
  alternarFavorito: (localId: string) => void;
  ordenes: Orden[];
  crearOrden: (orden: Omit<Orden, 'id' | 'estado'>) => string;
  confirmarOrden: (id: string) => void;
};

const ordenesIniciales: Orden[] = [
  {
    id: 'orden-cafe',
    cajaId: 'cafe-dia',
    cantidad: 1,
    total: 2.99,
    metodo: 'Pago Móvil',
    referencia: '5531',
    estado: 'verificando',
  },
  {
    id: 'orden-panaderia',
    cajaId: 'sorpresa-panaderia',
    cantidad: 1,
    total: 3.99,
    metodo: 'Pago Móvil',
    referencia: '8492',
    estado: 'confirmada',
  },
];

const AppStateContext = createContext<AppState | null>(null);

// Estado en memoria: se reinicia cada vez que se abre la app.
export function AppStateProvider({ children }: { children: ReactNode }) {
  const [favoritos, setFavoritos] = useState(['panaderia', 'arepera', 'restaurante']);
  const [ordenes, setOrdenes] = useState(ordenesIniciales);
  const [siguienteOrden, setSiguienteOrden] = useState(1);

  const value = useMemo<AppState>(
    () => ({
      favoritos,
      esFavorito: (localId) => favoritos.includes(localId),
      alternarFavorito: (localId) =>
        setFavoritos((actuales) =>
          actuales.includes(localId)
            ? actuales.filter((id) => id !== localId)
            : [...actuales, localId]
        ),
      ordenes,
      crearOrden: (orden) => {
        const id = `orden-${siguienteOrden}`;
        setSiguienteOrden(siguienteOrden + 1);
        setOrdenes((actuales) => [{ ...orden, id, estado: 'verificando' }, ...actuales]);
        return id;
      },
      confirmarOrden: (id) =>
        setOrdenes((actuales) =>
          actuales.map((orden) => (orden.id === id ? { ...orden, estado: 'confirmada' } : orden))
        ),
    }),
    [favoritos, ordenes, siguienteOrden]
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppState {
  const state = useContext(AppStateContext);
  if (!state) {
    throw new Error('useAppState debe usarse dentro de AppStateProvider');
  }
  return state;
}
