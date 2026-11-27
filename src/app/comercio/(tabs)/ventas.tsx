import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Periodo, quincenas, ventas } from '@/comercio-data';
import { Segmentado } from '@/components/comercio-ui';
import { Card, scrollDefaults, Txt } from '@/components/ui';
import { usd } from '@/data';
import { colors, fonts, radius, screenPadding } from '@/theme';

const coloresMetodo = [colors.marron, colors.coral, colors.mango];
const ALTO_BARRAS = 110;

function Barra({ fraccion, color }: { fraccion: number; color: string }) {
  return (
    <View style={styles.pista}>
      <View style={[styles.relleno, { width: `${Math.round(Math.min(1, fraccion) * 100)}%`, backgroundColor: color }]} />
    </View>
  );
}

export default function Ventas() {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const [periodo, setPeriodo] = useState<Periodo>('semana');
  const datos = ventas[periodo];
  const maxBarra = Math.max(1, ...datos.barras.map((barra) => barra.valor));
  const maxMetodo = Math.max(1, ...datos.metodos.map((metodo) => metodo.monto));
  const cerrada = quincenas.find((quincena) => !quincena.enCurso);

  return (
    <ScrollView {...scrollDefaults} contentContainerStyle={styles.content}>
      {focused ? <StatusBar style="light" /> : null}
      <View style={[styles.hero, { paddingTop: insets.top + 12 }]}>
        <Txt style={styles.titulo}>Ventas</Txt>
        <Segmentado
          oscuro
          opciones={[
            { valor: 'hoy', label: 'Hoy' },
            { valor: 'semana', label: 'Semana' },
            { valor: 'mes', label: 'Mes' },
          ]}
          valor={periodo}
          onChange={setPeriodo}
        />
        <View>
          <Txt color={colors.cremaOscura}>Total vendido · {datos.rango}</Txt>
          <Txt style={styles.total}>{usd(datos.total)}</Txt>
          <Txt color={colors.cremaOscura}>
            {datos.vendidas} cajas vendidas
            {datos.noRetiradas > 0 ? ` · ${datos.noRetiradas} no las retiraron` : ''}
          </Txt>
        </View>
      </View>

      <View style={styles.body}>
        <Card style={styles.gap}>
          <Txt variant="h3">{periodo === 'hoy' ? 'Cajas vendidas por hora' : periodo === 'semana' ? 'Cajas vendidas por día' : 'Cajas vendidas por semana'}</Txt>
          <View style={styles.grafico}>
            {datos.barras.map((barra) => {
              const esMax = barra.valor === maxBarra;
              return (
                <View key={barra.label} style={styles.columna}>
                  <Txt variant={esMax ? 'h3' : 'muted'}>{barra.valor}</Txt>
                  <View
                    style={[
                      styles.barra,
                      {
                        height: Math.max(6, (barra.valor / maxBarra) * ALTO_BARRAS),
                        backgroundColor: esMax ? colors.rojoPrecio : colors.coral,
                      },
                    ]}
                  />
                  <Txt variant="muted">{barra.label}</Txt>
                </View>
              );
            })}
          </View>
        </Card>

        <Card style={styles.gap}>
          <Txt variant="h3">Cómo te pagaron</Txt>
          {datos.metodos.map((metodo, index) => (
            <View key={metodo.metodo} style={[styles.metodoRow, index > 0 && styles.borde]}>
              <Txt style={styles.metodoNombre}>{metodo.metodo}</Txt>
              <View style={styles.flex}>
                <Barra fraccion={metodo.monto / maxMetodo} color={coloresMetodo[index % coloresMetodo.length]} />
              </View>
              <Txt variant="bodyBold">
                {usd(metodo.monto)}
                <Txt variant="small"> · {metodo.cajas}</Txt>
              </Txt>
            </View>
          ))}
          <Txt variant="small">Montos que recibiste directo en tus cuentas.</Txt>
        </Card>

        <Card style={styles.gap}>
          <View>
            <Txt variant="h3">Cómo se vendió cada caja</Txt>
            <Txt variant="muted">Publicadas vs. vendidas {periodo === 'hoy' ? 'hoy' : periodo === 'semana' ? 'esta semana' : 'este mes'}</Txt>
          </View>
          {[...datos.porCaja]
            .sort((a, b) => b.vendidas / b.publicadas - a.vendidas / a.publicadas)
            .map((caja, index) => {
              const fraccion = caja.vendidas / caja.publicadas;
              return (
                <View key={caja.nombre} style={[styles.metodoRow, index > 0 && styles.borde]}>
                  <Txt style={styles.cajaNombre}>{caja.nombre}</Txt>
                  <View style={styles.flex}>
                    <Barra fraccion={fraccion} color={fraccion >= 0.8 ? colors.verde : colors.mango} />
                  </View>
                  <Txt variant="bodyBold">
                    {caja.vendidas}
                    <Txt variant="small"> de {caja.publicadas}</Txt>
                  </Txt>
                </View>
              );
            })}
          <Txt variant="small">
            La caja con más publicadas sin vender es la que más merma te deja: ajusta cuántas publicas de esa.
          </Txt>
          <View style={styles.dosColumnas}>
            <View style={[styles.mini, { backgroundColor: '#FFF1D6' }]}>
              <Txt variant="muted">Pagadas, no retiradas</Txt>
              <Txt variant="h1" style={styles.negro}>
                {datos.noRetiradas}
              </Txt>
            </View>
            <View style={[styles.mini, { backgroundColor: colors.arena }]}>
              <Txt variant="muted">Publicadas sin vender</Txt>
              <Txt variant="h1" style={styles.negro}>
                {datos.sinVender}
              </Txt>
            </View>
          </View>
        </Card>

        <Pressable onPress={() => router.push('/comercio/estado-cuenta')}>
          <Card style={styles.cuenta}>
            <View style={styles.flex}>
              <Txt variant="h3">Estado de cuenta con Salvao</Txt>
              <Txt variant="muted">Comisiones y mensualidad · {cerrada?.label}</Txt>
            </View>
            <ChevronRight size={20} color={colors.rojoPrecio} />
          </Card>
        </Pressable>
        <Txt variant="small">Datos de ejemplo</Txt>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingBottom: 24 },
  hero: { backgroundColor: colors.marron, paddingHorizontal: screenPadding, paddingBottom: 22, gap: 16 },
  titulo: { fontFamily: fonts.black, fontSize: 27, lineHeight: 33, color: colors.blanco },
  total: { fontFamily: fonts.black, fontSize: 40, lineHeight: 48, color: colors.blanco },
  body: { paddingHorizontal: screenPadding, paddingTop: 22, gap: 14 },
  gap: { gap: 12 },
  grafico: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8 },
  columna: { flex: 1, alignItems: 'center', gap: 6 },
  barra: { width: '100%', maxWidth: 40, borderRadius: 8 },
  metodoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 10 },
  borde: { borderTopWidth: 1, borderTopColor: colors.borde },
  metodoNombre: { width: 86 },
  cajaNombre: { width: 110 },
  pista: { height: 10, borderRadius: 5, backgroundColor: colors.arena, overflow: 'hidden' },
  relleno: { height: 10, borderRadius: 5 },
  dosColumnas: { flexDirection: 'row', gap: 10 },
  mini: { flex: 1, padding: 14, borderRadius: radius.card },
  negro: { fontFamily: fonts.black },
  cuenta: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
