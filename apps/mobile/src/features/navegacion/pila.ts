// Opciones de las pilas de Plan y Nut: encabezado con los colores y tipos de los tokens.
import { font } from "@nutreina/tokens";
import { useTema } from "../../tema";

export function useOpcionesPila() {
  const { c } = useTema();
  return {
    headerStyle: { backgroundColor: c.bg },
    headerTintColor: c.ink,
    headerTitleStyle: { fontSize: font.size.body, fontWeight: font.weight.semibold },
    headerShadowVisible: false,
    contentStyle: { backgroundColor: c.bg },
    headerBackButtonDisplayMode: "minimal" as const
  };
}
