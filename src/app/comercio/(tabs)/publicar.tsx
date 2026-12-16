import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Minus, Plus, User } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useEsEscritorio } from '@/components/comercio-tab-bar';
import { anchoPanel, parsePrecio, Segmentado } from '@/components/comercio-ui';
import { Cargando } from '@/components/estado';
import { AvisoCampo, Btn, Card, Etiqueta, Pill, PrecioBs, scrollDefaults, Txt } from '@/components/ui';
import { fechaCaracas, horaCaracas, textoTasa, usd } from '@/data';
import { useTasa } from '@/lib/catalogo';
import { useAuth } from '@/lib/auth';
import {
  Plantilla,
  useArchivarPlantilla,
  useCancelarPublicacion,
  useComercio,
  useGuardarPlantilla,
  usePlantillas,
  usePublicacionesLocal,
  usePublicar,
} from '@/lib/comercio';
import { avisar, confirmar } from '@/lib/dialogo';
import { mensajeDeError } from '@/lib/supabase';
import { COMISION } from '@/plan';
import { colors, fonts, radius, screenPadding } from '@/theme';

type Borrador = {
  id: string | null; // null = caja nueva
  nombre: string;
  descripcion: string;
  precio: string;
  precioVitrina: string;
  // Andrea (15 dic): el local escoge si escribe el precio en $ o el % de descuento, y la app calcula el otro.
  modoPrecio: 'precio' | 'descuento';
  descuento: string;
  dia: 'hoy' | 'manana';
  inicio: string; // "6:00 PM"
  fin: string;
  cantidad: number;
};

const NUEVA: Borrador = {
  id: null,
  nombre: 'Caja sorpresa',
  descripcion: '',
  precio: '3.00',
  precioVitrina: '9.00',
  modoPrecio: 'precio',
  descuento: '',
  dia: 'hoy',
  inicio: '6:00 PM',
  fin: '7:30 PM',
  cantidad: 3,
};

// "18:00:00" → "6:00 PM"
function hora12(hora: string): string {
  const [h, m] = hora.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

// "6:00 PM", "6 pm", "18:00" → "18:00" (o null si no se entiende)
function hora24(texto: string): string | null {
  const t = texto.trim().toLowerCase().replace(/\./g, '');
  const m = t.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/);
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2] ?? '0');
  if (min > 59) return null;
  if (m[3]) {
    if (h < 1 || h > 12) return null;
    if (m[3] === 'pm' && h !== 12) h += 12;
    if (m[3] === 'am' && h === 12) h = 0;
  } else if (h > 23) return null;
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

function aBorrador(p: Plantilla, dia: Borrador['dia'], cantidad: number): Borrador {
  return {
    id: p.id,
    nombre: p.nombre,
    descripcion: p.descripcion,
    precio: Number(p.precio).toFixed(2),
    precioVitrina: Number(p.precio_vitrina).toFixed(2),
    modoPrecio: 'precio',
    descuento: '',
    dia,
    inicio: hora12(p.inicio),
    fin: hora12(p.fin),
    cantidad,
  };
}

const MIN_DESCRIPCION = 10;
// Descuento mínimo para publicar (Andrea, 15 dic 2026). La base de datos aplica la misma regla.
const MIN_DESCUENTO = 30;

function redondear(n: number) {
  return Math.round(n * 100) / 100;
}

// Lo que falla en los precios, para avisar en rojo mientras se escribe.
function errorDePrecio(b: Pick<Borrador, 'modoPrecio' | 'descuento'>, precio: number, vitrina: number): string | null {
  if (vitrina <= 0) return 'Escribe el valor en vitrina de lo que trae la caja.';
  if (b.modoPrecio === 'descuento') {
    const pct = parsePrecio(b.descuento);
    if (!b.descuento.trim()) return `Escribe el descuento: mínimo ${MIN_DESCUENTO}%.`;
    if (pct >= 100 || precio <= 0) return 'La caja no puede costar $0. Pon un descuento menor.';
    if (pct < MIN_DESCUENTO) return `El descuento tiene que ser de al menos ${MIN_DESCUENTO}%.`;
    return null;
  }
  if (precio <= 0) return 'La caja no puede costar $0. Escribe un precio mayor que cero.';
  if (precio >= vitrina) return 'El precio Salvao tiene que ser menor que el valor en vitrina.';
  const maximo = redondear(vitrina * (1 - MIN_DESCUENTO / 100));
  if (precio > maximo)
    return `El descuento tiene que ser de al menos ${MIN_DESCUENTO}%. Con ${usd(vitrina)} en vitrina, la caja puede costar hasta ${usd(maximo)}.`;
  return null;
}

