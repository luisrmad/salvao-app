import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { COMISION, quincenas } from '@/comercio-data';
import { Filas, VolverHeader } from '@/components/comercio-ui';
import { Btn, Pill, proximamente, scrollDefaults, Txt } from '@/components/ui';
import { usd } from '@/data';
import { DIAS_PARA_PAGAR } from '@/plan';
import { colors, fonts, radius, screenPadding } from '@/theme';

type MetodoSalvao = 'Pago Móvil' | 'Zelle';

// Datos de ejemplo de las cuentas de Salvao.
const cuentasSalvao: Record<MetodoSalvao, string> = {
  'Pago Móvil': 'Banco 0102 · J-00000000-0 · 0414-000 0000',
  Zelle: 'pagos@salvao.app',
};

export default function EstadoCuenta() {
  const [quincenaId, setQuincenaId] = useState(quincenas[0].id);
  const [metodo, setMetodo] = useState<MetodoSalvao>('Pago Móvil');
  const quincena = quincenas.find((item) => item.id === quincenaId) ?? quincenas[0];

  const comision = quincena.vendido * COMISION;
  const total = comision + quincena.mensualidad - quincena.creditos;

  const filas = [
    {
      label: 'Vendiste en Salvao',
      detalle: `${quincena.cajas} cajas · te lo pagaron directo`,
      valor: usd(quincena.vendido),
    },
    { label: `Comisión ${Math.round(COMISION * 100)}%`, detalle: 'Sobre el total vendido', valor: usd(comision) },
  ];
  if (quincena.mensualidad > 0) {
    filas.push({
      label: `Membresía de ${quincena.mesMensualidad}`,
      detalle: 'Plan aliado mensual',
      valor: usd(quincena.mensualidad),
    });
  }
  const filaCreditos = {
    label: 'Créditos de referidos',
    detalle: `${quincena.creditos} ${quincena.creditos === 1 ? 'cliente usó' : 'clientes usaron'} $1 · lo pone Salvao`,
    valor: `−${usd(quincena.creditos)}`,
    color: colors.verde,
  };

  const reportarPago = () =>
    Alert.alert(`Pagar por ${metodo}`, `${cuentasSalvao[metodo]}\n\nMonto: ${usd(total)}`, [
      { text: 'Cerrar', style: 'cancel' },
      {
        text: 'Ya pagué',
        onPress: () => Alert.alert('¡Gracias!', 'Revisamos tu pago y te avisamos por WhatsApp.'),
      },
    ]);

  return (
    <View style={styles.screen}>
      <VolverHeader titulo="Estado de cuenta" />
      <ScrollView {...scrollDefaults} contentContainerStyle={styles.content}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {quincenas.map((item) => {
            const activa = item.id === quincenaId;
            return (
              <Pressable
                key={item.id}
                onPress={() => setQuincenaId(item.id)}
                style={[styles.chip, activa && styles.chipActivo]}>
                <Txt variant="h3" color={activa ? colors.blanco : colors.marron}>
                  {item.label}
                  {item.enCurso ? ' · en curso' : ''}
                </Txt>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.total}>
          <Txt color={colors.cremaOscura}>{quincena.enCurso ? 'Llevas acumulado' : 'Total a pagar a Salvao'}</Txt>
          <Txt style={styles.totalCifra}>{usd(total)}</Txt>
          <Pill background={colors.mango}>
            {quincena.enCurso ? 'Se cierra el 31/10' : `Vence el ${quincena.vence}`}
          </Pill>
        </View>

        <View>
          <Filas filas={[...filas, filaCreditos]} style={styles.sinBordeAbajo} />
          <View style={styles.totalFila}>
            <Txt variant="h3">Total a pagar</Txt>
            <Txt variant="h2" style={styles.negro}>
              {usd(total)}
            </Txt>
          </View>
        </View>

        <View style={styles.notaVerde}>
          <Txt color={colors.verde}>
            Cuando un cliente usa su crédito de $1, te paga $1 menos. Salvao te lo descuenta aquí, así no pierdes nada.
          </Txt>
        </View>

        {quincena.enCurso ? (
          <Txt variant="muted">Podrás pagar cuando cierre este período.</Txt>
        ) : (
          <>
            <Txt variant="h3">Págale a Salvao por</Txt>
            <View style={styles.metodos}>
              {(Object.keys(cuentasSalvao) as MetodoSalvao[]).map((item) => (
                <Pressable
                  key={item}
                  onPress={() => setMetodo(item)}
                  style={[styles.metodo, metodo === item && styles.metodoActivo]}>
                  <Txt variant="h3">{item}</Txt>
                </Pressable>
              ))}
            </View>
            <Btn title="Ver datos y reportar pago" onPress={reportarPago} />
          </>
        )}
        <Pressable style={styles.link} onPress={proximamente}>
          <Txt variant="link">Descargar lista de las {quincena.cajas} ventas (PDF)</Txt>
        </Pressable>
        <Txt variant="small" style={styles.centro}>
          Tienes {DIAS_PARA_PAGAR} días para pagar desde que cierra el período. Si no pagas, tu local deja de aparecer en la app hasta que te pongas al día.
        </Txt>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.crema },
  content: { paddingHorizontal: screenPadding, paddingBottom: 32, gap: 16 },
  chips: { gap: 8 },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
  },
  chipActivo: { backgroundColor: colors.marron, borderColor: colors.marron },
  total: { gap: 6, padding: 20, borderRadius: radius.card, backgroundColor: colors.marron },
  totalCifra: { fontFamily: fonts.black, fontSize: 40, lineHeight: 48, color: colors.blanco },
  sinBordeAbajo: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0, borderBottomWidth: 0 },
  totalFila: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderWidth: 1,
    borderTopWidth: 2,
    borderColor: colors.borde,
    borderBottomLeftRadius: radius.card,
    borderBottomRightRadius: radius.card,
    backgroundColor: colors.blanco,
  },
  negro: { fontFamily: fonts.black },
  notaVerde: { padding: 14, borderRadius: radius.card, backgroundColor: colors.verdeClaro },
  metodos: { flexDirection: 'row', gap: 10 },
  metodo: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 16,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
  },
  metodoActivo: { borderWidth: 2, borderColor: colors.coral },
  link: { alignItems: 'center', paddingVertical: 4 },
  centro: { textAlign: 'center' },
});
