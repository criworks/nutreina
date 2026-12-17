// Estilos de la feature registro. Medidas y colores desde los tokens: nada de números sueltos.
import { StyleSheet } from "react-native";
import { font, radius, size, space } from "@nutreina/tokens";
import type { Colores } from "../../tema";

export type E = ReturnType<typeof estilos>;

export function estilos(c: Colores) {
  const texto = { color: c.ink, fontSize: font.size.body, lineHeight: font.size.body * font.lineHeight };
  return StyleSheet.create({
    pantalla: { flex: 1, backgroundColor: c.bg },
    contenido: { padding: space.page, paddingBottom: space.page * 2, width: "100%", maxWidth: size.maxWidth, alignSelf: "center" },
    titulo: { color: c.ink, fontSize: font.size.title, fontWeight: font.weight.bold },
    subtitulo: { color: c.ink, fontSize: font.size.body, fontWeight: font.weight.bold, marginBottom: space.lg },
    texto,
    negrita: { fontWeight: font.weight.semibold },
    secundario: { color: c.muted, fontSize: font.size.small },
    etiqueta: { color: c.muted, fontSize: font.size.small, marginBottom: space.xs },
    tarjeta: { backgroundColor: c.card, borderColor: c.line, borderWidth: 1, borderRadius: radius.card, padding: space.xxl, marginTop: space.xl },
    campo: {
      ...texto, backgroundColor: c.bg, borderColor: c.line, borderWidth: 1, borderRadius: radius.control,
      minHeight: size.control, paddingHorizontal: space.xl, marginBottom: space.lg
    },
    opcion: { paddingVertical: space.md, borderBottomColor: c.line, borderBottomWidth: 1, marginBottom: space.xs },
    fila: { flexDirection: "row", gap: space.lg },
    filaEntre: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginBottom: space.sm },
    mitad: { flex: 1 },
    segmento: { flexDirection: "row", borderColor: c.line, borderWidth: 1, borderRadius: radius.control, overflow: "hidden", minHeight: size.control },
    segBoton: { flex: 1, alignItems: "center", justifyContent: "center" },
    segOn: { backgroundColor: c.accent },
    segOnTexto: { color: c.accentInk, fontWeight: font.weight.semibold },
    vista: { backgroundColor: c.bg, borderRadius: radius.control, paddingVertical: space.lg, paddingHorizontal: space.xl, marginBottom: space.lg },
    primario: { backgroundColor: c.accent, borderRadius: radius.control, minHeight: size.control, alignItems: "center", justifyContent: "center" },
    presionado: { opacity: 0.85 },
    secundarioBoton: {
      borderColor: c.line, borderWidth: 1, borderRadius: radius.control, minHeight: size.control,
      alignItems: "center", justifyContent: "center"
    },
    espacioArriba: { marginTop: space.lg },
    espacioAbajo: { marginBottom: space.lg },
    editor: { paddingTop: space.xs, paddingBottom: space.lg },
    centrado: { alignItems: "center", justifyContent: "space-between" },
    flecha: { minWidth: size.iconButton, minHeight: size.control, alignItems: "center", justifyContent: "center" },
    fechaEditor: { flex: 1, textAlign: "center" },
    rejilla: { flexDirection: "row", flexWrap: "wrap", columnGap: space.lg },
    celda: { flexGrow: 1, flexBasis: "40%" },
    barraFecha: { flexDirection: "row", alignItems: "center", gap: space.md, marginTop: space.md },
    fechaTexto: { flex: 1, textAlign: "center", color: c.ink, fontSize: font.size.body },
    marca: {
      color: c.muted, backgroundColor: c.track, fontSize: font.size.caption, borderRadius: radius.pill,
      paddingHorizontal: space.sm, overflow: "hidden"
    },
    botonesRegistro: { flexDirection: "row", gap: space.sm },
    sinMargen: { marginBottom: 0 },
    botonAncho: { paddingHorizontal: space.xl },
    primarioTexto: { color: c.accentInk, fontSize: font.size.body, fontWeight: font.weight.semibold },
    despues: { marginTop: space.xs },
    aviso: { fontSize: font.size.small, marginTop: space.md, textAlign: "center" },
    barraBloque: { marginBottom: space.lg },
    pista: { height: size.barHeight, backgroundColor: c.track, borderRadius: radius.pill, overflow: "hidden", marginBottom: space.xs },
    relleno: { height: "100%", borderRadius: radius.pill },
    vacio: { color: c.muted, textAlign: "center", paddingVertical: space.xxl, fontSize: font.size.small },
    registro: { flexDirection: "row", alignItems: "center", gap: space.lg, paddingVertical: space.lg },
    separador: { borderTopColor: c.line, borderTopWidth: 1 },
    info: { flex: 1, minWidth: 0 },
    chico: { minHeight: size.iconButton, paddingHorizontal: space.lg, justifyContent: "center", borderColor: c.line, borderWidth: 1, borderRadius: radius.control }
  });
}
