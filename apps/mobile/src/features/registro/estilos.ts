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
    // Hoy: espacio abajo para que el botón redondo no tape lo último de la lista.
    conBoton: { paddingBottom: size.fab + space.page * 2 },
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
    vacio: { color: c.muted, textAlign: "center", paddingVertical: space.xxl, fontSize: font.size.small },
    registro: { flexDirection: "row", alignItems: "center", gap: space.lg, paddingVertical: space.lg },
    separador: { borderTopColor: c.line, borderTopWidth: 1 },
    info: { flex: 1, minWidth: 0 },
    chico: { minHeight: size.iconButton, paddingHorizontal: space.lg, justifyContent: "center", borderColor: c.line, borderWidth: 1, borderRadius: radius.control }
  });
}

// Card de métricas (diseño de Figma). Medidas del diseño, ya como tokens.
export function estilosMetricas(c: Colores) {
  const etiqueta = { color: c.muted, fontSize: font.size.caption };
  return StyleSheet.create({
    tarjeta: {
      backgroundColor: c.card, borderColor: c.line, borderWidth: 1, borderRadius: radius.card,
      padding: space.xl, marginTop: space.xl, gap: space.section
    },
    cabecera: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingRight: space.sm },
    calorias: { gap: space.xs, flexShrink: 1 },
    etiqueta,
    cifra: { color: c.ink },
    cifraGrande: { color: c.ink, fontSize: font.size.hero, fontWeight: font.weight.bold },
    dato: { color: c.ink, fontSize: font.size.data, fontWeight: font.weight.bold },
    meta: etiqueta,
    // Tres columnas iguales (flex 1, sin medir el texto): una columna de ancho natural
    // se colapsaba en Android. Con 16 entre columnas "Carbohidratos" entra entero en un
    // teléfono de ~400 de ancho; en uno más angosto la etiqueta se corta con "…".
    macros: { flexDirection: "row", gap: space.page },
    macro: { flex: 1, minWidth: 0, gap: space.md },
    macroTexto: { gap: space.xs },
    fila: { flexDirection: "row", alignItems: "center", gap: space.xs },
    etiquetaMacro: { ...etiqueta, flexShrink: 1 },
    chip: {
      minWidth: size.chip, paddingHorizontal: space.xs, borderRadius: radius.chip, backgroundColor: c.track,
      alignItems: "center", justifyContent: "center"
    },
    chipTexto: { color: c.muted, fontSize: font.size.micro, fontWeight: font.weight.semibold },
    pista: { height: size.barThin, backgroundColor: c.track, borderRadius: radius.pill, overflow: "hidden" },
    relleno: { height: "100%", borderRadius: radius.pill }
  });
}

// Encabezado de Hoy (diseño de Figma).
export function estilosEncabezado(c: Colores) {
  return StyleSheet.create({
    encabezado: { flexDirection: "row", alignItems: "center", gap: space.page, paddingTop: space.md },
    dia: { flex: 1, color: c.ink, fontSize: font.size.title, fontWeight: font.weight.medium },
    acciones: { flexDirection: "row", alignItems: "center", gap: space.md },
    pildora: {
      height: size.pill, paddingHorizontal: space.xl, borderRadius: radius.pill, backgroundColor: c.card,
      alignItems: "center", justifyContent: "center"
    },
    pildoraTexto: { color: c.muted, fontSize: font.size.caption, fontWeight: font.weight.medium },
    icono: { padding: space.md, borderRadius: radius.pill },
    presionado: { opacity: 0.6 }
  });
}

// Lista del día por hora (diseño de Figma).
export function estilosLista(c: Colores) {
  const metaTexto = { color: c.muted, fontSize: font.size.caption, fontWeight: font.weight.medium };
  return StyleSheet.create({
    lista: { gap: space.md, marginTop: space.page },
    bloque: { flexDirection: "row", alignItems: "flex-start", gap: space.lg },
    hora: { width: size.timeColumn, textAlign: "right", color: c.muted, fontSize: font.size.data, paddingTop: space.md },
    columna: { flex: 1, minWidth: 0, gap: space.md },
    tarjeta: { backgroundColor: c.card, borderRadius: radius.item, padding: space.md, gap: space.xs },
    cabezaPlato: { gap: space.xs },
    alimento: { gap: space.xs },
    nombreFila: { flexDirection: "row", alignItems: "center", gap: space.md },
    nombre: { flex: 1, color: c.ink, fontSize: font.size.data, fontWeight: font.weight.bold },
    meta: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: space.md, rowGap: space.xxs },
    metaTexto,
    macro: { flexDirection: "row", alignItems: "center", gap: space.xxs },
    hijos: { borderLeftWidth: 1, borderLeftColor: c.line, paddingLeft: space.md, gap: space.xs },
    acciones: { flexDirection: "row", gap: space.sm, marginTop: space.xs }
  });
}

// Botón redondo de Hoy y sus hojas (diseño de Figma).
export function estilosBoton(c: Colores) {
  return StyleSheet.create({
    velo: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: c.bg, opacity: 0.85 },
    zona: { position: "absolute", right: space.page, bottom: space.page, alignItems: "flex-end", gap: space.md },
    opciones: { alignItems: "flex-end", gap: space.md, paddingRight: space.sm },
    opcion: { flexDirection: "row", alignItems: "center", gap: space.md },
    opcionTexto: { color: c.ink, fontSize: font.size.caption, fontWeight: font.weight.medium },
    opcionIcono: {
      width: size.pill, height: size.pill, borderRadius: radius.pill, backgroundColor: c.card,
      alignItems: "center", justifyContent: "center"
    },
    principal: {
      width: size.fab, height: size.fab, borderRadius: radius.pill, backgroundColor: c.accent,
      alignItems: "center", justifyContent: "center"
    },
    presionado: { opacity: 0.85 },
    hoja: { flex: 1, padding: space.page, width: "100%", maxWidth: size.maxWidth, alignSelf: "center" },
    cabecera: { flexDirection: "row", alignItems: "center", gap: space.md, marginBottom: space.xl },
    titulo: { flex: 1, color: c.ink, fontSize: font.size.title, fontWeight: font.weight.medium },
    cerrar: { padding: space.md, borderRadius: radius.pill }
  });
}
