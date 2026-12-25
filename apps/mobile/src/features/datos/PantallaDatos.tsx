// Datos: traer el respaldo de la web al teléfono y sacar uno desde el teléfono.
// Mismo formato JSON que Datos → Exportar / Importar en la web.
import { useMemo, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useEspacioBarra } from "../navegacion";
import { font, radius, size, space } from "@nutreina/tokens";
import type { DatosApp } from "@nutreina/core";
import { useTema, type Colores, fuente } from "../../tema";
import { reemplazarConRespaldo, useDatos } from "../../datos/store";
import { fmt } from "../../lib/formato";
import { compartirRespaldo, elegirRespaldo } from "./respaldo";

const resumen = (d: Pick<DatosApp, "foods" | "log">) =>
  `${fmt(d.foods.length)} alimentos · ${fmt(d.log.length)} registros · ${fmt(new Set(d.log.map(r => r.fecha)).size)} días con datos`;

export function PantallaDatos() {
  const t = useTema();
  const espacioBarra = useEspacioBarra();
  const e = useMemo(() => estilos(t.c), [t.c]);
  const { datos } = useDatos();
  const [aviso, setAviso] = useState<{ texto: string; tipo: "ok" | "warn" } | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function importar() {
    setAviso(null);
    let r;
    try { r = await elegirRespaldo(); } catch { setAviso({ texto: "No se pudo abrir el archivo", tipo: "warn" }); return; }
    if (!r) return;
    if (!r.ok || !r.valor) { setAviso({ texto: r.errores[0] ?? "Archivo no válido", tipo: "warn" }); return; }
    const valor = r.valor, advertencia = r.advertencias[0];
    Alert.alert(
      "¿Reemplazar los datos del teléfono?",
      `El archivo trae ${resumen(valor)}. Lo que hay ahora en el teléfono se reemplaza.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Reemplazar", style: "destructive", onPress: async () => {
            const ok = await reemplazarConRespaldo(valor);
            setAviso(ok ? { texto: advertencia ?? "Datos importados", tipo: advertencia ? "warn" : "ok" }
                        : { texto: "No se pudo guardar en el teléfono", tipo: "warn" });
          }
        }
      ]
    );
  }

  async function exportar() {
    setAviso(null); setOcupado(true);
    try {
      const error = await compartirRespaldo();
      if (error) setAviso({ texto: error, tipo: "warn" });
    } catch {
      setAviso({ texto: "No se pudo exportar", tipo: "warn" });
    } finally { setOcupado(false); }
  }

  return (
    <SafeAreaView style={e.pantalla} edges={["left", "right"]}>
      <ScrollView contentContainerStyle={[e.contenido, { paddingBottom: espacioBarra + space.page }]}>
        <Text style={e.secundario}>Todo se guarda solo en este teléfono.</Text>

        <View style={e.tarjeta}>
          <Text style={e.subtitulo}>Respaldo</Text>
          <Text style={e.texto}>
            Es el mismo archivo JSON de la web (Datos → Exportar). Úsalo para traer tu historial al
            teléfono o para guardar una copia de lo que anotas acá.
          </Text>
          {datos && <Text style={[e.secundario, e.espacio]}>En el teléfono: {resumen(datos)}</Text>}

          <Pressable onPress={importar} style={({ pressed }) => [e.primario, pressed && e.presionado]}>
            <Text style={e.primarioTexto}>Importar respaldo</Text>
          </Pressable>
          <Pressable onPress={exportar} disabled={ocupado} style={({ pressed }) => [e.secundarioBoton, pressed && e.presionado]}>
            <Text style={e.texto}>{ocupado ? "Preparando…" : "Exportar respaldo"}</Text>
          </Pressable>
          {aviso && <Text style={[e.aviso, { color: aviso.tipo === "warn" ? t.c.warn : t.c.accent }]}>{aviso.texto}</Text>}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function estilos(c: Colores) {
  const texto = { color: c.ink, ...fuente.regular, fontSize: font.size.body, lineHeight: font.size.body * font.lineHeight };
  return StyleSheet.create({
    pantalla: { flex: 1, backgroundColor: c.bg },
    contenido: { padding: space.page, width: "100%", maxWidth: size.maxWidth, alignSelf: "center" },
    titulo: { color: c.ink, fontSize: font.size.title, ...fuente.bold },
    subtitulo: { color: c.ink, fontSize: font.size.body, ...fuente.bold, marginBottom: space.lg },
    texto,
    secundario: { color: c.muted, ...fuente.regular, fontSize: font.size.small },
    espacio: { marginTop: space.lg },
    tarjeta: { backgroundColor: c.card, borderColor: c.line, borderWidth: 1, borderRadius: radius.card, padding: space.xxl, marginTop: space.xl },
    primario: {
      backgroundColor: c.accent, borderRadius: radius.control, minHeight: size.control,
      alignItems: "center", justifyContent: "center", marginTop: space.xl
    },
    primarioTexto: { color: c.accentInk, fontSize: font.size.body, ...fuente.semibold },
    secundarioBoton: {
      borderColor: c.line, borderWidth: 1, borderRadius: radius.control, minHeight: size.control,
      alignItems: "center", justifyContent: "center", marginTop: space.md
    },
    presionado: { opacity: 0.85 },
    aviso: { ...fuente.regular, fontSize: font.size.small, marginTop: space.md, textAlign: "center" }
  });
}
