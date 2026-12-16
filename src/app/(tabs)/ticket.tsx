import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Check, Flag, MessageCircle, Navigation, ShoppingBag } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Cargando, ErrorCarga } from '@/components/estado';
import { Btn, NumberBullet, scrollDefaults, Txt } from '@/components/ui';
import { horaCaracas, usd } from '@/data';
import { useCatalogo } from '@/lib/catalogo';
import { comoLlegar, escribirAlLocal } from '@/lib/contacto';
import { useMisOrdenes } from '@/lib/ordenes';
import { colors, fonts, radius, screenPadding } from '@/theme';

function diaDe(iso: string): string {
  const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Caracas' });
  const dia = new Date(iso).toLocaleDateString('en-CA', { timeZone: 'America/Caracas' });
  return dia === hoy ? 'hoy' : 'mañana';
}

// Se actualiza cada 30 segundos para la cuenta regresiva del retiro.
function useAhora() {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAhora(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  return ahora;
}

function duracion(ms: number): string {
  const min = Math.max(Math.ceil(ms / 60_000), 1);
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h} h${m ? ` ${m} min` : ''}` : `${m} min`;
}

// "Empieza en 1 h 10 min" / "Quedan 25 min" / "Terminó".
function cuenta(ahora: number, inicio: string, fin: string): { etiqueta: string; valor: string } {
  const i = new Date(inicio).getTime();
  const f = new Date(fin).getTime();
  if (ahora < i) return { etiqueta: 'Empieza en', valor: duracion(i - ahora) };
  if (ahora < f) return { etiqueta: 'Puedes ir ya', valor: `Quedan ${duracion(f - ahora)}` };
  return { etiqueta: 'El horario', valor: 'ya terminó' };
}

export default function Ticket() {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { orden: ordenId } = useLocalSearchParams<{ orden?: string }>();
  const { data: ordenes, isLoading, error, refetch } = useMisOrdenes();
  const { getLocal } = useCatalogo();
  const ahora = useAhora();

  if (isLoading) return <Cargando />;
  if (error) return <ErrorCarga error={error} reintentar={refetch} />;

  // La orden pedida, o la próxima caja pagada por retirar.
  const pagadas = (ordenes ?? []).filter((o) => o.estado === 'pagada');
  const orden =
    (ordenId ? ordenes?.find((o) => o.id === ordenId && o.estado === 'pagada') : undefined) ??
    pagadas.sort((a, b) => (a.publicaciones?.retiro_inicio ?? '').localeCompare(b.publicaciones?.retiro_inicio ?? ''))[0];

  if (!orden || !orden.codigo_retiro || !orden.publicaciones) {
    return (
      <View style={[styles.vacio, { paddingTop: insets.top + 40 }]}>
        <ShoppingBag size={42} color={colors.marronSuave} />
        <Txt variant="h2" style={styles.centro}>
          No tienes cajas por retirar
        </Txt>
        <Txt variant="muted" style={styles.centro}>
          Cuando el local confirme tu pago, aquí verás tu código de retiro.
        </Txt>
        <Btn title="Buscar cajas" onPress={() => router.navigate('/')} />
      </View>
    );
  }

  const local = getLocal(orden.local_id);
  const caja = orden.publicaciones;
  // Los 4 números que el cliente le dice al local para retirar.
  const digitos = orden.codigo_retiro;
  const dia = diaDe(caja.retiro_inicio);
  const fin = horaCaracas(caja.retiro_fin);

  return (
    <ScrollView {...scrollDefaults} contentContainerStyle={styles.content}>
      {focused ? <StatusBar style="light" /> : null}
      <View style={[styles.hero, { paddingTop: insets.top + 8 }]}>
        <View style={styles.check}>
          <Check size={28} color={colors.verde} strokeWidth={3} />
        </View>
        <Txt variant="h1" color={colors.blanco} style={styles.titulo}>
          ¡Salvao! Tu caja es tuya
        </Txt>
        <Txt color={colors.blanco}>{local?.nombre ?? 'El local'} confirmó tu pago</Txt>
      </View>

      <View style={styles.ticket}>
        <View style={styles.ticketHeader}>
          <View style={styles.flex}>
            <Txt variant="h3">
              {orden.cantidad > 1 ? `${orden.cantidad} × ` : ''}
              {caja.nombre}
            </Txt>
            {local ? (
              <Txt variant="muted">
                {local.nombre} · {local.direccion}
              </Txt>
            ) : null}
          </View>
          <Txt variant="h3" color={colors.rojoPrecio} style={styles.precio}>
            {usd(orden.total)}
          </Txt>
        </View>

        <Txt variant="muted" style={[styles.centro, styles.codigoLabel]}>
          Código de retiro
        </Txt>
        <View
          style={styles.digitos}
          accessible
          accessibilityLabel={`Código de retiro ${digitos.split('').join(' ')}`}>
          {digitos.split('').map((digito, i) => (
            <View key={i} style={styles.digito}>
              <Txt style={styles.digitoTexto}>{digito}</Txt>
            </View>
          ))}
        </View>
        <Txt variant="small" style={styles.centro}>
          Orden #{orden.numero}
        </Txt>

        <View style={[styles.retiro, styles.retiroFila]}>
          <View style={styles.flex}>
            <Txt variant="small" color={colors.marron}>
              Retira {dia} entre
            </Txt>
            <Txt variant="h3">
              {horaCaracas(caja.retiro_inicio)} y {fin}
            </Txt>
          </View>
          <View style={styles.derecha}>
            <Txt variant="small" color={colors.marron}>
              {cuenta(ahora, caja.retiro_inicio, caja.retiro_fin).etiqueta}
            </Txt>
            <Txt variant="h3" color={colors.rojoPrecio}>
              {cuenta(ahora, caja.retiro_inicio, caja.retiro_fin).valor}
            </Txt>
          </View>
        </View>

        {local ? (
          <View style={styles.botones}>
            <Btn
              title="Cómo llegar"
              kind="outline"
              style={styles.flex}
              icon={<Navigation size={16} color={colors.marron} />}
              onPress={() => comoLlegar(local)}
            />
            {local.whatsapp ? (
              <Btn
                title="Escribir"
                kind="outline"
                style={styles.flex}
                icon={<MessageCircle size={16} color={colors.marron} />}
                onPress={() =>
                  escribirAlLocal(local, `Hola, soy cliente de Salvao (orden #${orden.numero}). Tengo una pregunta sobre mi caja.`)
                }
              />
            ) : null}
          </View>
        ) : null}
      </View>

      <View style={styles.pasos}>
        <Txt variant="h2">Al llegar al local</Txt>
        <View style={styles.paso}>
          <NumberBullet n={1} background={colors.mango} color={colors.marron} />
          <Txt style={styles.flex}>Dile al personal que vienes a retirar un Salvao.</Txt>
        </View>
        <View style={styles.paso}>
          <NumberBullet n={2} background={colors.mango} color={colors.marron} />
          <Txt style={styles.flex}>
            Dile tu código de retiro: <Txt variant="bodyBold">{digitos}</Txt>.
          </Txt>
        </View>
        <View style={styles.paso}>
          <NumberBullet n={3} background={colors.mango} color={colors.marron} />
          <Txt style={styles.flex}>El local te la entrega empacada. Si quieres, trae tu bolsa.</Txt>
        </View>

        <View style={styles.legal}>
          <Txt variant="muted">
            Le compraste a <Txt variant="muted" style={styles.negrita}>{local?.nombre ?? 'el local'}</Txt>; Salvao es la
            plataforma que conecta. Tu reserva está pagada y es final: si no llegas antes de las {fin}, el local puede
            disponer de la caja.
          </Txt>
        </View>

        <Btn
          title="Reportar un problema con mi caja"
          kind="outline"
          icon={<Flag size={16} color={colors.marron} />}
          onPress={() => router.push({ pathname: '/reportar', params: { orden: orden.id } })}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  vacio: { flex: 1, alignItems: 'center', gap: 12, paddingHorizontal: screenPadding, backgroundColor: colors.crema },
  content: { paddingBottom: 24 },
  hero: {
    alignItems: 'center',
    gap: 6,
    paddingBottom: 90,
    paddingHorizontal: screenPadding,
    backgroundColor: colors.verde,
  },
  check: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.blanco,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  titulo: { fontFamily: fonts.black },
  ticket: {
    gap: 8,
    marginTop: -70,
    marginHorizontal: screenPadding,
    padding: 18,
    borderRadius: 24,
    backgroundColor: colors.blanco,
    shadowColor: colors.marron,
    shadowOpacity: 0.1,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
  },
  ticketHeader: { flexDirection: 'row', gap: 8 },
  precio: { fontFamily: fonts.bold },
  centro: { textAlign: 'center' },
  codigoLabel: { marginTop: 10 },
  digitos: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginBottom: 6 },
  digito: {
    width: 58,
    height: 72,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.marron,
    backgroundColor: colors.cremaOscura,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digitoTexto: { fontFamily: fonts.bold, fontSize: 36, lineHeight: 42, color: colors.marron },
  retiro: { padding: 12, borderRadius: 12, backgroundColor: colors.cremaOscura },
  retiroFila: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  derecha: { alignItems: 'flex-end' },
  botones: { flexDirection: 'row', gap: 8 },
  pasos: { gap: 12, paddingHorizontal: screenPadding, marginTop: 22 },
  paso: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  legal: { padding: 14, borderRadius: radius.card, backgroundColor: colors.arena },
  negrita: { fontFamily: fonts.bodyBold },
});
