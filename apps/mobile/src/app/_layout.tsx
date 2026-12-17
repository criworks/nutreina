import { Tabs } from "expo-router";
import { StatusBar } from "expo-status-bar";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useTema } from "../tema";

type Icono = keyof typeof Ionicons.glyphMap;

export default function Layout() {
  const { c, modo } = useTema();
  // El color del ícono sale de los tokens, igual que el texto de la pestaña.
  const icono = (nombre: Icono) => ({ focused, size }: { focused: boolean; size: number }) =>
    <Ionicons name={nombre} color={focused ? c.accent : c.muted} size={size} />;
  return (
    <>
      <StatusBar style={modo === "dark" ? "light" : "dark"} />
      <Tabs
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: c.bg },
          tabBarStyle: { backgroundColor: c.card, borderTopColor: c.line },
          tabBarActiveTintColor: c.accent,
          tabBarInactiveTintColor: c.muted
        }}
      >
        <Tabs.Screen name="index" options={{ title: "Hoy", tabBarIcon: icono("today-outline") }} />
        <Tabs.Screen name="plan" options={{ title: "Plan", tabBarIcon: icono("body-outline") }} />
        <Tabs.Screen name="datos" options={{ title: "Datos", tabBarIcon: icono("save-outline") }} />
      </Tabs>
    </>
  );
}
