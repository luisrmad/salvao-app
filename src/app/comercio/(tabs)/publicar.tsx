import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Minus, Plus, User } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COMISION, miLocal, parsePrecio, Plantilla } from '@/comercio-data';
import { useComercio } from '@/comercio-state';
import { Segmentado } from '@/components/comercio-ui';
import { Btn, Card, Pill, scrollDefaults, Txt } from '@/components/ui';
import { usd } from '@/data';
import { colors, fonts, radius, screenPadding } from '@/theme';

type Borrador = Omit<Plantilla, 'precio' | 'precioVitrina'> & { precio: string; precioVitrina: string };

function aBorrador(plantilla: Plantilla): Borrador {
  return { ...plantilla, precio: plantilla.precio.toFixed(2), precioVitrina: plantilla.precioVitrina.toFixed(2) };
}

function menuDeCuenta() {
  Alert.alert(miLocal.nombre, 'Panel de aliado', [
    { text: 'Estado de cuenta', onPress: () => router.push('/comercio/estado-cuenta') },
    { text: 'Salir del panel', style: 'destructive', onPress: () => router.replace('/') },
    { text: 'Cancelar', style: 'cancel' },
  ]);
}

export default function Publicar() {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { plantillas, publicadas, publicar, crearPlantilla, ordenes } = useComercio();
  const [borrador, setBorrador] = useState<Borrador>(() => aBorrador(plantillas[0]));

  const cambiar = (cambios: Partial<Borrador>) => setBorrador((actual) => ({ ...actual, ...cambios }));
  const elegir = (plantilla: Plantilla) => setBorrador(aBorrador(plantilla));

  const precio = parsePrecio(borrador.precio);
  const vitrina = parsePrecio(borrador.precioVitrina);
  const descuento = vitrina > 0 ? Math.round((1 - precio / vitrina) * 100) : 0;
  const ventasTotal = borrador.cantidad * precio;
  const comision = ventasTotal * COMISION;
  const preciosValidos = precio > 0 && vitrina > precio;

  const totalPublicadas = Object.values(publicadas).reduce((suma, n) => suma + n, 0);
  const vendidasHoy = ordenes.filter((orden) => orden.estado !== 'rechazada').length;
  const porEntregar = ordenes.filter((orden) => orden.estado === 'pagada').length;
  const yaPublicada = publicadas[borrador.id];

  const onPublicar = () => {
    if (!preciosValidos) {
      Alert.alert('Revisa los precios', 'El precio Salvao tiene que ser mayor que cero y menor que el valor en vitrina.');
      return;
    }
    if (borrador.nombre.trim().length === 0) {
      Alert.alert('Ponle nombre a la caja', 'Así la verán los clientes en la app.');
      return;
    }
    publicar({ ...borrador, nombre: borrador.nombre.trim(), precio, precioVitrina: vitrina });
    Alert.alert(
      '¡Listo!',
      `${borrador.cantidad} ${borrador.cantidad === 1 ? 'caja publicada' : 'cajas publicadas'} para retirar ${
        borrador.dia === 'hoy' ? 'hoy' : 'mañana'
      } de ${borrador.inicio} a ${borrador.fin}.`
    );
  };

  const onNueva = () => {
    const id = crearPlantilla();
    setBorrador({
      id,
      nombre: 'Caja nueva',
      precio: '3.00',
      precioVitrina: '9.00',
      dia: 'hoy',
      inicio: '6:00 PM',
      fin: '7:30 PM',
      descripcion: '',
      cantidad: 3,
    });
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior="padding">
      {focused ? <StatusBar style="light" /> : null}
      <ScrollView {...scrollDefaults} contentContainerStyle={styles.content}>
        <View style={[styles.hero, { paddingTop: insets.top + 12 }]}>
          <View style={styles.heroRow}>
            <View style={styles.logo}>
              <Txt variant="h2">{miLocal.inicial}</Txt>
            </View>
            <View style={styles.flex}>
              <Txt variant="h2" color={colors.blanco} numberOfLines={1}>
                {miLocal.nombre}
              </Txt>
              <View style={styles.abierto}>
                <View style={styles.punto} />
                <Txt color={colors.cremaOscura}>Abierto en Salvao</Txt>
              </View>
            </View>
            <Pressable accessibilityLabel="Cuenta del local" style={styles.cuenta} onPress={menuDeCuenta}>
              <User size={20} color={colors.blanco} />
            </Pressable>
          </View>
          <View style={styles.stats}>
            <View style={[styles.stat, styles.statOscura]}>
              <Txt color={colors.cremaOscura}>Vendidas hoy</Txt>
              <Txt style={[styles.statValor, { color: colors.blanco }]}>
                {vendidasHoy} de {totalPublicadas}
              </Txt>
            </View>
            <Pressable style={[styles.stat, styles.statMango]} onPress={() => router.navigate('/comercio/ordenes')}>
              <Txt>Por entregar</Txt>
              <Txt style={styles.statValor}>
                {porEntregar} {porEntregar === 1 ? 'caja' : 'cajas'}
              </Txt>
            </Pressable>
          </View>
        </View>

        <View style={styles.body}>
          <View>
            <Txt variant="display">Publicar cajas de hoy</Txt>
            <Txt variant="muted">Usa una plantilla y ajusta lo que sobró.</Txt>
          </View>

          <Card style={styles.gap}>
            <Txt variant="h3">Plantilla</Txt>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.plantillas}>
              {plantillas.map((plantilla) => {
                const activa = plantilla.id === borrador.id;
                return (
                  <Pressable
                    key={plantilla.id}
                    onPress={() => elegir(plantilla)}
                    style={[styles.plantilla, activa && styles.plantillaActiva]}>
                    <Txt variant="h3">{plantilla.nombre}</Txt>
                    <Txt variant="small">
                      {usd(plantilla.precio)} · {plantilla.inicio.replace(' PM', '')}–{plantilla.fin}
                    </Txt>
                    {publicadas[plantilla.id] ? (
                      <Txt variant="small" color={colors.verde}>
                        Publicada hoy: {publicadas[plantilla.id]}
                      </Txt>
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
            <Pressable onPress={onNueva} hitSlop={8}>
              <Txt variant="link">+ Crear plantilla nueva</Txt>
            </Pressable>
            <View style={styles.campo}>
              <Txt variant="small">Nombre de la caja</Txt>
              <TextInput
                value={borrador.nombre}
                onChangeText={(nombre) => cambiar({ nombre })}
                style={styles.inputLinea}
                maxLength={40}
              />
            </View>
          </Card>

          <Card style={styles.cantidadCard}>
            <View style={styles.flex}>
              <Txt variant="h3">¿Cuántas cajas tienes?</Txt>
              <Txt variant="muted">Las que te sobraron hoy</Txt>
            </View>
            <Pressable
              accessibilityLabel="Menos cajas"
              style={[styles.paso, styles.pasoMenos]}
              onPress={() => cambiar({ cantidad: Math.max(1, borrador.cantidad - 1) })}>
              <Minus size={20} color={colors.marron} />
            </Pressable>
            <Txt variant="h1" style={styles.cantidad}>
              {borrador.cantidad}
            </Txt>
            <Pressable
              accessibilityLabel="Más cajas"
              style={[styles.paso, styles.pasoMas]}
              onPress={() => cambiar({ cantidad: Math.min(50, borrador.cantidad + 1) })}>
              <Plus size={20} color={colors.blanco} />
            </Pressable>
          </Card>

          <Card style={styles.gap}>
            <View>
              <Txt variant="h3">Precio</Txt>
              <Txt variant="muted">Tú pones los dos precios. El descuento lo calcula la app.</Txt>
            </View>
            <View style={styles.dosColumnas}>
              <View style={[styles.caja, styles.flex]}>
                <Txt variant="small">Valor en vitrina</Txt>
                <View style={styles.precioRow}>
                  <Txt style={styles.precioTexto}>$</Txt>
                  <TextInput
                    value={borrador.precioVitrina}
                    onChangeText={(precioVitrina) => cambiar({ precioVitrina })}
                    keyboardType="decimal-pad"
                    style={[styles.precioTexto, styles.flex]}
                  />
                </View>
              </View>
              <View style={[styles.caja, styles.cajaRoja, styles.flex]}>
                <Txt variant="small">Precio Salvao</Txt>
                <View style={styles.precioRow}>
                  <Txt style={[styles.precioTexto, styles.rojo]}>$</Txt>
                  <TextInput
                    value={borrador.precio}
                    onChangeText={(texto) => cambiar({ precio: texto })}
                    keyboardType="decimal-pad"
                    style={[styles.precioTexto, styles.rojo, styles.flex]}
                  />
                </View>
              </View>
            </View>
            <View style={styles.descuentoRow}>
              <Txt variant="muted" style={styles.flex}>
                {preciosValidos ? 'Descuento que verá el cliente' : 'El precio Salvao debe ser menor al de vitrina'}
              </Txt>
              {preciosValidos ? <Pill background={colors.mango}>-{descuento}%</Pill> : null}
            </View>
          </Card>

          <Card style={styles.gap}>
            <View>
              <Txt variant="h3">Horario de retiro de esta caja</Txt>
              <Txt variant="muted">Queda guardado en la plantilla. Cada tipo de caja puede tener el suyo.</Txt>
            </View>
            <Segmentado
              opciones={[
                { valor: 'hoy', label: 'Hoy' },
                { valor: 'manana', label: 'Mañana' },
              ]}
              valor={borrador.dia}
              onChange={(dia) => cambiar({ dia })}
            />
            <View style={styles.dosColumnas}>
              <View style={[styles.caja, styles.flex]}>
                <Txt variant="small">Desde</Txt>
                <TextInput
                  value={borrador.inicio}
                  onChangeText={(inicio) => cambiar({ inicio })}
                  style={styles.horaTexto}
                  maxLength={8}
                />
              </View>
              <View style={[styles.caja, styles.flex]}>
                <Txt variant="small">Hasta</Txt>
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
              <Txt variant="h3">Describe tu caja</Txt>
              <Txt variant="muted">Lo verá el cliente tal cual lo escribas.</Txt>
            </View>
            <TextInput
              value={borrador.descripcion}
              onChangeText={(descripcion) => cambiar({ descripcion })}
              multiline
              maxLength={200}
              placeholder="Ej. Casi siempre cachitos, pan campesino y algo dulce."
              placeholderTextColor={colors.marronSuave}
              style={styles.descripcion}
            />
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
              <Txt variant="bodyBold">{usd(ventasTotal)}</Txt>
            </View>
            <View style={styles.resumenRow}>
              <Txt>Comisión Salvao {Math.round(COMISION * 100)}%</Txt>
              <Txt>−{usd(comision)}</Txt>
            </View>
            <View style={[styles.resumenRow, styles.resumenTotal]}>
              <Txt variant="h3">Te queda</Txt>
              <Txt variant="h2" color={colors.verde} style={styles.negro}>
                {usd(ventasTotal - comision)}
              </Txt>
            </View>
            <Txt variant="small" color={colors.marron}>
              El cliente te paga directo. La comisión va en tu estado de cuenta de la quincena.
            </Txt>
          </View>

          <Btn
            title={
              yaPublicada
                ? `Actualizar a ${borrador.cantidad} ${borrador.cantidad === 1 ? 'caja' : 'cajas'}`
                : `Publicar ${borrador.cantidad} ${borrador.cantidad === 1 ? 'caja' : 'cajas'}`
            }
            onPress={onPublicar}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingBottom: 24 },
  hero: {
    backgroundColor: colors.marron,
    paddingHorizontal: screenPadding,
    paddingBottom: 22,
    gap: 18,
  },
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
  precioRow: { flexDirection: 'row', alignItems: 'center' },
  precioTexto: { fontFamily: fonts.black, fontSize: 22, color: colors.marron, padding: 0 },
  rojo: { color: colors.rojoPrecio },
  descuentoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  horaTexto: { fontFamily: fonts.black, fontSize: 20, color: colors.marron, padding: 0, marginTop: 2 },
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
