import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { Clock, Landmark, LucideIcon, Smartphone, Store, Wallet } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  TextInput,
  View,
} from 'react-native';

import { Metodo, useAppState } from '@/app-state';
import { PasoHeader } from '@/components/paso-header';
import { BottomBar, Btn, Card, scrollDefaults, Txt } from '@/components/ui';
import { bolivares, getCaja, getLocal, TASA_BCV, usd } from '@/data';
import { colors, fonts, radius, screenPadding } from '@/theme';

const metodos: { nombre: Metodo; icon: LucideIcon }[] = [
  { nombre: 'Pago Móvil', icon: Smartphone },
  { nombre: 'Zelle', icon: Landmark },
  { nombre: 'Zinli', icon: Wallet },
];

const SEGUNDOS_APARTADO = 10 * 60;

function datosDelLocal(metodo: Metodo, nombreLocal: string): { label: string; valor: string }[] {
  if (metodo === 'Pago Móvil') {
    return [
      { label: 'Banco', valor: '0102 · Banco de Venezuela' },
      { label: 'Teléfono', valor: '0414-000 0000' },
      { label: 'RIF', valor: `J-00000000-0 · ${nombreLocal} C.A.` },
    ];
  }
  return [
    { label: 'Correo', valor: `pagos@${metodo.toLowerCase()}-ejemplo.com` },
    { label: 'Titular', valor: `${nombreLocal} C.A.` },
  ];
}

function Dato({ label, valor }: { label: string; valor: string }) {
  return (
    <View style={styles.dato}>
      <View style={styles.flex}>
        <Txt variant="small">{label}</Txt>
        <Txt variant="h3">{valor}</Txt>
      </View>
      <CopiarBtn valor={valor} />
    </View>
  );
}

function CopiarBtn({ valor }: { valor: string }) {
  const [copiado, setCopiado] = useState(false);

  const copiar = async () => {
    await Clipboard.setStringAsync(valor);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1500);
  };

  return (
    <Pressable style={styles.copiar} onPress={copiar}>
      <Txt variant="h3" style={styles.copiarText}>
        {copiado ? 'Copiado' : 'Copiar'}
      </Txt>
    </Pressable>
  );
}

