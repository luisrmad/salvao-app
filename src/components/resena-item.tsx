import { Star } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Txt } from '@/components/ui';
import { colors } from '@/theme';

export type ResenaPublica = {
  id: string;
  autor: string;
  estrellas: number;
  texto: string | null;
  respuesta: string | null;
  creado_en: string;
};

function fechaRelativa(iso: string): string {
  const dias = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (dias <= 0) return 'Hoy';
  if (dias === 1) return 'Ayer';
  if (dias < 30) return `Hace ${dias} días`;
  return new Date(iso).toLocaleDateString('es-VE', { day: 'numeric', month: 'short', timeZone: 'America/Caracas' });
}

export function Estrellas({ n, size = 13 }: { n: number; size?: number }) {
  return (
    <View style={styles.estrellas} accessibilityLabel={`${n} de 5 estrellas`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={size} color={colors.mango} fill={i <= n ? colors.mango : 'transparent'} />
      ))}
    </View>
  );
}

export function ResenaItem({ resena }: { resena: ResenaPublica }) {
  return (
    <View style={styles.resena}>
      <View style={styles.top}>
        <Txt variant="bodyBold">{resena.autor}</Txt>
        <Txt variant="small">{fechaRelativa(resena.creado_en)}</Txt>
      </View>
      <Estrellas n={resena.estrellas} />
      {resena.texto ? <Txt>{resena.texto}</Txt> : null}
      {resena.respuesta ? (
        <View style={styles.respuesta}>
          <Txt variant="small" color={colors.marron}>
            Respuesta del local
          </Txt>
          <Txt variant="muted">{resena.respuesta}</Txt>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  resena: { gap: 4, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.borde },
  top: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  estrellas: { flexDirection: 'row', gap: 2 },
  respuesta: { marginTop: 6, padding: 10, borderRadius: 10, backgroundColor: colors.cremaOscura },
});
