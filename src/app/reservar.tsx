import { router, useLocalSearchParams } from 'expo-router';
import { AlertTriangle, Check, Clock, Lock } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, TextInput, View } from 'react-native';

import { PasoHeader } from '@/components/paso-header';
import { CajaAgotada } from '@/components/caja-agotada';
import { Cargando } from '@/components/estado';
import { BottomBar, Btn, Card, Foto, PrecioBs, scrollDefaults, Txt } from '@/components/ui';
import { usd } from '@/data';
import { useAuth } from '@/lib/auth';
import { useCatalogo } from '@/lib/catalogo';
import { useMiResumen, useReservar } from '@/lib/ordenes';
import { mensajeDeError, supabase } from '@/lib/supabase';
import { colors, fonts, radius, screenPadding } from '@/theme';

export default function Reservar() {
  const { cajaId, cantidad } = useLocalSearchParams<{ cajaId: string; cantidad: string }>();
  const [acepta, setAcepta] = useState(false);
  const [usarCredito, setUsarCredito] = useState(false);
  const [codigoPana, setCodigoPana] = useState('');
  const [panaAplicado, setPanaAplicado] = useState(false);
  const { perfil, referidosActivos } = useAuth();
  const { getCaja, getLocal, cargando } = useCatalogo();
  const { data: resumen } = useMiResumen();
  const reservar = useReservar();
  const caja = getCaja(cajaId);
  const local = caja ? getLocal(caja.localId) : undefined;
  const unidades = Math.min(Math.max(Number(cantidad) || 1, 1), 5);

  if (cargando) return <Cargando />;
  if (!caja || !local || caja.quedan < unidades) return <CajaAgotada localId={local?.id} />;

  const dia = caja.dia === 'hoy' ? 'hoy' : 'mañana';
  const credito = Math.min(resumen?.credito_disponible ?? 0, 1);
  const subtotal = caja.precio * unidades;
  const total = subtotal - (usarCredito ? Math.min(credito, subtotal) : 0);
  const puedeUsarPana = referidosActivos && !perfil?.referido_por && (resumen?.cajas ?? 0) === 0;

  const aplicarPana = async () => {
    const { error } = await supabase.rpc('usar_codigo_referido', { p_codigo: codigoPana });
    if (error) {
      Alert.alert('Código de pana', mensajeDeError(error));
      return;
    }
    setPanaAplicado(true);
  };

  const continuar = async () => {
    try {
      const orden = await reservar.mutateAsync({ publicacion: caja.id, cantidad: unidades, usarCredito });
      router.replace({ pathname: '/pagar', params: { orden: orden.id } });
    } catch (e) {
      Alert.alert('No pudimos apartar tu caja', mensajeDeError(e));
    }
  };

  return (
    <View style={styles.screen}>
      <PasoHeader paso={1} titulo="Tu reserva" />
      <ScrollView {...scrollDefaults} contentContainerStyle={styles.content}>
        <Card style={styles.resumen}>
          <Foto color={local.color} local={local} emojiSize={26} style={styles.foto} />
          <View style={styles.flex}>
            <Txt variant="h3">
              {unidades} × {caja.nombre}
            </Txt>
            <Txt variant="muted">
              {local.nombre} · {local.zona}
            </Txt>
            <Txt variant="h3" color={colors.rojoPrecio}>
              {usd(subtotal)}
            </Txt>
            <PrecioBs monto={subtotal} />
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

        {puedeUsarPana ? (
          panaAplicado ? (
            <View style={styles.panaOk}>
              <Check size={18} color={colors.verde} />
              <Txt color={colors.verde} style={styles.flex}>
                Código de pana aplicado. Tu pana gana $1 cuando retires esta caja.
              </Txt>
            </View>
          ) : (
            <>
              <View style={styles.pana}>
                <TextInput
                  value={codigoPana}
                  onChangeText={(t) => setCodigoPana(t.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
                  placeholder="¿Te invitó un pana? Su código"
                  placeholderTextColor={colors.marronSuave}
                  autoCapitalize="characters"
                  style={styles.panaInput}
                />
                <Pressable
                  style={[styles.agregar, codigoPana.length < 6 && styles.deshabilitado]}
                  disabled={codigoPana.length < 6}
                  onPress={aplicarPana}>
                  <Txt variant="h3" style={styles.agregarTexto}>
                    Agregar
                  </Txt>
                </Pressable>
              </View>
              <Txt variant="small">Solo en tu primer rescate.</Txt>
            </>
          )
        ) : null}

        {credito > 0 ? (
          <View style={styles.descuento}>
            <View style={styles.flex}>
              <Txt variant="h3">Usar {usd(credito)} de mi crédito</Txt>
              <Txt variant="small">
                Tienes {usd(resumen?.credito_disponible ?? 0)} por invitar panas. Se usa $1 por reserva.
              </Txt>
            </View>
            <Switch
              value={usarCredito}
              onValueChange={setUsarCredito}
              trackColor={{ true: colors.verdeOk, false: colors.borde }}
            />
          </View>
        ) : null}
      </ScrollView>

      <BottomBar>
        <Btn
          title={reservar.isPending ? 'Apartando…' : 'Apartar y pagar'}
          right={usd(total)}
          disabled={!acepta || reservar.isPending}
          onPress={continuar}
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
  pana: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 6,
    paddingLeft: 12,
    borderRadius: radius.button,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.marronSuave,
  },
  panaInput: { flex: 1, fontFamily: fonts.body, fontSize: 13, color: colors.marron },
  agregar: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, backgroundColor: colors.mango },
  agregarTexto: { fontSize: 13 },
  deshabilitado: { opacity: 0.5 },
  panaOk: { flexDirection: 'row', gap: 8, padding: 12, borderRadius: radius.card, backgroundColor: colors.verdeClaro },
  descuento: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: radius.card,
    backgroundColor: colors.cremaOscura,
  },
});
