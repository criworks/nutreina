import { Tabs } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { archivosFuente, useTema } from "../tema";
import { BarraPestanas, ProveedorAccion } from "../features/navegacion";

// Hoy es la pantalla con la que abre la app, aunque en la barra vaya a la derecha.
export const unstable_settings = { initialRouteName: "index" };

export default function Layout() {
  const { c, modo } = useTema();
  // Inter se carga antes de mostrar la app, para que nada aparezca con otra letra.
  const [fuentesListas, errorFuentes] = useFonts(archivosFuente);
  if (!fuentesListas && !errorFuentes) return null;
  return (
    <ProveedorAccion>
      <StatusBar style={modo === "dark" ? "light" : "dark"} />
      <Tabs
        tabBar={props => <BarraPestanas {...props} />}
        screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.bg } }}
      >
        {/* Orden del diseño: Nut, Plan y Hoy. */}
        <Tabs.Screen name="nut" options={{ title: "Nut" }} />
        <Tabs.Screen name="plan" options={{ title: "Plan" }} />
        <Tabs.Screen name="index" options={{ title: "Hoy" }} />
      </Tabs>
    </ProveedorAccion>
  );
}
