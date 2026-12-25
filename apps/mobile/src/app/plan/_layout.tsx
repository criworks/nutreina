import { Stack } from "expo-router";
import { useOpcionesPila } from "../../features/navegacion";

export default function LayoutPlan() {
  const opciones = useOpcionesPila();
  return (
    <Stack screenOptions={opciones}>
      <Stack.Screen name="index" options={{ headerShown: false, title: "Plan" }} />
      <Stack.Screen name="alimentos" options={{ title: "Alimentos" }} />
      <Stack.Screen name="alimento" options={{ title: "Alimento" }} />
      <Stack.Screen name="platos" options={{ title: "Platos" }} />
      <Stack.Screen name="plato" options={{ title: "Plato" }} />
      <Stack.Screen name="planes" options={{ title: "Planes" }} />
      <Stack.Screen name="plan-metas" options={{ title: "Plan" }} />
      <Stack.Screen name="nutricionista" options={{ title: "Plan de la nutricionista" }} />
    </Stack>
  );
}
