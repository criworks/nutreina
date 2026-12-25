// Tema de la app: la capa semántica móvil de @nutreina/tokens según el modo del teléfono.
// Las pantallas toman colores y medidas de acá; nunca escriben un número o un color suelto.
import { useColorScheme } from "react-native";
import { colorMovil, font, radius, size, space } from "@nutreina/tokens";
import {
  Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold
} from "@expo-google-fonts/inter";

export type Colores = (typeof colorMovil)["light"];

export function useTema() {
  const modo = useColorScheme() === "dark" ? "dark" : "light";
  return { c: colorMovil[modo], modo, radius, space, size, font } as const;
}

// Tipografía del diseño: Inter. Con una fuente cargada, cada peso es su propia familia
// (en Android, fontWeight sobre una familia no la engruesa bien), así que los estilos
// usan ...fuente.bold en vez de fontWeight.
export const archivosFuente = { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold };
export const fuente = {
  regular: { fontFamily: "Inter_400Regular" },
  medium: { fontFamily: "Inter_500Medium" },
  semibold: { fontFamily: "Inter_600SemiBold" },
  bold: { fontFamily: "Inter_700Bold" }
} as const;
