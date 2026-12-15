import { Redirect, Tabs } from "expo-router";
import { Text } from "react-native";
import { useStore } from "@/lib/store";
import { colors } from "@/lib/theme";

function TabIcon({ label, focused }: { label: string; focused: boolean }) {
  const map: Record<string, string> = {
    Inicio: "⌂",
    Amigos: "♡",
    Cultos: "▣",
    REFAM: "◎",
  };
  return (
    <Text style={{ color: focused ? colors.principal : colors.muted, fontSize: 16 }}>
      {map[label] || "•"}
    </Text>
  );
}

export default function TabsLayout() {
  const { session } = useStore();
  if (!session) return <Redirect href="/login" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.principal,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.white,
          borderTopColor: colors.border,
          height: 64,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarLabelStyle: { fontSize: 12, fontWeight: "600" },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Inicio",
          tabBarIcon: ({ focused }) => <TabIcon label="Inicio" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="amigos"
        options={{
          title: "Amigos",
          tabBarIcon: ({ focused }) => <TabIcon label="Amigos" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="cultos"
        options={{
          title: "Cultos",
          tabBarIcon: ({ focused }) => <TabIcon label="Cultos" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="refam"
        options={{
          title: "REFAM",
          tabBarIcon: ({ focused }) => <TabIcon label="REFAM" focused={focused} />,
        }}
      />
    </Tabs>
  );
}
