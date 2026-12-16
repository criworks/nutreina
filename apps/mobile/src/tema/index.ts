// Tema de la app: la capa semántica de @nutreina/tokens según el modo del teléfono.
// Las pantallas toman colores y medidas de acá; nunca escriben un número o un color suelto.
import { useColorScheme } from "react-native";
import { color, font, radius, size, space } from "@nutreina/tokens";

export type Colores = (typeof color)["light"];

export function useTema() {
  const modo = useColorScheme() === "dark" ? "dark" : "light";
  return { c: color[modo], modo, radius, space, size, font } as const;
}
