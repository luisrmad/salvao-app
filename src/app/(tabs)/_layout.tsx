import { Tabs } from 'expo-router/js-tabs';

import { TabBar } from '@/components/tab-bar';
import { colors } from '@/theme';

export default function TabsLayout() {
  return (
    <Tabs
      backBehavior="history"
      tabBar={() => <TabBar />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.crema } }}>
      <Tabs.Screen name="explorar" />
      <Tabs.Screen name="favoritos" />
      <Tabs.Screen name="mis-cajas" />
      <Tabs.Screen name="perfil" />
      <Tabs.Screen name="mapa" />
      <Tabs.Screen name="local/[id]" />
      <Tabs.Screen name="ticket" />
    </Tabs>
  );
}
