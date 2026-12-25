// Estilos de la feature plan. Medidas y colores desde los tokens: nada de números sueltos.
import { StyleSheet } from "react-native";
import { font, radius, size, space } from "@nutreina/tokens";
import { type Colores, fuente } from "../../tema";

export type E = ReturnType<typeof estilos>;

export function estilos(c: Colores) {
  const texto = { color: c.ink, ...fuente.regular, fontSize: font.size.body, lineHeight: font.size.body * font.lineHeight };
  return StyleSheet.create({
    pantalla: { flex: 1, backgroundColor: c.bg },
    contenido: { padding: space.page, paddingBottom: space.page * 2, width: "100%", maxWidth: size.maxWidth, alignSelf: "center" },
    titulo: { color: c.ink, fontSize: font.size.title, ...fuente.bold },
    subtitulo: { color: c.ink, fontSize: font.size.body, ...fuente.bold, marginBottom: space.lg },
    texto,
    negrita: { ...fuente.semibold },
    secundario: { color: c.muted, ...fuente.regular, fontSize: font.size.small },
    etiqueta: { color: c.muted, ...fuente.regular, fontSize: font.size.small, marginBottom: space.xs },
    notaPauta: { color: c.muted, ...fuente.regular, fontSize: font.size.small, marginBottom: space.md },
    nota: { color: c.muted, ...fuente.regular, fontSize: font.size.small, marginTop: space.lg },
    tarjeta: { backgroundColor: c.card, borderColor: c.line, borderWidth: 1, borderRadius: radius.card, padding: space.xxl, marginTop: space.xl },
    kpis: { flexDirection: "row", gap: space.sm, marginBottom: space.lg },
    kpi: { flex: 1, backgroundColor: c.bg, borderRadius: radius.control, paddingVertical: space.md, paddingHorizontal: space.xs, alignItems: "center" },
    kpiValor: { color: c.ink, fontSize: font.size.stat, ...fuente.bold },
    kpiEtiqueta: { color: c.muted, ...fuente.regular, fontSize: font.size.caption, textAlign: "center" },
    dato: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: space.lg, paddingVertical: space.sm, borderTopColor: c.line, borderTopWidth: 1 },
    datoValor: { flexDirection: "row", alignItems: "center", gap: space.sm, flexShrink: 1, justifyContent: "flex-end" },
    marca: { backgroundColor: c.track, ...fuente.regular, fontSize: font.size.caption, borderRadius: radius.pill, paddingHorizontal: space.sm, overflow: "hidden" },
    filaEntre: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginBottom: space.sm },
    pista: { height: size.barHeight, backgroundColor: c.track, borderRadius: radius.pill, overflow: "hidden", marginBottom: space.xs },
    relleno: { height: "100%", borderRadius: radius.pill, backgroundColor: c.accent },
    barraFecha: { flexDirection: "row", alignItems: "center", gap: space.md, marginBottom: space.lg },
    fechaTexto: { flex: 1, textAlign: "center", color: c.ink, ...fuente.regular, fontSize: font.size.body },
    flecha: { minWidth: size.iconButton, minHeight: size.control, alignItems: "center", justifyContent: "center" },
    campo: {
      ...texto, backgroundColor: c.bg, borderColor: c.line, borderWidth: 1, borderRadius: radius.control,
      minHeight: size.control, paddingHorizontal: space.xl, marginBottom: space.lg
    },
    primario: { backgroundColor: c.accent, borderRadius: radius.control, minHeight: size.control, alignItems: "center", justifyContent: "center" },
    primarioTexto: { color: c.accentInk, fontSize: font.size.body, ...fuente.semibold },
    presionado: { opacity: 0.85 },
    aviso: { ...fuente.regular, fontSize: font.size.small, marginTop: space.md, textAlign: "center" },
    registro: { flexDirection: "row", alignItems: "center", gap: space.lg, paddingVertical: space.lg, borderTopColor: c.line, borderTopWidth: 1 },
    info: { flex: 1, minWidth: 0 },
    chico: { minHeight: size.iconButton, paddingHorizontal: space.lg, justifyContent: "center", borderColor: c.line, borderWidth: 1, borderRadius: radius.control },
    vacio: { color: c.muted, textAlign: "center", paddingVertical: space.xxl, ...fuente.regular, fontSize: font.size.small },
    comida: { borderTopColor: c.line, borderTopWidth: 1, paddingVertical: space.md },
    comidaTitulo: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: space.md, minHeight: size.iconButton },
    opcionFila: { flexDirection: "row", gap: space.sm, paddingVertical: space.xs },
    opcionMarca: { color: c.muted, ...fuente.regular, fontSize: font.size.small, lineHeight: font.size.body * font.lineHeight, minWidth: space.xxl * 1.5 },
    opcionTexto: { ...texto, flex: 1, fontSize: font.size.small, lineHeight: font.size.small * font.lineHeight }
  });
}