function manana() {
  return fechaCaracas(new Date(Date.now() + 86_400_000));
}

// K02 · Publicar las cajas del día desde una plantilla.
export default function Publicar() {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const escritorio = useEsEscritorio();
  const { local } = useComercio();
  // Sin forma de cobro el cliente no tiene cómo pagar: la base de datos tampoco deja publicar.
  // Pago Móvil es obligatorio; Zelle es opcional (Andrea, 15 dic 2026).
  const sinDatosPago =
    !!local && !(local.titular && local.pago_movil_banco && local.pago_movil_telefono && local.pago_movil_rif);
  const sinFotos = !!local && (!local.logo_url || !local.foto_url);
  const faltan = [sinDatosPago ? 'tu Pago Móvil y el titular' : null, sinFotos ? 'tu logo y una foto del local por fuera' : null].filter(Boolean);
  const { salir } = useAuth();
  const plantillas = usePlantillas();
  const publicaciones = usePublicacionesLocal();
  const guardar = useGuardarPlantilla();
  const publicar = usePublicar();
  const cancelar = useCancelarPublicacion();
  const archivar = useArchivarPlantilla();
  const [elegida, setElegida] = useState<Borrador | null>(null);
  const [ahora] = useState(() => Date.now());
  const { tasa } = useTasa();

  if (plantillas.isLoading || publicaciones.isLoading) return <Cargando />;

  const hoy = fechaCaracas();
  const pubs = (publicaciones.data ?? []).filter((p) => !p.cancelada);
  const publicacionDe = (plantillaId: string | null, dia: Borrador['dia']) =>
    pubs.find((p) => p.plantilla_id === plantillaId && p.fecha === (dia === 'hoy' ? hoy : manana()));
  const primera = plantillas.data?.[0];
  const borrador = elegida ?? (primera ? aBorrador(primera, 'hoy', publicacionDe(primera.id, 'hoy')?.cantidad ?? 3) : NUEVA);

  const cambiar = (cambios: Partial<Borrador>) => setElegida({ ...borrador, ...cambios });
  // Al cambiar de modo se pasa el valor de un campo al otro, para no perder lo escrito.
  const cambiarModo = (modoPrecio: Borrador['modoPrecio']) => {
    if (modoPrecio === borrador.modoPrecio) return;
    if (modoPrecio === 'descuento') {
      const v = parsePrecio(borrador.precioVitrina);
      const p = parsePrecio(borrador.precio);
      cambiar({ modoPrecio, descuento: v > 0 && p > 0 && p < v ? String(Math.round((1 - p / v) * 100)) : '' });
    } else {
      cambiar({ modoPrecio, precio: precio > 0 ? precio.toFixed(2) : '' });
    }
  };
  const elegir = (p: Plantilla) => setElegida(aBorrador(p, 'hoy', publicacionDe(p.id, 'hoy')?.cantidad ?? 3));

  const elegirPublicacion = (p: (typeof pubs)[number]) => {
    const plantilla = plantillas.data?.find((x) => x.id === p.plantilla_id);
    if (plantilla) setElegida(aBorrador(plantilla, p.fecha === hoy ? 'hoy' : 'manana', p.cantidad));
  };
  const enLaApp = [...pubs].sort((a, b) => a.retiro_inicio.localeCompare(b.retiro_inicio));

  const vitrina = parsePrecio(borrador.precioVitrina);
  const precio =
    borrador.modoPrecio === 'descuento'
      ? Math.max(redondear(vitrina * (1 - parsePrecio(borrador.descuento) / 100)), 0)
      : parsePrecio(borrador.precio);
  const descuento = vitrina > 0 ? Math.round((1 - precio / vitrina) * 100) : 0;
  const errorPrecio = errorDePrecio(borrador, precio, vitrina);
  const ventasTotal = borrador.cantidad * precio;
  const comision = ventasTotal * COMISION;
  const preciosValidos = !errorPrecio;

  const deHoy = pubs.filter((p) => p.fecha === hoy);
  const totalPublicadas = deHoy.reduce((suma, p) => suma + p.cantidad, 0);
  const reservadasHoy = deHoy.reduce((suma, p) => suma + p.reservadas, 0);
  const yaPublicada = publicacionDe(borrador.id, borrador.dia);
  const minimo = Math.max(1, yaPublicada?.reservadas ?? 0);
  const ocupado = guardar.isPending || publicar.isPending;
  const oculto = local && local.estado !== 'activo';

  const menuDeCuenta = () =>
    Alert.alert(local?.nombre ?? 'Mi local', 'Panel de aliado', [
      { text: 'Estado de cuenta', onPress: () => router.push('/comercio/estado-cuenta') },
      { text: 'Datos del local', onPress: () => router.push('/comercio/ajustes') },
      { text: 'Cerrar sesión', style: 'destructive', onPress: () => void salir() },
      { text: 'Cancelar', style: 'cancel' },
    ]);

  const onPublicar = async () => {
    if (!preciosValidos) {
      avisar('Revisa el precio', errorPrecio ?? '');
      return;
    }
    if (borrador.nombre.trim().length < 2) {
      avisar('Ponle nombre a la caja', 'Así la verán los clientes en la app.');
      return;
    }
    if (borrador.descripcion.trim().length < MIN_DESCRIPCION) {
      avisar(
        'Dale una idea al cliente de lo que puede encontrar',
        'Antes de publicar, escribe qué tipo de productos pueden venir en tu caja, por ejemplo: "Panes, cachitos o algún dulce de nuestra vitrina". No tiene que ser exacto: es para que quien la compre sepa qué esperar y llegue con ganas.'
      );
      return;
    }
    const inicio = hora24(borrador.inicio);
    const fin = hora24(borrador.fin);
    if (!inicio || !fin) {
      avisar('Revisa el horario', 'Escribe las horas así: 6:00 PM.');
      return;
    }
    try {
      const plantilla = await guardar.mutateAsync({
        id: borrador.id,
        nombre: borrador.nombre.trim(),
        descripcion: borrador.descripcion.trim(),
        precio,
        precioVitrina: vitrina,
        inicio,
        fin,
      });
      await publicar.mutateAsync({
        plantilla: plantilla.id,
        fecha: borrador.dia === 'hoy' ? hoy : manana(),
        cantidad: borrador.cantidad,
      });
      setElegida({ ...borrador, id: plantilla.id });
      avisar(
        '¡Listo!',
        `${borrador.cantidad} ${borrador.cantidad === 1 ? 'caja publicada' : 'cajas publicadas'} para retirar ${
          borrador.dia === 'hoy' ? 'hoy' : 'mañana'
        } de ${hora12(inicio)} a ${hora12(fin)}.`
      );
    } catch (e) {
      avisar('No pudimos publicar', mensajeDeError(e));
    }
  };

  const onCancelar = async () => {
    if (!yaPublicada) return;
    const pagadas = yaPublicada.reservadas;
    const ok = await confirmar(
      'Quitar esta publicación',
      pagadas
        ? `Ya hay ${pagadas} ${pagadas === 1 ? 'caja reservada' : 'cajas reservadas'}. Si la quitas, tendrás que devolverles el dinero a esos clientes.`
        : 'La caja deja de verse en la app.',
      'Quitar',
      true
    );
    if (!ok) return;
    try {
      const afectadas = await cancelar.mutateAsync(yaPublicada.id);
      if (afectadas) avisar('Publicación quitada', `Devuelve el dinero a ${afectadas} ${afectadas === 1 ? 'cliente' : 'clientes'}.`);
    } catch (e) {
      avisar('No pudimos quitarla', mensajeDeError(e));
    }
  };

  const onArchivar = async () => {
    if (!borrador.id) return;
    if (!(await confirmar('Borrar esta plantilla', 'Ya no aparecerá en tu lista. Lo que ya publicaste sigue igual.', 'Borrar', true)))
      return;
    try {
      await archivar.mutateAsync(borrador.id);
      setElegida(null);
    } catch (e) {
      avisar('No pudimos borrarla', mensajeDeError(e));
    }
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior="padding">
      {focused ? <StatusBar style="light" /> : null}
      <ScrollView {...scrollDefaults} contentContainerStyle={styles.content}>
        <View style={[styles.hero, { paddingTop: insets.top + 12 }]}>
          <View style={[styles.heroInterno, anchoPanel]}>
          <View style={styles.heroRow}>
            {local?.logo_url ? (
              <Image source={{ uri: local.logo_url }} style={styles.logo} />
            ) : (
              <View style={styles.logo}>
                <Txt variant="h2">{local?.nombre.trim()[0]?.toUpperCase() ?? 'S'}</Txt>
              </View>
            )}
            <View style={styles.flex}>
              <Txt variant="h2" color={colors.blanco} numberOfLines={1}>
                {local?.nombre ?? ''}
              </Txt>
              <View style={styles.abierto}>
                <View style={[styles.punto, oculto && styles.puntoRojo]} />
                <Txt color={colors.cremaOscura}>
                  {oculto
                    ? local?.estado === 'oculto_por_pago'
                      ? 'Oculto: tienes un pago pendiente'
                      : 'Suspendido: escríbenos'
                    : 'Abierto en Salvao'}
                </Txt>
              </View>
            </View>
            {!escritorio ? (
              <Pressable accessibilityLabel="Cuenta del local" style={styles.cuenta} onPress={menuDeCuenta}>
                <User size={20} color={colors.blanco} />
              </Pressable>
            ) : null}
          </View>
          <View style={styles.stats}>
            <View style={[styles.stat, styles.statOscura]}>
              <Txt color={colors.cremaOscura}>Reservadas hoy</Txt>
              <Txt style={[styles.statValor, { color: colors.blanco }]}>
                {reservadasHoy} de {totalPublicadas}
              </Txt>
            </View>
            <Pressable style={[styles.stat, styles.statMango]} onPress={() => router.navigate('/comercio/ordenes')}>
              <Txt>Órdenes</Txt>
              <Txt style={styles.statValor}>Ver</Txt>
            </Pressable>
          </View>
          </View>
        </View>

        <View style={[styles.body, anchoPanel]}>
          {oculto ? (
            <View style={styles.alerta}>
              <Txt variant="h3" color={colors.rojoPrecio}>
                Tus cajas no se ven en la app
              </Txt>
              <Txt>
                {local?.estado === 'oculto_por_pago'
                  ? 'Tienes un estado de cuenta vencido. Apenas lo pagues y lo confirmemos, tu local vuelve a aparecer.'
                  : 'Tu local está suspendido. Escríbele al equipo de Salvao.'}
              </Txt>
              {local?.estado === 'oculto_por_pago' ? (
                <Btn title="Ver estado de cuenta" kind="dark" onPress={() => router.push('/comercio/estado-cuenta')} />
              ) : null}
            </View>
          ) : null}
          {faltan.length ? (
            <View style={styles.alerta}>
              <Txt variant="h3" color={colors.rojoPrecio}>
                Antes de publicar, completa tu local
              </Txt>
              <Txt>
                En Datos del local falta {faltan.join(' y ')}. Con eso el cliente reconoce tu local y sabe cómo pagarte.
              </Txt>
              <Btn title="Completar mi local" kind="dark" onPress={() => router.push('/comercio/ajustes')} />
            </View>
          ) : null}
          <Card style={styles.gap}>
            <View>
              <Txt variant="h2">En la app ahora</Txt>
              <Txt variant="muted">Lo que tus clientes ven hoy y mañana. Toca una para cambiar la cantidad o quitarla.</Txt>
            </View>
            {enLaApp.length === 0 ? (
              <Txt variant="muted">Todavía no tienes cajas publicadas. Publica una aquí abajo y aparecerá en la app.</Txt>
            ) : (
              enLaApp.map((p) => {
                const quedan = p.cantidad - p.reservadas;
                const terminado = new Date(p.retiro_fin).getTime() < ahora;
                const estado = oculto
                  ? { texto: 'No se ve', color: colors.rojoPrecio, fondo: colors.crema }
                  : terminado
                    ? { texto: 'Retiro terminado', color: colors.marronSuave, fondo: colors.crema }
                    : quedan <= 0
                      ? { texto: 'Agotada', color: colors.marron, fondo: colors.mangoClaro }
                      : { texto: quedan === 1 ? 'Queda 1' : `Quedan ${quedan}`, color: colors.verde, fondo: colors.verdeClaro };
                return (
                  <Pressable key={p.id} onPress={() => elegirPublicacion(p)} style={styles.enAppFila}>
                    <View style={styles.flex}>
                      <Txt variant="bodyBold" numberOfLines={1}>
                        {p.nombre}
                      </Txt>
                      <Txt variant="small">
                        {p.fecha === hoy ? 'Hoy' : 'Mañana'} · {horaCaracas(p.retiro_inicio)}–{horaCaracas(p.retiro_fin)} ·{' '}
                        {p.reservadas} de {p.cantidad} reservadas
                      </Txt>
                    </View>
                    <Pill color={estado.color} background={estado.fondo}>
                      {estado.texto}
                    </Pill>
                  </Pressable>
                );
              })
            )}
          </Card>

          <View>
            <Txt variant="display">Publicar cajas de hoy</Txt>
            <Txt variant="muted">Elige una de tus cajas y ajusta cuántas tienes disponibles hoy.</Txt>
          </View>

          <Card style={styles.gap}>
            <Txt variant="h3">Tus tipos de caja</Txt>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.plantillas}>
              {(plantillas.data ?? []).map((plantilla) => {
                const activa = plantilla.id === borrador.id;
                const pubHoy = publicacionDe(plantilla.id, 'hoy');
                return (
                  <Pressable
                    key={plantilla.id}
                    onPress={() => elegir(plantilla)}
                    style={[styles.plantilla, activa && styles.plantillaActiva]}>
                    <Txt variant="h3">{plantilla.nombre}</Txt>
                    <Txt variant="small">
                      {usd(Number(plantilla.precio))} · {hora12(plantilla.inicio)}–{hora12(plantilla.fin)}
                    </Txt>
                    {pubHoy ? (
                      <Pill color={colors.verde} background={colors.verdeClaro} style={styles.pillPlantilla}>
                        En la app hoy
                      </Pill>
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
            {borrador.id === null && (plantillas.data?.length ?? 0) > 0 ? (
              <Txt variant="small" color={colors.coral}>
                Caja nueva: se guarda al publicarla.
              </Txt>
            ) : null}
            <View style={styles.acciones}>
              <Pressable onPress={() => setElegida({ ...NUEVA })} hitSlop={8}>
                <Txt variant="link">+ Crear otro tipo de caja</Txt>
              </Pressable>
              {borrador.id ? (
                <Pressable onPress={() => void onArchivar()} hitSlop={8}>
                  <Txt variant="small">Borrar esta caja</Txt>
                </Pressable>
              ) : null}
            </View>
            <View style={styles.campo}>
              <Etiqueta requerido>Nombre de la caja</Etiqueta>
              <TextInput
                value={borrador.nombre}
                onChangeText={(nombre) => cambiar({ nombre })}
                style={styles.inputLinea}
                maxLength={60}
              />
            </View>
          </Card>

          <Card style={styles.cantidadCard}>
            <View style={styles.flex}>
              <Txt variant="h3">¿Cuántas cajas tienes?</Txt>
              <Txt variant="muted">
                {yaPublicada?.reservadas ? `Ya hay ${yaPublicada.reservadas} reservadas` : 'Las que tienes disponibles hoy'}
              </Txt>
            </View>
            <Pressable
              accessibilityLabel="Menos cajas"
              style={[styles.paso, styles.pasoMenos]}
              onPress={() => cambiar({ cantidad: Math.max(minimo, borrador.cantidad - 1) })}>
              <Minus size={20} color={colors.marron} />
            </Pressable>
            <Txt variant="h1" style={styles.cantidad}>
              {borrador.cantidad}
            </Txt>
            <Pressable
              accessibilityLabel="Más cajas"
              style={[styles.paso, styles.pasoMas]}
              onPress={() => cambiar({ cantidad: Math.min(200, borrador.cantidad + 1) })}>
              <Plus size={20} color={colors.blanco} />
            </Pressable>
          </Card>

          <Card style={styles.gap}>
            <View>
              <Txt variant="h3">Precio</Txt>
              <Txt variant="muted">
                Escribe el valor en vitrina y escoge cómo quieres poner el precio: en dólares o con el % de descuento. El
                descuento mínimo es {MIN_DESCUENTO}%.
              </Txt>
            </View>
            <Segmentado
              opciones={[
                { valor: 'precio', label: 'Precio en $' },
                { valor: 'descuento', label: '% de descuento' },
              ]}
              valor={borrador.modoPrecio}
              onChange={cambiarModo}
            />
            <View style={styles.dosColumnas}>
              <View style={[styles.caja, styles.flex, vitrina <= 0 && styles.cajaError]}>
                <Etiqueta requerido>Valor en vitrina</Etiqueta>
                <View style={styles.precioRow}>
                  <Txt style={styles.precioTexto}>$</Txt>
                  <TextInput
                    value={borrador.precioVitrina}
                    onChangeText={(precioVitrina) => cambiar({ precioVitrina })}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                    placeholderTextColor={colors.marronSuave}
                    style={[styles.precioTexto, styles.flex]}
                  />
                </View>
                {vitrina > 0 ? <PrecioBs monto={vitrina} /> : null}
              </View>
              {borrador.modoPrecio === 'precio' ? (
                <View style={[styles.caja, styles.cajaRoja, styles.flex, !!errorPrecio && vitrina > 0 && styles.cajaError]}>
                  <Etiqueta requerido>Precio Salvao</Etiqueta>
                  <View style={styles.precioRow}>
                    <Txt style={[styles.precioTexto, styles.rojo]}>$</Txt>
                    <TextInput
                      value={borrador.precio}
                      onChangeText={(texto) => cambiar({ precio: texto })}
                      keyboardType="decimal-pad"
                      placeholder="0.00"
                      placeholderTextColor={colors.marronSuave}
                      style={[styles.precioTexto, styles.rojo, styles.flex]}
                    />
                  </View>
                  {precio > 0 ? <PrecioBs monto={precio} /> : null}
                </View>
              ) : (
                <View style={[styles.caja, styles.cajaRoja, styles.flex, !!errorPrecio && vitrina > 0 && styles.cajaError]}>
                  <Etiqueta requerido>Descuento</Etiqueta>
                  <View style={styles.precioRow}>
                    <TextInput
                      value={borrador.descuento}
                      onChangeText={(texto) => cambiar({ descuento: texto.replace(/[^0-9]/g, '').slice(0, 2) })}
                      keyboardType="number-pad"
                      placeholder={String(MIN_DESCUENTO)}
                      placeholderTextColor={colors.marronSuave}
                      style={[styles.precioTexto, styles.rojo, styles.flex]}
                    />
                    <Txt style={[styles.precioTexto, styles.rojo]}>%</Txt>
                  </View>
                  <Txt variant="small">Mínimo {MIN_DESCUENTO}%</Txt>
                </View>
              )}
            </View>
            {errorPrecio ? (
              <AvisoCampo>{errorPrecio}</AvisoCampo>
            ) : (
              <View style={styles.descuentoRow}>
                <View style={styles.flex}>
                  <Txt variant="muted">
                    {borrador.modoPrecio === 'descuento' ? 'Precio Salvao que verá el cliente' : 'Descuento que verá el cliente'}
                  </Txt>
                  {borrador.modoPrecio === 'descuento' ? (
                    <View style={styles.precioCalculado}>
                      <Txt style={[styles.precioTexto, styles.rojo]}>{usd(precio)}</Txt>
                      <PrecioBs monto={precio} />
                    </View>
                  ) : null}
                </View>
                <Pill background={colors.mango}>-{descuento}%</Pill>
              </View>
            )}
          </Card>

          <Card style={styles.gap}>
            <View>
              <Txt variant="h3">Horario de retiro de esta caja</Txt>
              <Txt variant="muted">Queda guardado en esta caja. Cada tipo de caja puede tener el suyo.</Txt>
            </View>
            <Segmentado
              opciones={[
                { valor: 'hoy', label: 'Hoy' },
                { valor: 'manana', label: 'Mañana' },
              ]}
              valor={borrador.dia}
              onChange={(dia) => cambiar({ dia, cantidad: publicacionDe(borrador.id, dia)?.cantidad ?? borrador.cantidad })}
            />
            <View style={styles.dosColumnas}>
              <View style={[styles.caja, styles.flex]}>
                <Etiqueta requerido>Desde</Etiqueta>
                <TextInput
                  value={borrador.inicio}
                  onChangeText={(inicio) => cambiar({ inicio })}
                  style={styles.horaTexto}
                  maxLength={8}
                  placeholder="6:00 PM"
                />
              </View>
              <View style={[styles.caja, styles.flex]}>
                <Etiqueta requerido>Hasta</Etiqueta>
                <TextInput
                  value={borrador.fin}
                  onChangeText={(fin) => cambiar({ fin })}
                  style={styles.horaTexto}
                  maxLength={8}
                />
              </View>
            </View>
          </Card>

          <Card style={styles.gap}>
            <View>
              <Txt variant="h3">
                Describe tu caja<Txt variant="h3" color={colors.rojoPrecio}>{' *'}</Txt>
              </Txt>
              <Txt variant="muted">Qué tipo de productos pueden venir; no tiene que ser exacto. El cliente la verá tal cual.</Txt>
            </View>
            <TextInput
              value={borrador.descripcion}
              onChangeText={(descripcion) => cambiar({ descripcion })}
              multiline
              maxLength={200}
              placeholder="Ej. Panes, cachitos o algún dulce de nuestra vitrina."
              placeholderTextColor={colors.marronSuave}
              style={styles.descripcion}
            />
            {borrador.descripcion.trim().length < MIN_DESCRIPCION ? (
              <AvisoCampo>
                {borrador.descripcion.trim()
                  ? `Escribe un poco más: mínimo ${MIN_DESCRIPCION} letras.`
                  : 'La descripción es obligatoria para publicar.'}
              </AvisoCampo>
            ) : null}
            <Txt variant="small" style={styles.derecha}>
              {borrador.descripcion.length} / 200
            </Txt>
          </Card>

          <View style={styles.resumen}>
            <Txt variant="h3">Si vendes las {borrador.cantidad}</Txt>
            <View style={styles.resumenRow}>
              <Txt>
                Ventas ({borrador.cantidad} × {usd(precio)})
              </Txt>
              <View style={styles.derechaCol}>
                <Txt variant="bodyBold">{usd(ventasTotal)}</Txt>
                <PrecioBs monto={ventasTotal} />
              </View>
            </View>
            <View style={styles.resumenRow}>
              <Txt>Comisión Salvao {Math.round(COMISION * 100)}%</Txt>
              <View style={styles.derechaCol}>
                <Txt>−{usd(comision)}</Txt>
                <PrecioBs monto={comision} />
              </View>
            </View>
            <View style={[styles.resumenRow, styles.resumenTotal]}>
              <Txt variant="h3">Te queda</Txt>
              <View style={styles.derechaCol}>
                <Txt variant="h2" color={colors.verde} style={styles.negro}>
                  {usd(ventasTotal - comision)}
                </Txt>
                <PrecioBs monto={ventasTotal - comision} />
              </View>
            </View>
            <Txt variant="small" color={colors.marron}>
              El cliente te paga directo. La comisión va en tu próximo estado de cuenta.
              {tasa ? ` Bolívares a la ${textoTasa(tasa).charAt(0).toLowerCase()}${textoTasa(tasa).slice(1)}.` : ''}
            </Txt>
          </View>

          <Txt variant="small">
            Los campos con <Txt variant="small" color={colors.rojoPrecio}>*</Txt> son obligatorios.
          </Txt>
          {yaPublicada?.reservadas ? (
            <Txt variant="small">
              Como ya hay reservas, el precio y el horario de hoy no cambian para esas personas.
            </Txt>
          ) : null}
          <Btn
            title={
              ocupado
                ? 'Publicando…'
                : yaPublicada
                  ? `Actualizar a ${borrador.cantidad} ${borrador.cantidad === 1 ? 'caja' : 'cajas'}`
                  : `Publicar ${borrador.cantidad} ${borrador.cantidad === 1 ? 'caja' : 'cajas'}`
            }
            disabled={ocupado || !!errorPrecio}
            onPress={() => void onPublicar()}
          />
          {yaPublicada ? (
            <Btn title="Quitar de la app" kind="outline" disabled={cancelar.isPending} onPress={() => void onCancelar()} />
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  pillPlantilla: { marginTop: 6 },
  derechaCol: { alignItems: 'flex-end' },
  enAppFila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.borde,
  },
  flex: { flex: 1 },
  content: { paddingBottom: 24 },
  hero: {
    backgroundColor: colors.marron,
    paddingHorizontal: screenPadding,
    paddingBottom: 22,
  },
  heroInterno: { gap: 18 },
  puntoRojo: { backgroundColor: colors.coral },
  acciones: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  alerta: { gap: 8, padding: 16, borderRadius: radius.card, backgroundColor: colors.rosa },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logo: {
    width: 48,
    height: 48,
    borderRadius: 13,
    backgroundColor: colors.mango,
    alignItems: 'center',
    justifyContent: 'center',
  },
  abierto: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  punto: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.verdeOk },
  cuenta: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, padding: 14, borderRadius: radius.card },
  statOscura: { backgroundColor: 'rgba(255,255,255,0.12)' },
  statMango: { backgroundColor: colors.mango },
  statValor: { fontFamily: fonts.black, fontSize: 24, lineHeight: 30, color: colors.marron },
  body: { paddingHorizontal: screenPadding, paddingTop: 22, gap: 14 },
  gap: { gap: 12 },
  plantillas: { gap: 10 },
  plantilla: {
    minWidth: 150,
    padding: 12,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
  },
  plantillaActiva: { borderWidth: 2, borderColor: colors.coral, backgroundColor: colors.rosa },
  campo: { gap: 2 },
  inputLinea: {
    fontFamily: fonts.bodyBold,
    fontSize: 15,
    color: colors.marron,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.borde,
  },
  cantidadCard: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  paso: { width: 46, height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  pasoMenos: { backgroundColor: colors.arena },
  pasoMas: { backgroundColor: colors.coral },
  cantidad: { minWidth: 34, textAlign: 'center', fontFamily: fonts.black },
  dosColumnas: { flexDirection: 'row', gap: 10 },
  caja: {
    padding: 12,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.crema,
  },
  cajaRoja: { borderWidth: 2, borderColor: colors.coral, backgroundColor: colors.blanco },
  cajaError: { borderWidth: 2, borderColor: colors.rojoPrecio, backgroundColor: colors.rosa },
  precioCalculado: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 2 },
  precioRow: { flexDirection: 'row', alignItems: 'center' },
  precioTexto: { fontFamily: fonts.bold, fontSize: 22, color: colors.marron, padding: 0 },
  rojo: { color: colors.rojoPrecio },
  descuentoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  horaTexto: { fontFamily: fonts.bold, fontSize: 20, color: colors.marron, padding: 0, marginTop: 2 },
  descripcion: {
    minHeight: 96,
    padding: 14,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.borde,
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 21,
    color: colors.marron,
    textAlignVertical: 'top',
  },
  derecha: { textAlign: 'right' },
  resumen: {
    gap: 8,
    padding: 16,
    borderRadius: radius.card,
    backgroundColor: '#FFF1D6',
    borderWidth: 1,
    borderColor: colors.mangoClaro,
  },
  resumenRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  resumenTotal: { borderTopWidth: 1, borderTopColor: colors.mangoClaro, paddingTop: 8 },
  negro: { fontFamily: fonts.black },
});
