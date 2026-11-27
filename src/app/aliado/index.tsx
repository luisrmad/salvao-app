import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ChevronLeft, Clock, DollarSign, LucideIcon, Users } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COMISION, MENSUALIDAD } from '@/comercio-data';
import { MarcaComercios } from '@/components/comercio-ui';
import { Btn, scrollDefaults, Txt } from '@/components/ui';
import { colors, fonts, radius, screenPadding } from '@/theme';

const beneficios: { titulo: string; texto: string; icon: LucideIcon }[] = [
  {
    titulo: 'Recuperas parte del costo',
    texto: 'El cliente te paga directo a ti por Pago Móvil, Zelle o Zinli.',
    icon: DollarSign,
  },
  {
    titulo: 'Gente nueva en tu local',
    texto: 'Quien viene por su caja conoce tu vitrina y tus precios normales.',
    icon: Users,
  },
  {
    titulo: 'Publicas en un minuto',
    texto: 'Eliges cuántas cajas tienes y a qué hora se retiran. Tú controlas cuánto publicas.',
    icon: Clock,
  },
];

const tipos = ['Panadería', 'Pastelería', 'Café', 'Restaurante', 'Supermercado', 'Otro'];

function Campo({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
}: {
  label: string;
  value: string;
  onChangeText: (texto: string) => void;
  placeholder: string;
  keyboardType?: 'phone-pad' | 'default';
}) {
  return (
    <View style={styles.campo}>
      <Txt variant="h3">{label}</Txt>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.marronSuave}
        keyboardType={keyboardType}
        style={styles.input}
      />
    </View>
  );
}

export default function UneteComoAliado() {
  const insets = useSafeAreaInsets();
  const [nombre, setNombre] = useState('');
  const [tipo, setTipo] = useState(tipos[0]);
  const [zona, setZona] = useState('');
  const [whatsapp, setWhatsapp] = useState('');

  const enviar = () => {
    const digitos = whatsapp.replace(/\D/g, '');
    if (nombre.trim().length < 2 || zona.trim().length < 2) {
      Alert.alert('Faltan datos', 'Escribe el nombre del local y la zona donde está.');
      return;
    }
    if (digitos.length < 10) {
      Alert.alert('Revisa el WhatsApp', 'Escribe el número completo, por ejemplo 0414 000 0000.');
      return;
    }
    router.push({ pathname: '/aliado/enviada', params: { nombre: nombre.trim() } });
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior="padding">
      <StatusBar style="light" />
      <ScrollView {...scrollDefaults} contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        <View style={[styles.hero, { paddingTop: insets.top + 8 }]}>
          <View style={styles.heroTop}>
            <Pressable accessibilityLabel="Volver" style={styles.back} onPress={() => router.back()}>
              <ChevronLeft size={22} color={colors.blanco} />
            </Pressable>
            <MarcaComercios />
          </View>
          <Txt style={styles.titulo}>Lo que no vendiste hoy, véndelo en Salvao</Txt>
          <Txt color={colors.cremaOscura} style={styles.lead}>
            Para panaderías, cafés y restaurantes de Caracas que quieren recuperar dinero en vez de botar comida buena.
          </Txt>
        </View>

        <View style={styles.body}>
          {beneficios.map(({ titulo, texto, icon: Icon }) => (
            <View key={titulo} style={styles.beneficio}>
              <View style={styles.beneficioIcono}>
                <Icon size={22} color={colors.marron} />
              </View>
              <View style={styles.flex}>
                <Txt variant="h3">{titulo}</Txt>
                <Txt variant="muted">{texto}</Txt>
              </View>
            </View>
          ))}

          <View style={styles.plan}>
            <Txt variant="h3">Plan aliado</Txt>
            <View style={styles.planRow}>
              <View style={[styles.planCaja, { backgroundColor: '#FFF1D6' }]}>
                <Txt style={styles.planCifra}>{Math.round(COMISION * 100)}%</Txt>
                <Txt variant="muted">de comisión por cada caja vendida</Txt>
              </View>
              <View style={[styles.planCaja, { backgroundColor: colors.arena }]}>
                <Txt style={styles.planCifra}>${MENSUALIDAD}</Txt>
                <Txt variant="muted">de mensualidad fija</Txt>
              </View>
            </View>
            <Txt variant="small">
              Tus clientes te pagan directo a ti. Cada quincena te enviamos tu estado de cuenta con lo que le debes a
              Salvao.
            </Txt>
          </View>

          <View style={styles.form}>
            <View>
              <Txt variant="h2">Registra tu local</Txt>
              <Txt variant="muted">Te escribimos por WhatsApp para activar tu cuenta</Txt>
            </View>
            <Campo label="Nombre del local" value={nombre} onChangeText={setNombre} placeholder="Ej. Panadería Ejemplo" />
            <View style={styles.campo}>
              <Txt variant="h3">Tipo de local</Txt>
              <View style={styles.tipos}>
                {tipos.map((item) => (
                  <Pressable
                    key={item}
                    onPress={() => setTipo(item)}
                    style={[styles.tipo, tipo === item && styles.tipoActivo]}>
                    <Txt variant="h3" color={tipo === item ? colors.blanco : colors.marron} style={styles.tipoTexto}>
                      {item}
                    </Txt>
                  </Pressable>
                ))}
              </View>
            </View>
            <Campo label="Zona" value={zona} onChangeText={setZona} placeholder="Ej. Chacao, Altamira, Las Mercedes" />
            <Campo
              label="WhatsApp de contacto"
              value={whatsapp}
              onChangeText={setWhatsapp}
              placeholder="0414 000 0000"
              keyboardType="phone-pad"
            />
            <Btn title="Enviar solicitud" onPress={enviar} />
          </View>

          <Txt style={styles.centro}>
            ¿Ya eres aliado?{' '}
            <Txt variant="link" onPress={() => router.push('/aliado/acceso')}>
              Entra a tu panel
            </Txt>
          </Txt>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.crema },
  hero: { backgroundColor: colors.marron, paddingHorizontal: screenPadding, paddingBottom: 26, gap: 14 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  back: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titulo: { fontFamily: fonts.black, fontSize: 30, lineHeight: 36, color: colors.blanco },
  lead: { fontSize: 16, lineHeight: 23 },
  body: { paddingHorizontal: screenPadding, paddingTop: 22, gap: 18 },
  beneficio: { flexDirection: 'row', gap: 14 },
  beneficioIcono: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: colors.mango,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plan: {
    gap: 12,
    padding: 16,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.mango,
    backgroundColor: colors.blanco,
  },
  planRow: { flexDirection: 'row', gap: 10 },
  planCaja: { flex: 1, padding: 14, borderRadius: 14 },
  planCifra: { fontFamily: fonts.black, fontSize: 28, lineHeight: 34, color: colors.marron },
  form: {
    gap: 14,
    padding: 18,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
  },
  campo: { gap: 6 },
  input: {
    minHeight: 52,
    paddingHorizontal: 14,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.borde,
    fontFamily: fonts.body,
    fontSize: 16,
    color: colors.marron,
  },
  tipos: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tipo: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borde,
  },
  tipoActivo: { backgroundColor: colors.marron, borderColor: colors.marron },
  tipoTexto: { fontSize: 13, lineHeight: 17 },
  centro: { textAlign: 'center' },
});
