// En el teléfono no hay diseño de dos columnas: el título es texto simple y no hay decoración.
// La versión de la web está en aliado-arte.web.tsx.
import { Txt } from '@/components/ui';
import { colors } from '@/theme';

export function TituloAliado({ titulo, acento }: { titulo: string; acento?: string }) {
  return (
    <Txt variant="display" color={colors.blanco}>
      {titulo} {acento}
    </Txt>
  );
}

export function DecoracionAliado() {
  return null;
}
