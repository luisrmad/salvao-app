import { Platform, useWindowDimensions, View } from 'react-native';

import { Header } from '@/components/header';
import { Legal } from '@/components/legal';
import { colors } from '@/theme';

// C29 · Términos y privacidad (solo lectura). En la web ancha se lee como una página, centrada.
export default function PantallaLegal() {
  const { width } = useWindowDimensions();
  const ancho = Platform.OS === 'web' && width >= 600;
  return (
    <View style={{ flex: 1, backgroundColor: colors.crema }}>
      <View style={ancho ? { flex: 1, width: '100%', maxWidth: 760, alignSelf: 'center', paddingTop: 24 } : { flex: 1 }}>
        <Header titulo="Términos y privacidad" />
        <Legal />
      </View>
    </View>
  );
}
