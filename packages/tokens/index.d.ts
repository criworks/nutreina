// Tipos de packages/tokens/tokens.js. Una prueba falla si las claves no coinciden.
export type ColorSemantico = "bg" | "card" | "ink" | "muted" | "line" | "accent" | "accentInk" | "prot" | "carb" | "fat" | "warn" | "track";
export type Tema = "light" | "dark";

export const paleta: Readonly<Record<string, string>>;
export const color: Readonly<Record<Tema, Readonly<Record<ColorSemantico, string>>>>;
export const radius: Readonly<{ card: number; control: number; pill: number }>;
export const space: Readonly<{ xxs: number; xs: number; sm: number; md: number; lg: number; xl: number; xxl: number; page: number }>;
export const size: Readonly<{ control: number; iconButton: number; maxWidth: number; barHeight: number }>;
export const font: Readonly<{
  family: string;
  lineHeight: number;
  size: Readonly<{ caption: number; small: number; body: number; title: number; stat: number }>;
  weight: Readonly<{ regular: "400"; semibold: "600"; bold: "700" }>;
}>;
