// Pantalla de menú: un título y una lista de opciones que llevan a otra pantalla.
// La usan Plan y Nut, que abren primero como navegación.
import { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, type Href } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { font, radius, size, space } from "@nutreina/tokens";
import { useTema, type Colores, fuente } from "../../tema";
import { useEspacioBarra } from "./BarraPestanas";

export interface Opcion { titulo: string; detalle: string; href: Href; }

export function ListaOpciones({ titulo, opciones }: { titulo: string; opciones: Opcion[] }) {
  const { c } = useTema();
  const e = useMemo(() => estilos(c), [c]);
  const router = useRouter();
  const espacioBarra = useEspacioBarra();
  return (
    <SafeAreaView style={e.pantalla} edges={["top", "left", "right"]}>
      <ScrollView contentContainerStyle={[e.contenido, { paddingBottom: espacioBarra + space.page }]}>
        <Text style={e.titulo} accessibilityRole="header">{titulo}</Text>
        <View style={e.lista}>
          {opciones.map((o, i) => (
            <Pressable key={o.titulo} onPress={() => router.push(o.href)}
              style={({ pressed }) => [e.opcion, i > 0 && e.separador, pressed && e.presionado]} accessibilityRole="button">
              <View style={e.textos}>
                <Text style={e.opcionTitulo}>{o.titulo}</Text>
                <Text style={e.detalle}>{o.detalle}</Text>
              </View>
              <Ionicons name="chevron-forward" size={size.icon} color={c.muted} />
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function estilos(c: Colores) {
  return StyleSheet.create({
    pantalla: { flex: 1, backgroundColor: c.bg },
    contenido: { padding: space.page, width: "100%", maxWidth: size.maxWidth, alignSelf: "center" },
    titulo: { color: c.ink, fontSize: font.size.title, ...fuente.medium, paddingTop: space.md },
    lista: { backgroundColor: c.card, borderColor: c.line, borderWidth: 1, borderRadius: radius.card, marginTop: space.xl },
    opcion: { flexDirection: "row", alignItems: "center", gap: space.lg, minHeight: size.control, paddingVertical: space.xl, paddingHorizontal: space.xxl },
    separador: { borderTopColor: c.line, borderTopWidth: 1 },
    presionado: { opacity: 0.6 },
    textos: { flex: 1, gap: space.xxs },
    opcionTitulo: { color: c.ink, fontSize: font.size.body, ...fuente.semibold },
    detalle: { color: c.muted, ...fuente.regular, fontSize: font.size.small }
  });
}
