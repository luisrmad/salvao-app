import { createContext, ReactNode, useContext, useMemo, useState } from 'react';

import {
  OrdenComercio,
  ordenesIniciales,
  Plantilla,
  plantillasIniciales,
  Reporte,
  reportesIniciales,
  ResenaComercio,
  resenasIniciales,
} from '@/comercio-data';

export type ResultadoValidacion =
  | { tipo: 'ok'; orden: OrdenComercio }
  | { tipo: 'usada'; orden: OrdenComercio }
  | { tipo: 'sin-pago'; orden: OrdenComercio }
  | { tipo: 'no-existe' };

type ComercioState = {
  plantillas: Plantilla[];
  guardarPlantilla: (plantilla: Plantilla) => void;
  crearPlantilla: () => string;
  publicadas: Record<string, number>;
  publicar: (plantilla: Plantilla) => void;
  ordenes: OrdenComercio[];
  getOrden: (codigo: string) => OrdenComercio | undefined;
  confirmarPago: (codigo: string) => void;
  rechazarPago: (codigo: string) => void;
  validarCodigo: (codigo: string) => ResultadoValidacion;
  entregar: (codigo: string) => void;
  reportes: Reporte[];
  resolverReporte: (id: string, solucion: string) => void;
  resenas: ResenaComercio[];
  responderResena: (id: string, respuesta: string) => void;
};

const ComercioContext = createContext<ComercioState | null>(null);

function horaActual(): string {
  return new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

// Estado en memoria del modo comercio: se reinicia cada vez que se abre la app.
export function ComercioProvider({ children }: { children: ReactNode }) {
  const [plantillas, setPlantillas] = useState(plantillasIniciales);
  const [publicadas, setPublicadas] = useState<Record<string, number>>({ panaderia: 5 });
  const [ordenes, setOrdenes] = useState(ordenesIniciales);
  const [reportes, setReportes] = useState(reportesIniciales);
  const [resenas, setResenas] = useState(resenasIniciales);
  const [siguiente, setSiguiente] = useState(1);

  const value = useMemo<ComercioState>(() => {
    const cambiarEstado = (codigo: string, cambios: Partial<OrdenComercio>) =>
      setOrdenes((actuales) =>
        actuales.map((orden) => (orden.codigo === codigo ? { ...orden, ...cambios } : orden))
      );
    const getOrden = (codigo: string) => ordenes.find((orden) => orden.codigo === codigo);

    return {
      plantillas,
      guardarPlantilla: (plantilla) =>
        setPlantillas((actuales) => actuales.map((item) => (item.id === plantilla.id ? plantilla : item))),
      crearPlantilla: () => {
        const id = `plantilla-${siguiente}`;
        setSiguiente(siguiente + 1);
        setPlantillas((actuales) => [
          ...actuales,
          {
            id,
            nombre: 'Caja nueva',
            precio: 3,
            precioVitrina: 9,
            dia: 'hoy',
            inicio: '6:00 PM',
            fin: '7:30 PM',
            descripcion: '',
            cantidad: 3,
          },
        ]);
        return id;
      },
      publicadas,
      publicar: (plantilla) => {
        setPlantillas((actuales) => actuales.map((item) => (item.id === plantilla.id ? plantilla : item)));
        setPublicadas((actuales) => ({ ...actuales, [plantilla.id]: plantilla.cantidad }));
      },
      ordenes,
      getOrden,
      confirmarPago: (codigo) => cambiarEstado(codigo, { estado: 'pagada' }),
      rechazarPago: (codigo) => cambiarEstado(codigo, { estado: 'rechazada' }),
      validarCodigo: (codigo) => {
        const orden = getOrden(codigo);
        if (!orden || orden.estado === 'rechazada') return { tipo: 'no-existe' };
        if (orden.estado === 'entregada') return { tipo: 'usada', orden };
        if (orden.estado !== 'pagada') return { tipo: 'sin-pago', orden };
        return { tipo: 'ok', orden };
      },
      entregar: (codigo) => cambiarEstado(codigo, { estado: 'entregada', entregadaA: horaActual() }),
      reportes,
      resolverReporte: (id, solucion) =>
        setReportes((actuales) =>
          actuales.map((reporte) => (reporte.id === id ? { ...reporte, resuelto: solucion } : reporte))
        ),
      resenas,
      responderResena: (id, respuesta) =>
        setResenas((actuales) =>
          actuales.map((resena) => (resena.id === id ? { ...resena, respuesta } : resena))
        ),
    };
  }, [plantillas, publicadas, ordenes, reportes, resenas, siguiente]);

  return <ComercioContext.Provider value={value}>{children}</ComercioContext.Provider>;
}

export function useComercio(): ComercioState {
  const state = useContext(ComercioContext);
  if (!state) {
    throw new Error('useComercio debe usarse dentro de ComercioProvider');
  }
  return state;
}
