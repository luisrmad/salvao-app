import { Tabs } from 'expo-router/js-tabs';

import { ComercioTabBar, useEsEscritorio } from '@/components/comercio-tab-bar';
import { colors } from '@/theme';

export default function ComercioTabsLayout() {
  const escritorio = useEsEscritorio();
  return (
    <Tabs
      backBehavior="history"
      // En computadora el menú está a la izquierda (ver comercio/_layout).
      tabBar={() => (escritorio ? null : <ComercioTabBar />)}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.crema } }}>
      <Tabs.Screen name="ordenes" />
      <Tabs.Screen name="publicar" />
      <Tabs.Screen name="ventas" />
      <Tabs.Screen name="resenas" />
    </Tabs>
  );
}
