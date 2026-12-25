// Plan → Platos: platos armados con tus alimentos, para anotarlos desde Hoy de un toque.
// Son los menús de siempre (nt_menus): alimento, gramos y estado, sin nutrientes guardados.
import { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { size } from "@nutreina/tokens";
import { useTema } from "../../tema";
import { fmt } from "../../lib/formato";
import { useEspacioBarra } from "../navegacion";
import { estilos } from "./estilos";
import { normalizar, useCatalogo } from "./useCatalogo";

export function PantallaPlatos() {
  const t = useTema();
  const e = useMemo(() => estilos(t.c), [t.c]);
  const espacioBarra = useEspacioBarra();
  const router = useRouter();
  const cat = useCatalogo();
  const [busca, setBusca] = useState("");

  if (cat.error) return <SafeAreaView style={e.pantalla}><Text style={e.vacio}>{cat.error}</Text></SafeAreaView>;
  if (!cat.platos) return <SafeAreaView style={e.pantalla} />;
  const q = normalizar(busca);
  const lista = q ? cat.platos.filter(x => normalizar(x.menu.nombre).includes(q)) : cat.platos;

  return (
    <SafeAreaView style={e.pantalla} edges={["left", "right"]}>
      <ScrollView contentContainerStyle={[e.contenido, { paddingBottom: espacioBarra + t.space.page }]} keyboardShouldPersistTaps="handled">
        <Pressable onPress={() => router.push("/plan/plato")} style={({ pressed }) => [e.primario, pressed && e.presionado]} accessibilityRole="button">
          <Text style={e.primarioTexto}>Nuevo plato</Text>
        </Pressable>
        {cat.platos.length > 0 && (
          <TextInput style={e.busca} value={busca} onChangeText={setBusca} placeholder="Buscar" placeholderTextColor={t.c.muted}
            autoCorrect={false} accessibilityLabel="Buscar plato" />
        )}
        <View style={e.lista}>
          {lista.length === 0 && <Text style={e.vacio}>{q ? "No hay nada con ese nombre." : "Todavía no hay platos. Arma uno con tus alimentos."}</Text>}
          {lista.map(p => (
            <Pressable key={p.menu.id} onPress={() => router.push({ pathname: "/plan/plato", params: { id: p.menu.id } })}
              style={({ pressed }) => [e.fila, pressed && e.presionado]} accessibilityRole="button" accessibilityLabel={`Editar ${p.menu.nombre}`}>
              <View style={e.filaArriba}>
                <Text style={e.nombre} numberOfLines={1}>{p.menu.nombre}</Text>
                <Ionicons name="chevron-forward" size={size.iconSmall} color={t.c.muted} />
              </View>
              <View style={e.meta}>
                <Text style={e.metaTexto}>{p.menu.items.length - p.faltan} {p.menu.items.length - p.faltan === 1 ? "alimento" : "alimentos"}</Text>
                <Text style={e.metaTexto}>{fmt(p.gramos)} g</Text>
                <Text style={e.metaTexto}>{fmt(p.kcal)} kcal</Text>
                <Text style={e.metaTexto}>P {fmt(p.prot, 1)}</Text>
                <Text style={e.metaTexto}>C {fmt(p.carb, 1)}</Text>
                <Text style={e.metaTexto}>G {fmt(p.grasa, 1)}</Text>
                {p.faltan ? <Text style={[e.metaTexto, { color: t.c.warn }]}>· {p.faltan} ya no existe</Text> : null}
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
