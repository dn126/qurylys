import { ActivityIndicator, View } from "react-native";
import { Redirect } from "expo-router";
import { Tabs } from "expo-router/js-tabs";
import { BookOpen, History, Sigma, Sparkles, User } from "lucide-react-native";
import { useAuth } from "../../lib/auth";
import { C } from "../../lib/theme";

function Pill({ Icon, color, focused }) {
  return (
    <View style={{ width: 56, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: focused ? C.amber50 : "transparent" }}>
      <Icon size={23} color={color} />
    </View>
  );
}

const TABS = [
  ["index", "Есеп", Sparkles],
  ["formulas", "Формула", Sigma],
  ["reference", "Анықтама", BookOpen],
  ["history", "Тарих", History],
  ["profile", "Профиль", User],
];

export default function TabsLayout() {
  const { user, ready } = useAuth();
  if (!ready) return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: C.bg }}><ActivityIndicator color={C.primary} /></View>;
  if (!user) return <Redirect href="/login" />;
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: C.navy,
      tabBarInactiveTintColor: C.text3,
      tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
      tabBarStyle: { height: 84, paddingTop: 8, borderTopColor: C.border },
    }}>
      {TABS.map(([name, title, Icon]) => (
        <Tabs.Screen key={name} name={name} options={{ title, tabBarAccessibilityLabel: title, tabBarIcon: ({ color, focused }) => <Pill Icon={Icon} color={color} focused={focused} /> }} />
      ))}
    </Tabs>
  );
}
