// Crear o editar un alimento (Plan → Alimentos). Valores por 100 g, porción habitual (con la
// que entra desde Hoy) y factor crudo→cocido. Valida Core.validarAlimento, vía el store.
// Editar o borrar afecta solo lo que se anote después: lo registrado guardó su copia.
import { useMemo, useState } from "react";
import { Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import type { Alimento } from "@nutreina/core";
import { useTema } from "../../tema";
import { numero } from "../../lib/formato";
import { useEspacioBarra } from "../navegacion";
import { estilos } from "./estilos";
import { useCatalogo } from "./useCatalogo";

const txt = (n: number | undefined) => (n == null ? "" : String(n).replace(".", ","));
const opcional = (s: string) => (s.trim() === "" ? null : numero(s));
const CAMPOS = [["kcal", "Calorías (kcal)"], ["prot", "Proteína (g)"], ["carb", "Carbohidratos (g)"], ["grasa", "Grasa (g)"]] as const;
type Clave = (typeof CAMPOS)[number][0] | "porcion" | "factorCocido";

export function FormAlimento() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const cat = useCatalogo();
  const vista = cat.alimentos?.find(x => x.alimento.id === id);
  if (cat.cargando || !cat.alimentos) return null;
  // La clave hace que el formulario parta de cero si cambia el alimento.
  return <Formulario key={vista?.alimento.id ?? "nuevo"} alimento={vista?.alimento ?? null} enPlatos={vista?.enPlatos ?? 0} perdido={!!id && !vista} />;
}

function Formulario(p: { alimento: Alimento | null; enPlatos: number; perdido: boolean }) {
  const t = useTema();
  const e = useMemo(() => estilos(t.c), [t.c]);
  const espacioBarra = useEspacioBarra();
  const router = useRouter();
  const cat = useCatalogo();
  const a = p.alimento;
  const [nombre, setNombre] = useState(a?.nombre ?? "");
  const [v, setV] = useState<Record<Clave, string>>({
    kcal: txt(a?.kcal), prot: txt(a?.prot), carb: txt(a?.carb), grasa: txt(a?.grasa),
    porcion: txt(a?.porcion), factorCocido: txt(a?.factorCocido)
  });
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const cambiar = (k: Clave) => (s: string) => setV(x => ({ ...x, [k]: s }));

  if (p.perdido) return <SafeAreaView style={e.pantalla}><Text style={[e.vacio, e.contenido]}>Ese alimento ya no existe.</Text></SafeAreaView>;

  async function guardar() {
    if ((Object.values(v) as string[]).some(s => s.trim() !== "" && !isFinite(numero(s)))) { setError("Revisa los números: hay uno que no se entiende"); return; }
    setEnviando(true);
    const r = await cat.guardarAlimento({
      nombre, kcal: opcional(v.kcal), prot: opcional(v.prot), carb: opcional(v.carb), grasa: opcional(v.grasa),
      porcion: opcional(v.porcion), factorCocido: opcional(v.factorCocido)
    }, a?.id);
    setEnviando(false);
    if (!r.ok) { setError(r.errores[0] ?? "No se pudo guardar"); return; }
    router.back();
  }

  function borrar() {
    if (!a) return;
    const platos = p.enPlatos ? ` Está en ${p.enPlatos} ${p.enPlatos === 1 ? "plato" : "platos"}: ahí dejará de contarse.` : "";
    Alert.alert(`¿Borrar "${a.nombre}"?`, `Lo que ya anotaste se mantiene con los valores que tenía.${platos}`, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Borrar", style: "destructive", onPress: async () => {
          if (await cat.borrarAlimento(a.id)) router.back(); else setError("No se pudo borrar");
        }
      }
    ]);
  }

  return (
    <SafeAreaView style={e.pantalla} edges={["left", "right"]}>
      <Stack.Screen options={{ title: a ? "Editar alimento" : "Nuevo alimento" }} />
      <ScrollView contentContainerStyle={[e.contenido, { paddingBottom: espacioBarra + t.space.page }]} keyboardShouldPersistTaps="handled">
        <View>
          <Text style={e.etiqueta}>Nombre</Text>
          <TextInput style={e.campo} value={nombre} onChangeText={setNombre} placeholder="Ej: Pechuga de pollo" placeholderTextColor={t.c.muted} maxLength={60} />
        </View>

        <View style={e.grupo}>
          <Text style={e.seccion}>Por 100 g</Text>
          <View style={e.rejilla}>
            {CAMPOS.map(([k, etiqueta]) => (
              <View key={k} style={e.celda}>
                <Text style={e.etiqueta}>{etiqueta}</Text>
                <TextInput style={e.campo} value={v[k]} onChangeText={cambiar(k)} keyboardType="decimal-pad"
                  placeholder={k === "carb" || k === "grasa" ? "0" : ""} placeholderTextColor={t.c.muted} />
              </View>
            ))}
          </View>
        </View>

        <View style={e.grupo}>
          <View>
            <Text style={e.etiqueta}>Porción habitual (g)</Text>
            <TextInput style={e.campo} value={v.porcion} onChangeText={cambiar("porcion")} keyboardType="decimal-pad" placeholder="100" placeholderTextColor={t.c.muted} />
            <Text style={e.nota}>Con estos gramos entra al anotarlo desde Hoy. Sin porción, 100 g.</Text>
          </View>
          <View>
            <Text style={e.etiqueta}>Factor crudo → cocido (opcional)</Text>
            <TextInput style={e.campo} value={v.factorCocido} onChangeText={cambiar("factorCocido")} keyboardType="decimal-pad" placeholder="Ej: arroz 2,5" placeholderTextColor={t.c.muted} />
            <Text style={e.nota}>Cuántos gramos cocidos salen de 1 g crudo. Permite anotarlo pesado en crudo.</Text>
          </View>
        </View>

        {a && <Text style={e.nota}>Si cambias los valores, lo que ya anotaste queda como estaba; cuenta para lo que anotes desde ahora.</Text>}
        {error && <Text style={e.error}>{error}</Text>}
        <Pressable onPress={guardar} disabled={enviando} style={({ pressed }) => [e.primario, enviando && e.apagado, pressed && e.presionado]} accessibilityRole="button">
          <Text style={e.primarioTexto}>Guardar</Text>
        </Pressable>
        {a && (
          <Pressable onPress={borrar} style={({ pressed }) => [e.secundario, pressed && e.presionado]} accessibilityRole="button">
            <Text style={e.peligroTexto}>Borrar alimento</Text>
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
