// En la web no hay notificaciones push: la app del cliente es solo móvil.
export async function registrarPush(_preguntar: boolean): Promise<boolean> {
  return false;
}

export function usePush(_conSesion: boolean) {}
