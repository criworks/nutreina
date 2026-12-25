// Estilos de Plan → Planes. Medidas y colores desde los tokens.
import { StyleSheet } from "react-native";
import { font, radius, size, space } from "@nutreina/tokens";
import { type Colores, fuente } from "../../tema";

export type EP = ReturnType<typeof estilosPlanes>;

export function estilosPlanes(c: Colores) {
  const texto = { color: c.ink, ...fuente.regular, fontSize: font.size.data };
  const campo = { ...texto, backgroundColor: c.card, borderRadius: radius.item, minHeight: size.control, paddingHorizontal: space.xl };
  const boton = { borderRadius: radius.pill, minHeight: size.control, paddingHorizontal: space.xl, alignItems: "center", justifyContent: "center" } as const;
  return StyleSheet.create({
    pantalla: { flex: 1, backgroundColor: c.bg },
    contenido: { padding: space.page, gap: space.xl, width: "100%", maxWidth: size.maxWidth, alignSelf: "center" },
    texto,
    nota: { color: c.muted, fontSize: font.size.caption, ...fuente.regular },
    etiqueta: { color: c.muted, fontSize: font.size.caption, ...fuente.medium, marginBottom: space.xs },
    seccion: { color: c.ink, fontSize: font.size.data, ...fuente.semibold },
    campo,
    lista: { gap: space.md },
    fila: { backgroundColor: c.card, borderRadius: radius.item, padding: space.md, gap: space.sm },
    filaEnUso: { borderColor: c.accent, borderWidth: 1 },
    filaArriba: { flexDirection: "row", alignItems: "center", gap: space.md },
    nombre: { flex: 1, color: c.ink, fontSize: font.size.data, ...fuente.bold },
    metaTexto: { color: c.muted, fontSize: font.size.caption, ...fuente.medium },
    enUso: { color: c.accent, fontSize: font.size.caption, ...fuente.semibold },
    vacio: { color: c.muted, fontSize: font.size.data, ...fuente.regular, paddingVertical: space.xl },
    grupo: { gap: space.md },
    rejilla: { flexDirection: "row", flexWrap: "wrap", gap: space.md },
    celda: { flexGrow: 1, flexBasis: "40%" },
    segmento: { flexDirection: "row", backgroundColor: c.card, borderRadius: radius.pill, overflow: "hidden", minHeight: size.control },
    segBoton: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: space.md },
    segOn: { backgroundColor: c.accent },
    segOnTexto: { color: c.accentInk, ...fuente.semibold },
    calculo: { backgroundColor: c.card, borderRadius: radius.item, padding: space.md, gap: space.xs },
    primario: { ...boton, backgroundColor: c.accent },
    primarioTexto: { color: c.accentInk, fontSize: font.size.data, ...fuente.medium },
    usar: { ...boton, backgroundColor: c.bg, alignSelf: "flex-start", minHeight: size.control * 0.8 },
    usarTexto: { color: c.ink, fontSize: font.size.caption, ...fuente.medium },
    secundario: { ...boton, backgroundColor: c.card },
    peligroTexto: { color: c.warn, fontSize: font.size.data, ...fuente.medium },
    apagado: { opacity: 0.5 },
    presionado: { opacity: 0.6 },
    error: { color: c.warn, fontSize: font.size.data, ...fuente.regular },
    aviso: { color: c.warn, fontSize: font.size.caption, ...fuente.regular }
  });
}
