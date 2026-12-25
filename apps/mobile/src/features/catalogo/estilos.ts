// Estilos de la feature catálogo (alimentos y platos). Medidas y colores desde los tokens.
import { StyleSheet } from "react-native";
import { font, radius, size, space } from "@nutreina/tokens";
import { type Colores, fuente } from "../../tema";

export type E = ReturnType<typeof estilos>;

export function estilos(c: Colores) {
  const texto = { color: c.ink, ...fuente.regular, fontSize: font.size.data };
  const campo = {
    ...texto, backgroundColor: c.card, borderRadius: radius.item, minHeight: size.control, paddingHorizontal: space.xl
  };
  return StyleSheet.create({
    pantalla: { flex: 1, backgroundColor: c.bg },
    contenido: { padding: space.page, gap: space.xl, width: "100%", maxWidth: size.maxWidth, alignSelf: "center" },
    texto,
    nota: { color: c.muted, fontSize: font.size.caption, ...fuente.regular },
    etiqueta: { color: c.muted, fontSize: font.size.caption, ...fuente.medium, marginBottom: space.xs },
    seccion: { color: c.ink, fontSize: font.size.data, ...fuente.semibold },
    campo,
    busca: campo,
    // Lista: cada alimento o plato es una tarjeta que se toca para editarla.
    lista: { gap: space.md },
    fila: { backgroundColor: c.card, borderRadius: radius.item, padding: space.md, gap: space.xs },
    filaArriba: { flexDirection: "row", alignItems: "center", gap: space.md },
    nombre: { flex: 1, color: c.ink, fontSize: font.size.data, ...fuente.bold },
    meta: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: space.md, rowGap: space.xxs },
    metaTexto: { color: c.muted, fontSize: font.size.caption, ...fuente.medium },
    vacio: { color: c.muted, fontSize: font.size.data, ...fuente.regular, paddingVertical: space.xl },
    // Formulario
    grupo: { gap: space.md },
    rejilla: { flexDirection: "row", flexWrap: "wrap", gap: space.md },
    celda: { flexGrow: 1, flexBasis: "40%" },
    fila2: { flexDirection: "row", alignItems: "center", gap: space.md },
    gramos: { ...campo, backgroundColor: c.bg, width: size.control * 2, textAlign: "right" },
    segmento: { flexDirection: "row", backgroundColor: c.bg, borderRadius: radius.pill, padding: space.xxs },
    segBoton: { paddingVertical: space.xs, paddingHorizontal: space.md, borderRadius: radius.pill },
    segOn: { backgroundColor: c.card },
    segTexto: { color: c.muted, fontSize: font.size.caption, ...fuente.medium },
    segOnTexto: { color: c.ink },
    item: { backgroundColor: c.card, borderRadius: radius.item, padding: space.md, gap: space.md },
    quedaria: { marginTop: space.xs, lineHeight: font.size.caption * font.lineHeight },
    total: { backgroundColor: c.card, borderRadius: radius.item, padding: space.md, gap: space.xs },
    opcion: { paddingVertical: space.md, paddingHorizontal: space.md, borderRadius: radius.item, gap: space.xxs },
    // Botones
    primario: {
      backgroundColor: c.accent, borderRadius: radius.pill, minHeight: size.control, paddingHorizontal: space.section,
      alignItems: "center", justifyContent: "center"
    },
    primarioTexto: { color: c.accentInk, fontSize: font.size.data, ...fuente.medium },
    secundario: {
      backgroundColor: c.card, borderRadius: radius.pill, minHeight: size.control, paddingHorizontal: space.xl,
      flexDirection: "row", gap: space.sm, alignItems: "center", justifyContent: "center"
    },
    secundarioTexto: { color: c.ink, fontSize: font.size.data, ...fuente.medium },
    peligroTexto: { color: c.warn, fontSize: font.size.data, ...fuente.medium },
    icono: { padding: space.md, borderRadius: radius.pill },
    apagado: { opacity: 0.5 },
    presionado: { opacity: 0.6 },
    error: { color: c.warn, fontSize: font.size.data, ...fuente.regular },
    ok: { color: c.accent, fontSize: font.size.data, ...fuente.regular }
  });
}
