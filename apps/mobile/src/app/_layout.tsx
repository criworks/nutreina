import { Tabs } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useTema } from "../tema";
import { IconoPestana } from "../features/navegacion";

// Hoy es la pantalla con la que abre la app, aunque en la barra vaya a la derecha.
export const unstable_settings = { initialRouteName: "index" };

export default function Layout() {
  const { c, modo } = useTema();
  // El color del ícono sale de los tokens, igual que el texto de la pestaña.
  const icono = (nombre: "nut" | "plan" | "hoy") => ({ focused, size }: { focused: boolean; size: number }) =>
    <IconoPestana nombre={nombre} color={focused ? c.accent : c.muted} tamano={size} />;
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
        {/* Orden del diseño: Nut, Plan y Hoy. */}
        <Tabs.Screen name="nut" options={{ title: "Nut", tabBarIcon: icono("nut") }} />
        <Tabs.Screen name="plan" options={{ title: "Plan", tabBarIcon: icono("plan") }} />
        <Tabs.Screen name="index" options={{ title: "Hoy", tabBarIcon: icono("hoy") }} />
      </Tabs>
    </>
  );
}
