/* Tokens de diseño de la app de nutrición (Fase 6).
 *
 * Una sola fuente para la web y la app móvil. Dos capas:
 * - primitivos: la paleta con sus valores crudos, por tema;
 * - semántica: los nombres que usa la UI (bg, card, accent, prot...).
 * Las pantallas consumen solo la capa semántica. Si una medida no tiene token,
 * se agrega acá o se usa el vecino; nunca se escribe el número en la pantalla.
 *
 * Lo que consume cada app se genera desde acá (ver gen-css.js) y nunca se edita
 * a mano: una prueba falla si el archivo generado quedó desincronizado.
 * Los colores van en hex de 6 dígitos: lo leen tal cual el CSS y React Native.
 */
"use strict";

const paleta = {
  verde600: "#2f7d5b", verde400: "#4fb487", verde950: "#0d1a13",
  azul600: "#2f6fae", azul400: "#6aa6e0",
  naranja600: "#b5562b", naranja400: "#e08a5f",
  mostaza500: "#c9a227", lila500: "#9a6fb0",
  blanco: "#ffffff",
  papel50: "#f6f5f1", papel200: "#ecebe5", papel300: "#e3e1da",
  gris500: "#6b6f68", gris400: "#9da29a", gris50: "#ecede8",
  carbon950: "#1d1f1c", carbon900: "#141614", carbon850: "#1d201d", carbon800: "#2a2e2a", carbon750: "#2e322e",
  // Del diseño de Figma de la app móvil (2026-12-25).
  coral500: "#fa7660",
  niebla100: "#eceeef", niebla150: "#e8edf2",
  pizarra900: "#27272b", pizarra600: "#616870", pizarra400: "#8e939a",
  tinta950: "#111217", negro: "#000000"
};

// Capa semántica, por tema. Las dos listas tienen exactamente las mismas claves.
const color = {
  light: {
    bg: paleta.papel50,        // fondo de la pantalla y de los campos
    card: paleta.blanco,       // tarjetas y barra de pestañas
    ink: paleta.carbon950,     // texto
    muted: paleta.gris500,     // texto secundario
    line: paleta.papel300,     // bordes y separadores
    accent: paleta.verde600,   // acción principal, calorías, "ok"
    accentInk: paleta.blanco,  // texto sobre accent
    prot: paleta.azul600,      // proteína
    carb: paleta.mostaza500,   // carbohidratos
    fat: paleta.lila500,       // grasa
    warn: paleta.naranja600,   // lo que sobra (informa, no impide)
    track: paleta.papel200     // fondo de barras y botones neutros
  },
  dark: {
    bg: paleta.carbon900,
    card: paleta.carbon850,
    ink: paleta.gris50,
    muted: paleta.gris400,
    line: paleta.carbon750,
    accent: paleta.verde400,
    accentInk: paleta.verde950,
    prot: paleta.azul400,
    carb: paleta.mostaza500,
    fat: paleta.lila500,
    warn: paleta.naranja400,
    track: paleta.carbon800
  }
};

// Medidas en píxeles (en React Native son puntos).
const radius = { card: 14, control: 10, item: 8, chip: 6, sheet: 30, pill: 99 };
const space = { xxs: 2, xs: 4, sm: 6, md: 8, lg: 10, xl: 12, xxl: 14, page: 16, bar: 24, sheet: 30, section: 32 };
const size = {
  control: 46,      // alto mínimo de campos y botones: se toca con el pulgar
  iconButton: 38,
  maxWidth: 640,    // ancho máximo del contenido en pantallas grandes
  barHeight: 12,    // barras de progreso
  barThin: 6,       // barras finas de la card de métricas
  ring: 56,         // anillo de calorías
  ringStroke: 10,
  chip: 16,         // chip de letra (P, C, G): ancho; el alto lo da el texto
  pill: 34,         // alto de botones píldora chicos ("Volver a hoy")
  icon: 18,         // íconos de los botones del encabezado
  iconSmall: 16,    // íconos dentro de una tarjeta (abrir/cerrar un plato)
  iconLarge: 24,    // íconos del botón redondo de Hoy y sus opciones
  fab: 48,          // botón redondo de Hoy y botones de la barra de abajo
  tabBar: 96,       // alto de la barra de abajo (48 + 24 arriba y abajo), sin el borde seguro
  timeColumn: 40    // columna de la hora en la lista del día
};
const font = {
  family: 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif',
  lineHeight: 1.45,
  size: { micro: 10, caption: 12, small: 13.6, data: 14, body: 16, title: 18.4, stat: 21.6, hero: 36 },
  weight: { regular: "400", medium: "500", semibold: "600", bold: "700" }
};

// La app móvil usa su propia capa, con la paleta del diseño de Figma en claro. La web
// sigue con "color" (no cambia). El oscuro de la móvil es el de siempre hasta que se
// diseñe. Mismas claves que "color", más las que el diseño necesita.
const colorMovil = {
  light: {
    bg: paleta.niebla100,      // fondo de la pantalla
    card: paleta.blanco,       // tarjetas y botones blancos
    ink: paleta.pizarra900,    // texto
    muted: paleta.pizarra400,  // texto secundario y etiquetas
    icon: paleta.pizarra600,   // íconos y la hora de la lista
    line: paleta.niebla150,    // bordes y separadores
    chip: paleta.niebla150,    // fondo de los chips P, C, G
    accent: paleta.coral500,   // acción principal, calorías, botón redondo
    accentInk: paleta.blanco,
    prot: paleta.coral500,     // en el diseño las tres barras van en coral
    carb: paleta.coral500,
    fat: paleta.coral500,
    warn: paleta.naranja600,   // lo que sobra (informa, no impide)
    track: paleta.niebla100,   // fondo de barras y del anillo
    scrim: paleta.tinta950     // velo detrás de una hoja (se usa con opacidad)
  },
  dark: Object.assign({}, color.dark, { icon: paleta.gris400, chip: paleta.carbon800, scrim: paleta.negro })
};

module.exports = { paleta, color, colorMovil, radius, space, size, font };
