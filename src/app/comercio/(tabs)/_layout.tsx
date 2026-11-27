import { Tabs } from 'expo-router/js-tabs';

import { ComercioTabBar } from '@/components/comercio-tab-bar';
import { colors } from '@/theme';

export default function ComercioTabsLayout() {
  return (
    <Tabs
      backBehavior="history"
      tabBar={() => <ComercioTabBar />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.crema } }}>
      <Tabs.Screen name="publicar" />
      <Tabs.Screen name="ordenes" />
      <Tabs.Screen name="ventas" />
      <Tabs.Screen name="resenas" />
    </Tabs>
  );
}
