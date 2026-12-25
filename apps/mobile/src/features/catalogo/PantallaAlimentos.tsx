// Plan → Alimentos: los alimentos con los que después se anota desde Hoy y se arman los
// platos. Se crean, se editan y se borran acá. Lo ya anotado no cambia (Fase 2).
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

export function PantallaAlimentos() {
  const t = useTema();
  const e = useMemo(() => estilos(t.c), [t.c]);
  const espacioBarra = useEspacioBarra();
  const router = useRouter();
  const cat = useCatalogo();
  const [busca, setBusca] = useState("");

  if (cat.error) return <SafeAreaView style={e.pantalla}><Text style={e.vacio}>{cat.error}</Text></SafeAreaView>;
  if (!cat.alimentos) return <SafeAreaView style={e.pantalla} />;
  const q = normalizar(busca);
  const lista = q ? cat.alimentos.filter(x => normalizar(x.alimento.nombre).includes(q)) : cat.alimentos;

  return (
    <SafeAreaView style={e.pantalla} edges={["left", "right"]}>
      <ScrollView contentContainerStyle={[e.contenido, { paddingBottom: espacioBarra + t.space.page }]} keyboardShouldPersistTaps="handled">
        <Pressable onPress={() => router.push("/plan/alimento")} style={({ pressed }) => [e.primario, pressed && e.presionado]} accessibilityRole="button">
          <Text style={e.primarioTexto}>Nuevo alimento</Text>
        </Pressable>
        <TextInput style={e.busca} value={busca} onChangeText={setBusca} placeholder="Buscar" placeholderTextColor={t.c.muted}
          autoCorrect={false} accessibilityLabel="Buscar alimento" />
        <View style={e.lista}>
          {lista.length === 0 && <Text style={e.vacio}>{q ? "No hay nada con ese nombre." : "No hay alimentos todavía."}</Text>}
          {lista.map(({ alimento: a, enPlatos }) => (
            <Pressable key={a.id} onPress={() => router.push({ pathname: "/plan/alimento", params: { id: a.id } })}
              style={({ pressed }) => [e.fila, pressed && e.presionado]} accessibilityRole="button" accessibilityLabel={`Editar ${a.nombre}`}>
              <View style={e.filaArriba}>
                <Text style={e.nombre} numberOfLines={1}>{a.nombre}</Text>
                <Ionicons name="chevron-forward" size={size.iconSmall} color={t.c.muted} />
              </View>
              <View style={e.meta}>
                <Text style={e.metaTexto}>100 g: {fmt(a.kcal)} kcal</Text>
                <Text style={e.metaTexto}>P {fmt(a.prot, 1)}</Text>
                <Text style={e.metaTexto}>C {fmt(a.carb ?? 0, 1)}</Text>
                <Text style={e.metaTexto}>G {fmt(a.grasa ?? 0, 1)}</Text>
                {a.porcion ? <Text style={e.metaTexto}>· porción {fmt(a.porcion)} g</Text> : null}
                {a.factorCocido ? <Text style={e.metaTexto}>· crudo ×{fmt(a.factorCocido, 2)}</Text> : null}
                {enPlatos ? <Text style={e.metaTexto}>· en {enPlatos} {enPlatos === 1 ? "plato" : "platos"}</Text> : null}
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
