import { View } from 'react-native';

import { Header } from '@/components/header';
import { Legal } from '@/components/legal';
import { colors } from '@/theme';

// C29 · Términos y privacidad (solo lectura).
export default function PantallaLegal() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.crema }}>
      <Header titulo="Términos y privacidad" />
      <Legal />
    </View>
  );
}
