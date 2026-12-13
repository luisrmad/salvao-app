import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { anchoPanel, Segmentado } from '@/components/comercio-ui';
import { Cargando } from '@/components/estado';
import { Card, PrecioBs, scrollDefaults, Txt } from '@/components/ui';
import { fechaCaracas, usd } from '@/data';
import { usePeriodoActual, useOrdenesLocal, usePublicacionesLocal } from '@/lib/comercio';
import { NOMBRE_METODO } from '@/lib/ordenes';
import { colors, fonts, radius, screenPadding } from '@/theme';

type Periodo = 'hoy' | 'semana' | 'mes';
const VENDIDAS = ['pagada', 'entregada', 'no_retirada'];
const DIAS = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];
const coloresMetodo = [colors.marron, colors.coral, colors.mango];
const ALTO_BARRAS = 110;

function Barra({ fraccion, color }: { fraccion: number; color: string }) {
  return (
    <View style={styles.pista}>
      <View style={[styles.relleno, { width: `${Math.round(Math.min(1, fraccion) * 100)}%`, backgroundColor: color }]} />
    </View>
  );
}

// Fecha AAAA-MM-DD (Caracas) de inicio de cada período.
function inicioDe(periodo: Periodo): string {
  const hoy = fechaCaracas();
  if (periodo === 'hoy') return hoy;
  const [a, m, d] = hoy.split('-').map(Number);
  if (periodo === 'mes') return `${a}-${String(m).padStart(2, '0')}-01`;
  const fecha = new Date(Date.UTC(a, m - 1, d));
  const lunes = (fecha.getUTCDay() + 6) % 7;
  fecha.setUTCDate(fecha.getUTCDate() - lunes);
  return fecha.toISOString().slice(0, 10);
}

function textoFecha(f: string) {
  const [, m, d] = f.split('-');
  return `${Number(d)}/${Number(m)}`;
}

