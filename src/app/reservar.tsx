import { router, useLocalSearchParams } from 'expo-router';
import { AlertTriangle, Check, Clock, Lock } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { PasoHeader } from '@/components/paso-header';
import { BottomBar, Btn, Card, Foto, scrollDefaults, Txt } from '@/components/ui';
import { getCaja, getLocal, usd } from '@/data';
import { colors, fonts, radius, screenPadding } from '@/theme';

export default function Reservar() {
  const { cajaId, cantidad } = useLocalSearchParams<{ cajaId: string; cantidad: string }>();
  const [acepta, setAcepta] = useState(false);
  const caja = getCaja(cajaId);
  const local = getLocal(caja.localId);
  const unidades = Number(cantidad) || 1;
  const dia = caja.dia === 'hoy' ? 'hoy' : 'mañana';

  return (
    <View style={styles.screen}>
      <PasoHeader paso={1} titulo="Tu reserva" />
      <ScrollView {...scrollDefaults} contentContainerStyle={styles.content}>
        <Card style={styles.resumen}>
          <Foto color={local.color} label="" style={styles.foto} />
          <View style={styles.flex}>
            <Txt variant="h3">
              {unidades} × {caja.nombre}
            </Txt>
            <Txt variant="muted">
              {local.nombre} · {local.zona}
            </Txt>
            <Txt variant="h3" color={colors.rojoPrecio}>
              {usd(caja.precio * unidades)}
            </Txt>
          </View>
        </Card>

        <View style={styles.horario}>
          <View style={styles.reloj}>
            <Clock size={24} color={colors.rojoPrecio} />
          </View>
          <View style={styles.flex}>
            <Txt variant="muted">Pasa a retirarla {dia} entre</Txt>
            <Txt style={styles.hora}>
              {caja.inicio} y {caja.fin}
            </Txt>
          </View>
        </View>
        <Txt variant="muted">Llega cuando puedas dentro de ese horario. Es el que puso el local para esta caja.</Txt>

        <View style={styles.condiciones}>
          <View style={styles.condicion}>
            <Clock size={18} color={colors.marron} />
            <Txt style={styles.flex}>
              Te apartamos la caja <Txt variant="bodyBold">10 minutos</Txt> mientras pagas.
            </Txt>
          </View>
          <View style={styles.condicion}>
            <Lock size={18} color={colors.marron} />
            <Txt style={styles.flex}>
              Cuando pagas, <Txt variant="bodyBold">tu reserva es final</Txt>: no se cancela ni se devuelve el pago.
            </Txt>
          </View>
          <View style={styles.condicion}>
            <AlertTriangle size={18} color={colors.marron} />
            <Txt style={styles.flex}>
              Si no llegas antes de las {caja.fin}, pierdes la caja. Si llega dañada, vencida o no te la entregan, el
              local te la repone o te devuelve el dinero.
            </Txt>
          </View>
        </View>

        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: acepta }}
          onPress={() => setAcepta(!acepta)}
          style={styles.acepta}>
          <View style={[styles.casilla, acepta && styles.casillaActiva]}>
            {acepta ? <Check size={16} color={colors.blanco} strokeWidth={3} /> : null}
          </View>
          <Txt style={styles.flex}>
            Entiendo que es una caja sorpresa: el contenido puede variar y puede contener alérgenos. Le compro a{' '}
            <Txt variant="bodyBold">{local.nombre}</Txt>; Salvao es la plataforma que conecta.
          </Txt>
        </Pressable>
      </ScrollView>

      <BottomBar>
        <Btn
          title="Continuar al pago"
          disabled={!acepta}
          onPress={() => router.push({ pathname: '/pagar', params: { cajaId: caja.id, cantidad: String(unidades) } })}
        />
      </BottomBar>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.crema },
  flex: { flex: 1 },
  content: { paddingHorizontal: screenPadding, paddingBottom: 24, gap: 14 },
  resumen: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  foto: { width: 70, height: 70, borderRadius: 12 },
  horario: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: radius.card,
    borderWidth: 2,
    borderColor: colors.coral,
    backgroundColor: colors.blanco,
  },
  reloj: {
    width: 50,
    height: 50,
    borderRadius: 12,
    backgroundColor: colors.rosa,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hora: { fontFamily: fonts.black, fontSize: 22, lineHeight: 28, color: colors.marron },
  condiciones: { gap: 12, padding: 16, borderRadius: radius.card, backgroundColor: colors.cremaOscura },
  condicion: { flexDirection: 'row', gap: 10 },
  acepta: {
    flexDirection: 'row',
    gap: 12,
    padding: 14,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
  },
  casilla: {
    width: 26,
    height: 26,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: colors.marronSuave,
    alignItems: 'center',
    justifyContent: 'center',
  },
  casillaActiva: { backgroundColor: colors.coral, borderColor: colors.coral },
});
