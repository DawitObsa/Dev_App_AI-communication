import { Tabs } from "expo-router";
import { Text } from "react-native";
import { DESIGN_TOKENS } from "@uac/design-tokens";

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: DESIGN_TOKENS.colors.greenDeep,
      tabBarInactiveTintColor: DESIGN_TOKENS.colors.softMuted,
      tabBarLabelStyle: { fontSize: 10, fontWeight: "600" },
      tabBarStyle: { height: 78, paddingTop: 8, paddingBottom: 12, backgroundColor: DESIGN_TOKENS.colors.surface, borderTopColor: DESIGN_TOKENS.colors.line },
    }}>
      <Tabs.Screen name="index" options={{ title: "Home", tabBarIcon: () => <Text>⌂</Text> }} />
      <Tabs.Screen name="conversation" options={{ title: "Talk", tabBarIcon: () => <Text>◉</Text> }} />
      <Tabs.Screen name="history" options={{ title: "History", tabBarIcon: () => <Text>↺</Text> }} />
      <Tabs.Screen name="offline" options={{ title: "Offline", tabBarIcon: () => <Text>◌</Text> }} />
      <Tabs.Screen name="settings" options={{ title: "Settings", tabBarIcon: () => <Text>⚙</Text> }} />
    </Tabs>
  );
}