export default function Pagar() {
  const { cajaId, cantidad } = useLocalSearchParams<{ cajaId: string; cantidad: string }>();
  const { crearOrden } = useAppState();
  const caja = getCaja(cajaId);
  const local = getLocal(caja.localId);
  const unidades = Number(cantidad) || 1;

  const [metodo, setMetodo] = useState<Metodo>('Pago Móvil');
  const [referencia, setReferencia] = useState('');
  const [usarDescuento, setUsarDescuento] = useState(false);
  const [segundos, setSegundos] = useState(SEGUNDOS_APARTADO);

  useEffect(() => {
    const timer = setInterval(() => setSegundos((actual) => Math.max(actual - 1, 0)), 1000);
    return () => clearInterval(timer);
  }, []);

  const totalUsd = caja.precio * unidades - (usarDescuento ? 1 : 0);
  const enBs = metodo === 'Pago Móvil';
  const montoTexto = enBs ? bolivares(totalUsd) : usd(totalUsd);
  const reloj = `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`;

  const enviar = () => {
    const orden = crearOrden({ cajaId: caja.id, cantidad: unidades, total: totalUsd, metodo, referencia });
    router.replace({ pathname: '/verificando', params: { orden, nueva: '1' } });
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <PasoHeader
        paso={2}
        titulo="Paga al local"
        right={
          <View style={styles.reloj}>
            <Clock size={15} color={colors.rojoPrecio} />
            <Txt variant="h3" color={colors.rojoPrecio} style={styles.relojText}>
              {reloj}
            </Txt>
          </View>
        }
      />
      <ScrollView {...scrollDefaults} contentContainerStyle={styles.content}>
        <View style={styles.aviso}>
          <Store size={22} color={colors.mango} />
          <Txt color={colors.blanco} style={styles.flex}>
            Le compras y le pagas directo a{' '}
            <Txt variant="bodyBold" color={colors.blanco}>
              {local.nombre}
            </Txt>
            . Salvao solo conecta y no recibe tu dinero.
          </Txt>
        </View>

        <Txt variant="h3">¿Cómo vas a pagar?</Txt>
        <View style={styles.metodos}>
          {metodos.map(({ nombre, icon: Icon }) => (
            <Pressable
              key={nombre}
              onPress={() => setMetodo(nombre)}
              style={[styles.metodo, metodo === nombre && styles.metodoActivo]}>
              <Icon size={22} color={metodo === nombre ? colors.coral : colors.marron} />
              <Txt variant="h3" style={styles.metodoText}>
                {nombre}
              </Txt>
            </Pressable>
          ))}
        </View>

        <Card style={styles.pago}>
          <View style={styles.dato}>
            <View style={styles.flex}>
              <Txt variant="small">Monto exacto a transferir</Txt>
              <Txt style={styles.monto}>{montoTexto}</Txt>
              {enBs ? (
                <Txt variant="small">
                  {usd(totalUsd)} · Tasa BCV del {TASA_BCV.fecha}: Bs. {TASA_BCV.valor.toFixed(2).replace('.', ',')}
                </Txt>
              ) : null}
            </View>
            <CopiarBtn valor={enBs ? (totalUsd * TASA_BCV.valor).toFixed(2).replace('.', ',') : totalUsd.toFixed(2)} />
          </View>
          {enBs ? (
            <View style={styles.nota}>
              <Txt variant="muted">Paga el monto exacto, con los céntimos, para que el local identifique tu pago rápido.</Txt>
            </View>
          ) : null}
          {datosDelLocal(metodo, local.nombre).map((dato) => (
            <Dato key={dato.label} {...dato} />
          ))}
        </Card>

        <Txt variant="h3">Últimos 4 dígitos de la referencia</Txt>
        <TextInput
          value={referencia}
          onChangeText={(texto) => setReferencia(texto.replace(/\D/g, '').slice(0, 4))}
          placeholder="Ej. 8492"
          placeholderTextColor={colors.marronSuave}
          keyboardType="number-pad"
          maxLength={4}
          style={styles.referencia}
        />

        <View style={styles.pana}>
          <TextInput
            placeholder="¿Te invitó un pana? Su código"
            placeholderTextColor={colors.marronSuave}
            autoCapitalize="characters"
            style={styles.panaInput}
          />
          <Pressable
            style={styles.agregar}
            onPress={() => Alert.alert('Próximamente', 'Los códigos de pana todavía no están en la versión de prueba.')}>
            <Txt variant="h3" style={styles.copiarText}>
              Agregar
            </Txt>
          </Pressable>
        </View>
        <Txt variant="small">Solo en tu primer rescate. Tu pana gana $1 cuando retires esta caja.</Txt>

        <View style={styles.descuento}>
          <View style={styles.flex}>
            <Txt variant="h3">Usar $1 de mi descuento</Txt>
            <Txt variant="small">
              Te quedan $2 por invitar panas. Pagarías{' '}
              {enBs ? bolivares(caja.precio * unidades - 1) : usd(caja.precio * unidades - 1)}.
            </Txt>
          </View>
          <Switch
            value={usarDescuento}
            onValueChange={setUsarDescuento}
            trackColor={{ true: colors.verdeOk, false: colors.borde }}
          />
        </View>
      </ScrollView>

      <BottomBar>
        <View style={styles.total}>
          <Txt variant="muted">Total a pagar al local</Txt>
          <Txt variant="h2">{montoTexto}</Txt>
        </View>
        <Btn title="Ya pagué, enviar referencia" disabled={referencia.length < 4} onPress={enviar} />
      </BottomBar>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.crema },
  flex: { flex: 1 },
  content: { paddingHorizontal: screenPadding, paddingBottom: 24, gap: 12 },
  reloj: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.rosa,
  },
  relojText: { fontSize: 14 },
  aviso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: radius.card,
    backgroundColor: colors.marron,
  },
  metodos: { flexDirection: 'row', gap: 8 },
  metodo: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
  },
  metodoActivo: { borderWidth: 2, borderColor: colors.coral, backgroundColor: '#FFF4F2' },
  metodoText: { fontSize: 13 },
  pago: { gap: 14 },
  dato: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  monto: { fontFamily: fonts.black, fontSize: 28, lineHeight: 36, color: colors.rojoPrecio },
  nota: { padding: 12, borderRadius: 12, backgroundColor: colors.cremaOscura },
  copiar: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.crema,
  },
  copiarText: { fontSize: 13 },
  referencia: {
    height: 54,
    paddingHorizontal: 16,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
    fontFamily: fonts.bold,
    fontSize: 18,
    letterSpacing: 3,
    color: colors.marron,
  },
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
  descuento: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: radius.card,
    backgroundColor: colors.cremaOscura,
  },
  total: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
});
