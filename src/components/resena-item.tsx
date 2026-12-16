import { Star } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Txt } from '@/components/ui';
import { colors, fonts } from '@/theme';

export type ResenaPublica = {
  id: string;
  autor: string;
  estrellas: number;
  texto: string | null;
  respuesta: string | null;
  creado_en: string;
};

export function fechaRelativa(iso: string): string {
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

function iniciales(autor: string) {
  return (
    autor
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || '?'
  );
}

const FONDOS = ['#FDE7B0', '#E4EBDA', '#F6D9D6', '#EADFD3'];

export function ResenaItem({ resena, nombreLocal }: { resena: ResenaPublica; nombreLocal?: string }) {
  const fondo = FONDOS[resena.autor.length % FONDOS.length];
  return (
    <View style={styles.resena}>
      <View style={styles.top}>
        <View style={[styles.avatar, { backgroundColor: fondo }]}>
          <Txt variant="small" style={styles.avatarTexto}>
            {iniciales(resena.autor)}
          </Txt>
        </View>
        <View style={styles.flex}>
          <Txt variant="bodyBold">{resena.autor}</Txt>
          <Txt variant="small">{fechaRelativa(resena.creado_en)}</Txt>
        </View>
        <Estrellas n={resena.estrellas} />
      </View>
      {resena.texto ? <Txt>{resena.texto}</Txt> : null}
      {resena.respuesta ? (
        <View style={styles.respuesta}>
          <Txt variant="small" color={colors.marron} style={styles.respuestaTitulo}>
            Respuesta de {nombreLocal ?? 'el local'}
          </Txt>
          <Txt variant="muted">{resena.respuesta}</Txt>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  resena: { gap: 8, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.borde },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  flex: { flex: 1 },
  avatar: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  avatarTexto: { fontFamily: fonts.bold, color: colors.marron },
  estrellas: { flexDirection: 'row', gap: 2 },
  respuesta: {
    padding: 10,
    borderRadius: 10,
    backgroundColor: colors.blanco,
    borderLeftWidth: 3,
    borderLeftColor: colors.mango,
  },
  respuestaTitulo: { fontFamily: fonts.bodyBold },
});
