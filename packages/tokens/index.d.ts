// Tipos de packages/tokens/tokens.js. Una prueba falla si las claves no coinciden.
export type ColorSemantico = "bg" | "card" | "ink" | "muted" | "line" | "accent" | "accentInk" | "prot" | "carb" | "fat" | "warn" | "track";
export type Tema = "light" | "dark";

export const paleta: Readonly<Record<string, string>>;
export const color: Readonly<Record<Tema, Readonly<Record<ColorSemantico, string>>>>;
/** Capa de la app móvil: la de la web más estas claves. */
export type ColorMovil = ColorSemantico | "icon" | "chip" | "scrim";
export const colorMovil: Readonly<Record<Tema, Readonly<Record<ColorMovil, string>>>>;
export const radius: Readonly<{ card: number; control: number; item: number; chip: number; sheet: number; pill: number }>;
export const space: Readonly<{ xxs: number; xs: number; sm: number; md: number; lg: number; xl: number; xxl: number; page: number; bar: number; sheet: number; section: number }>;
export const size: Readonly<{ control: number; iconButton: number; maxWidth: number; barHeight: number; barThin: number; ring: number; ringStroke: number; chip: number; pill: number; icon: number; iconSmall: number; iconLarge: number; fab: number; tabBar: number; timeColumn: number }>;
export const font: Readonly<{
  family: string;
  lineHeight: number;
  size: Readonly<{ micro: number; caption: number; small: number; data: number; body: number; title: number; stat: number; hero: number }>;
  weight: Readonly<{ regular: "400"; medium: "500"; semibold: "600"; bold: "700" }>;
}>;
