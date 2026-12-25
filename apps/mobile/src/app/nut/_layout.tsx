import { Stack } from "expo-router";
import { useOpcionesPila } from "../../features/navegacion";

export default function LayoutNut() {
  const opciones = useOpcionesPila();
  return (
    <Stack screenOptions={opciones}>
      <Stack.Screen name="index" options={{ headerShown: false, title: "Nut" }} />
      <Stack.Screen name="datos" options={{ title: "Datos" }} />
    </Stack>
  );
}
