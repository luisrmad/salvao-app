import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ChevronLeft, Clock, DollarSign, LucideIcon, Users } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CicloCobro, COMISION, DIA_DE_PAGO, Membresia, MEMBRESIA, precioMembresia } from '@/plan';
import { PantallaDividida, useEscritorio } from '@/components/aliado-web';
import { MarcaComercios } from '@/components/comercio-ui';
import { Btn, scrollDefaults, Txt } from '@/components/ui';
import { telefonoE164 } from '@/data';
import { useAuth } from '@/lib/auth';
import { avisar } from '@/lib/dialogo';
import { mensajeDeError, supabase } from '@/lib/supabase';
import { colors, fonts, radius, screenPadding } from '@/theme';

const beneficios: { titulo: string; texto: string; icon: LucideIcon }[] = [
  {
    titulo: 'Recuperas parte del costo',
    texto: 'El cliente te paga directo a ti por Pago Móvil o Zelle.',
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
      <Txt variant="h3">
        {label}
        <Txt variant="h3" color={colors.rojoPrecio}>{' *'}</Txt>
      </Txt>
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

function Opciones<T extends string>({
  label,
  opciones,
  valor,
  onChange,
}: {
  label: string;
  opciones: { id: T; texto: string }[];
  valor: T;
  onChange: (valor: T) => void;
}) {
  return (
    <View style={styles.campo}>
      <Txt variant="h3">{label}</Txt>
      <View style={styles.tipos}>
        {opciones.map((opcion) => (
          <Pressable
            key={opcion.id}
            accessibilityRole="radio"
            accessibilityState={{ selected: valor === opcion.id }}
            onPress={() => onChange(opcion.id)}
            style={[styles.tipo, valor === opcion.id && styles.tipoActivo]}>
            <Txt variant="h3" color={valor === opcion.id ? colors.blanco : colors.marron} style={styles.tipoTexto}>
              {opcion.texto}
            </Txt>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export default function UneteComoAliado() {
  const insets = useSafeAreaInsets();
  const [nombre, setNombre] = useState('');
  const [tipo, setTipo] = useState(tipos[0]);
  const [zona, setZona] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [membresia, setMembresia] = useState<Membresia>('mensual');
  // Decisión de Andrea (12 dic 2026): el estado de cuenta es siempre mensual.
  const ciclo: CicloCobro = 'mensual';

  const { session } = useAuth();
  const [enviando, setEnviando] = useState(false);
  const escritorio = useEscritorio();

  const enviar = async () => {
    const numero = telefonoE164(whatsapp);
    if (nombre.trim().length < 2 || zona.trim().length < 2) {
      avisar('Faltan datos', 'Escribe el nombre del local y la zona donde está.');
      return;
    }
    if (!numero) {
      avisar('Revisa el WhatsApp', 'Escribe el número completo, por ejemplo 0414 000 0000.');
      return;
    }
    if (!session) {
      // La solicitud queda a nombre de una cuenta: primero se entra con el correo del local.
      router.push({ pathname: '/aliado/acceso', params: { volver: '/aliado' } });
      return;
    }
    setEnviando(true);
    const { error } = await supabase.rpc('enviar_solicitud', {
      p_nombre: nombre.trim(),
      p_tipo: tipo,
      p_zona: zona.trim(),
      p_whatsapp: numero,
      p_membresia: membresia,
      p_ciclo: ciclo,
    });
    setEnviando(false);
    if (error) {
      avisar('No pudimos enviar la solicitud', mensajeDeError(error));
      return;
    }
    router.push({ pathname: '/aliado/enviada', params: { nombre: nombre.trim(), membresia, ciclo } });
  };

  const titulo = 'Lo que no vendiste hoy, véndelo en Salvao';
  const lead =
    'Para panaderías, cafés y restaurantes de Caracas que quieren aprovechar todo lo que preparan y que nada se desperdicie.';
  const listaBeneficios = (claro = false) =>
    beneficios.map(({ titulo: t, texto, icon: Icon }) => (
      <View key={t} style={styles.beneficio}>
        <View style={styles.beneficioIcono}>
          <Icon size={22} color={colors.marron} />
        </View>
        <View style={styles.flex}>
          <Txt variant="h3" color={claro ? colors.blanco : undefined}>
            {t}
          </Txt>
          <Txt variant="muted" color={claro ? colors.cremaOscura : undefined}>
            {texto}
          </Txt>
        </View>
      </View>
    ));
  const contenido = (
    <>
      <View style={styles.plan}>
        <Txt variant="h3">Plan aliado</Txt>
        <View style={styles.planRow}>
          <View style={[styles.planCaja, { backgroundColor: '#FFF1D6' }]}>
            <Txt style={styles.planCifra}>{Math.round(COMISION * 100)}%</Txt>
            <Txt variant="muted">de comisión por cada caja vendida</Txt>
          </View>
          <View style={[styles.planCaja, { backgroundColor: colors.arena }]}>
            <Txt style={styles.planCifra}>{precioMembresia('mensual')}</Txt>
            <Txt variant="muted">al mes, o {precioMembresia('anual')} al año</Txt>
          </View>
        </View>
        <Txt variant="small">
          Tus clientes te pagan directo a ti. Te enviamos el estado de cuenta cada mes y lo pagas hasta
          el día {DIA_DE_PAGO}. Si no pagas, tu local deja de aparecer en la app hasta que te pongas al día.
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
        <Opciones
          label="Membresía"
          opciones={(Object.keys(MEMBRESIA) as Membresia[]).map((id) => ({
            id,
            texto: `${precioMembresia(id)} ${MEMBRESIA[id].etiqueta}`,
          }))}
          valor={membresia}
          onChange={setMembresia}
        />
        <Txt variant="small">
          Los campos con <Txt variant="small" color={colors.rojoPrecio}>*</Txt> son obligatorios.
        </Txt>
        <Btn
          title={enviando ? 'Enviando…' : session ? 'Enviar solicitud' : 'Continuar con el correo del local'}
          disabled={enviando}
          onPress={() => void enviar()}
        />
        {!session ? (
          <Txt variant="small" style={styles.centroTexto}>
            Te enviamos un código al correo para crear la cuenta del local. Tus datos se mantienen al volver.
          </Txt>
        ) : null}
      </View>

      {/* El panel del local es solo web; en la app no tiene sentido ofrecer entrar. */}
      {Platform.OS === 'web' ? (
        <Txt style={styles.centro}>
          ¿Ya eres aliado?{' '}
          <Txt variant="link" onPress={() => router.push('/aliado/acceso')}>
            Entra a tu panel
          </Txt>
        </Txt>
      ) : null}
    </>
  );

  if (escritorio) {
    return (
      <PantallaDividida
        titulo="Lo que no vendiste hoy,"
        acento="véndelo en Salvao"
        lead={lead}
        lateral={<View style={styles.lateral}>{listaBeneficios(true)}</View>}>
        {contenido}
      </PantallaDividida>
    );
  }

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
          <Txt style={styles.titulo}>{titulo}</Txt>
          <Txt color={colors.cremaOscura} style={styles.lead}>
            {lead}
          </Txt>
        </View>

        <View style={styles.body}>
          {listaBeneficios()}
          {contenido}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  centroTexto: { textAlign: 'center' },
  lateral: { gap: 18, marginTop: 16 },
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
