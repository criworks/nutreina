import { Stack } from "expo-router";
import { useOpcionesPila } from "../../features/navegacion";

export default function LayoutPlan() {
  const opciones = useOpcionesPila();
  return (
    <Stack screenOptions={opciones}>
      <Stack.Screen name="index" options={{ headerShown: false, title: "Plan" }} />
      <Stack.Screen name="registrar" options={{ title: "Registrar comida" }} />
      <Stack.Screen name="nutricionista" options={{ title: "Plan de la nutricionista" }} />
    </Stack>
  );
}