// K10 · Ventas del local, calculadas de sus órdenes reales.
export default function Ventas() {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const [periodo, setPeriodo] = useState<Periodo>('semana');
  const ordenes = useOrdenesLocal(35);
  const publicaciones = usePublicacionesLocal(inicioDe('mes') < inicioDe('semana') ? inicioDe('mes') : inicioDe('semana'));
  const periodoCuenta = usePeriodoActual();

  if (ordenes.isLoading || publicaciones.isLoading) return <Cargando />;

  const desde = inicioDe(periodo);
  const hoy = fechaCaracas();
  const fechaDe = (iso: string) => fechaCaracas(new Date(iso));
  const vendidas = (ordenes.data ?? []).filter(
    (o) => VENDIDAS.includes(o.estado) && fechaDe(o.retiro_inicio) >= desde && fechaDe(o.retiro_inicio) <= hoy
  );
  const pubs = (publicaciones.data ?? []).filter((p) => p.fecha >= desde && p.fecha <= hoy && !p.cancelada);

  const total = vendidas.reduce((s, o) => s + Number(o.total), 0);
  const cajasVendidas = vendidas.reduce((s, o) => s + o.cantidad, 0);
  const noRetiradas = vendidas.filter((o) => o.estado === 'no_retirada').reduce((s, o) => s + o.cantidad, 0);

  // Barras: por hora (hoy), por día (semana) o por semana (mes).
  let barras: { label: string; valor: number }[];
  if (periodo === 'hoy') {
    const horas = new Map<number, number>();
    for (const o of vendidas) {
      const h = Number(new Date(o.creado_en).toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: 'America/Caracas' }));
      horas.set(h, (horas.get(h) ?? 0) + o.cantidad);
    }
    const lista = [...horas.keys()].sort((a, b) => a - b);
    barras = lista.length
      ? lista.map((h) => ({ label: `${h % 12 || 12}${h < 12 ? 'a' : 'p'}`, valor: horas.get(h) ?? 0 }))
      : [{ label: '—', valor: 0 }];
  } else if (periodo === 'semana') {
    barras = DIAS.map((label, i) => {
      const f = new Date(`${desde}T12:00:00Z`);
      f.setUTCDate(f.getUTCDate() + i);
      const dia = f.toISOString().slice(0, 10);
      return { label, valor: vendidas.filter((o) => fechaDe(o.retiro_inicio) === dia).reduce((s, o) => s + o.cantidad, 0) };
    });
  } else {
    barras = [0, 1, 2, 3, 4].map((i) => ({
      label: `S${i + 1}`,
      valor: vendidas
        .filter((o) => Math.floor((Number(fechaDe(o.retiro_inicio).slice(8, 10)) - 1) / 7) === i)
        .reduce((s, o) => s + o.cantidad, 0),
    }));
  }
  const maxBarra = Math.max(1, ...barras.map((b) => b.valor));

  const metodos = (['pago_movil', 'zelle'] as const)
    .map((m) => {
      const deEste = vendidas.filter((o) => o.metodo === m);
      return { metodo: NOMBRE_METODO[m], monto: deEste.reduce((s, o) => s + Number(o.total), 0), cajas: deEste.reduce((s, o) => s + o.cantidad, 0) };
    })
    .filter((m) => m.cajas > 0);
  const maxMetodo = Math.max(1, ...metodos.map((m) => m.monto));

  const porNombre = new Map<string, { publicadas: number; vendidas: number }>();
  for (const p of pubs) {
    const actual = porNombre.get(p.nombre) ?? { publicadas: 0, vendidas: 0 };
    actual.publicadas += p.cantidad;
    porNombre.set(p.nombre, actual);
  }
  for (const o of vendidas) {
    const actual = porNombre.get(o.caja) ?? { publicadas: 0, vendidas: 0 };
    actual.vendidas += o.cantidad;
    porNombre.set(o.caja, actual);
  }
  const porCaja = [...porNombre.entries()].map(([nombre, v]) => ({ nombre, ...v, publicadas: Math.max(v.publicadas, v.vendidas) }));
  const publicadasTotal = porCaja.reduce((s, c) => s + c.publicadas, 0);
  const sinVender = Math.max(publicadasTotal - cajasVendidas, 0);
  const rango = periodo === 'hoy' ? 'hoy' : `${textoFecha(desde)} – ${textoFecha(hoy)}`;
  const datos = { rango, total, vendidas: cajasVendidas, noRetiradas, barras, metodos, porCaja, sinVender };
  const p = periodoCuenta.data;

  return (
    <ScrollView {...scrollDefaults} contentContainerStyle={styles.content}>
      {focused ? <StatusBar style="light" /> : null}
      <View style={[styles.hero, { paddingTop: insets.top + 12 }]}>
        <View style={[styles.heroInterno, anchoPanel]}>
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
          <PrecioBs monto={datos.total} style={{ color: colors.cremaOscura, fontSize: 14 }} />
          <Txt color={colors.cremaOscura}>
            {datos.vendidas} cajas vendidas
            {datos.noRetiradas > 0 ? ` · ${datos.noRetiradas} no las retiraron` : ''}
          </Txt>
        </View>
        </View>
      </View>

      <View style={[styles.body, anchoPanel]}>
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
          {datos.metodos.length === 0 ? <Txt variant="muted">Todavía no hay ventas en este período.</Txt> : null}
          {datos.metodos.map((metodo, index) => (
            <View key={metodo.metodo} style={[styles.metodoRow, index > 0 && styles.borde]}>
              <Txt style={styles.metodoNombre}>{metodo.metodo}</Txt>
              <View style={styles.flex}>
                <Barra fraccion={metodo.monto / maxMetodo} color={coloresMetodo[index % coloresMetodo.length]} />
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Txt variant="bodyBold">
                  {usd(metodo.monto)}
                  <Txt variant="small"> · {metodo.cajas}</Txt>
                </Txt>
                <PrecioBs monto={metodo.monto} />
              </View>
            </View>
          ))}
          <Txt variant="small">Montos en dólares y su equivalente en bolívares a la tasa BCV de hoy. Lo recibiste directo en tus cuentas.</Txt>
        </Card>

        <Card style={styles.gap}>
          <View>
            <Txt variant="h3">Cómo se vendió cada caja</Txt>
            <Txt variant="muted">Publicadas vs. vendidas {periodo === 'hoy' ? 'hoy' : periodo === 'semana' ? 'esta semana' : 'este mes'}</Txt>
          </View>
          {datos.porCaja.length === 0 ? <Txt variant="muted">No publicaste cajas en este período.</Txt> : null}
          {[...datos.porCaja]
            .sort((a, b) => b.vendidas / (b.publicadas || 1) - a.vendidas / (a.publicadas || 1))
            .map((caja, index) => {
              const fraccion = caja.publicadas ? caja.vendidas / caja.publicadas : 0;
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
              <Txt variant="muted">
                {p ? `Período en curso: ${textoFecha(p.desde)} – ${textoFecha(p.hasta)} · ${usd(p.total)} hasta ahora` : 'Comisiones y membresía'}
              </Txt>
            </View>
            <ChevronRight size={20} color={colors.rojoPrecio} />
          </Card>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingBottom: 24 },
  hero: { backgroundColor: colors.marron, paddingHorizontal: screenPadding, paddingBottom: 22 },
  heroInterno: { gap: 16 },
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
