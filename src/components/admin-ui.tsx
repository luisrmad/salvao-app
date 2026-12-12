import { ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { anchoPanel } from '@/components/comercio-ui';
import { Cargando, ErrorCarga } from '@/components/estado';
import { scrollDefaults, Txt } from '@/components/ui';
import { colors, radius, screenPadding } from '@/theme';

type Consulta = { isLoading: boolean; isRefetching?: boolean; error: unknown; refetch: () => unknown };

// Marco común de las pantallas de admin: título, recarga y estados de carga/error.
export function AdminPantalla({
  titulo,
  subtitulo,
  consulta,
  children,
}: {
  titulo: string;
  subtitulo?: string;
  consulta?: Consulta;
  children: ReactNode;
}) {
  if (consulta?.isLoading) return <Cargando />;
  if (consulta?.error) return <ErrorCarga error={consulta.error} reintentar={() => void consulta.refetch()} />;
  return (
    <ScrollView
      {...scrollDefaults}
      style={styles.screen}
      contentContainerStyle={[styles.content, anchoPanel]}
      refreshControl={
        consulta ? (
          <RefreshControl refreshing={!!consulta.isRefetching} onRefresh={() => void consulta.refetch()} />
        ) : undefined
      }>
      <View style={styles.cabecera}>
        <Txt variant="display">{titulo}</Txt>
        {subtitulo ? <Txt variant="muted">{subtitulo}</Txt> : null}
      </View>
      {children}
    </ScrollView>
  );
}

export function Tarjeta({ children, destacada }: { children: ReactNode; destacada?: boolean }) {
  return <View style={[styles.tarjeta, destacada && styles.destacada]}>{children}</View>;
}

export function Vacio({ children }: { children: ReactNode }) {
  return (
    <View style={styles.vacio}>
      <Txt variant="muted" style={styles.centro}>
        {children}
      </Txt>
    </View>
  );
}

export function Acciones({ children }: { children: ReactNode }) {
  return <View style={styles.acciones}>{children}</View>;
}

export function fechaHora(iso: string) {
  return new Date(iso).toLocaleString('es-VE', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'America/Caracas',
  });
}

export function fechaDia(fecha: string) {
  const [, m, d] = fecha.split('-');
  return `${Number(d)}/${Number(m)}`;
}

export const adminStyles = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  input: {
    height: 48,
    paddingHorizontal: 14,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
    color: colors.marron,
    fontSize: 15,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
  },
  chipActivo: { backgroundColor: colors.marron, borderColor: colors.marron },
  boton: { flexGrow: 1, flexBasis: 160 },
});

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.crema },
  content: { padding: screenPadding, paddingBottom: 40, gap: 14 },
  cabecera: { gap: 4, marginBottom: 6 },
  tarjeta: {
    gap: 10,
    padding: 16,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
  },
  destacada: { borderColor: colors.mango, borderWidth: 2 },
  vacio: { padding: 28, borderRadius: radius.card, backgroundColor: colors.arena },
  centro: { textAlign: 'center' },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4 },
});
