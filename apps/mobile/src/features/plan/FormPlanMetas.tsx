// Crear o editar un plan de metas: metas fijas (como la pauta) o mantención − déficit.
// Valida Core.validarPlan vía el store. Si el plan está en uso, lo nuevo cuenta desde hoy.
import { useMemo, useState } from "react";
import { Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import * as Core from "@nutreina/core";
import type { Perfil, Plan } from "@nutreina/core";
import { useTema } from "../../tema";
import { fmt, numero } from "../../lib/formato";
import { useEspacioBarra } from "../navegacion";
import { estilosPlanes } from "./estilosPlanes";
import { usePlanes } from "./usePlanes";

const txt = (n: number | undefined) => (n == null ? "" : String(n).replace(".", ","));
const valor = (s: string) => (s.trim() === "" ? null : numero(s));
const FIJAS = [["metaKcal", "Calorías (kcal)"], ["metaProt", "Proteína (g)"], ["metaCarb", "Carbohidratos (g)"], ["metaGrasa", "Grasa (g)"]] as const;
const CALC = [["deficit", "Déficit (kcal)"], ["actividad", "Factor de actividad"], ["protGkg", "Proteína (g por kg)"]] as const;
type Clave = (typeof FIJAS)[number][0] | (typeof CALC)[number][0];

export function FormPlanMetas() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const p = usePlanes();
  if (p.cargando || !p.planes || !p.perfil) return null;
  const vista = p.planes.find(x => x.plan.id === id);
  return <Formulario key={vista?.plan.id ?? "nuevo"} plan={vista?.plan ?? null} enUso={!!vista?.enUso} perfil={p.perfil} perdido={!!id && !vista} />;
}

function Formulario(props: { plan: Plan | null; enUso: boolean; perfil: Perfil; perdido: boolean }) {
  const t = useTema();
  const e = useMemo(() => estilosPlanes(t.c), [t.c]);
  const espacioBarra = useEspacioBarra();
  const router = useRouter();
  const p = usePlanes();
  const a = props.plan;
  // Un plan nuevo parte con los números del perfil (los de la pauta y los del déficit).
  const base = a ?? Core.planesIniciales(props.perfil).reduce((x, y) => ({ ...x, ...y }), {} as Plan);
  const [nombre, setNombre] = useState(a?.nombre ?? "");
  const [modo, setModo] = useState<"pauta" | "calc">(a?.modo ?? "calc");
  const [v, setV] = useState<Record<Clave, string>>({
    metaKcal: txt(base.metaKcal), metaProt: txt(base.metaProt), metaCarb: txt(base.metaCarb), metaGrasa: txt(base.metaGrasa),
    deficit: txt(base.deficit), actividad: txt(base.actividad), protGkg: txt(base.protGkg)
  });
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const cambiar = (k: Clave) => (s: string) => setV(x => ({ ...x, [k]: s }));
  const campos = () => ({ id: a?.id, nombre, modo, ...Object.fromEntries(Object.entries(v).map(([k, s]) => [k, valor(s)])) });
  const prueba = Core.validarPlan(campos());
  const calculo = modo === "calc" && prueba.ok && prueba.valor ? Core.metasPlan(props.perfil, { id: "", ...prueba.valor }) : null;

  if (props.perdido) return <SafeAreaView style={e.pantalla}><Text style={[e.vacio, e.contenido]}>Ese plan ya no existe.</Text></SafeAreaView>;

  async function guardar() {
    setEnviando(true);
    const r = await p.guardarPlan(campos());
    setEnviando(false);
    if (!r.ok) { setError(r.errores[0] ?? "No se pudo guardar"); return; }
    router.back();
  }

  function borrar() {
    if (!a) return;
    Alert.alert(`¿Borrar "${a.nombre}"?`, "Los días en que lo usaste mantienen sus metas.", [
      { text: "Cancelar", style: "cancel" },
      { text: "Borrar", style: "destructive", onPress: async () => {
        const r = await p.borrarPlan(a.id);
        if (r.ok) router.back(); else setError(r.errores[0] ?? "No se pudo borrar");
      } }
    ]);
  }

  const lista = modo === "calc" ? CALC : FIJAS;
  return (
    <SafeAreaView style={e.pantalla} edges={["left", "right"]}>
      <Stack.Screen options={{ title: a ? "Editar plan" : "Nuevo plan" }} />
      <ScrollView contentContainerStyle={[e.contenido, { paddingBottom: espacioBarra + t.space.page }]} keyboardShouldPersistTaps="handled">
        <View>
          <Text style={e.etiqueta}>Nombre</Text>
          <TextInput style={e.campo} value={nombre} onChangeText={setNombre} placeholder="Ej: Semana de déficit" placeholderTextColor={t.c.muted} maxLength={60} />
        </View>

        <View style={e.segmento}>
          {([["calc", "Con déficit"], ["pauta", "Metas fijas"]] as const).map(([m, etiqueta]) => (
            <Pressable key={m} onPress={() => setModo(m)} style={[e.segBoton, modo === m && e.segOn]} accessibilityRole="button" accessibilityState={{ selected: modo === m }}>
              <Text style={[e.texto, modo === m && e.segOnTexto]}>{etiqueta}</Text>
            </Pressable>
          ))}
        </View>

        <View style={e.rejilla}>
          {lista.map(([k, etiqueta]) => (
            <View key={k} style={e.celda}>
              <Text style={e.etiqueta}>{etiqueta}</Text>
              <TextInput style={e.campo} value={v[k]} onChangeText={cambiar(k)} keyboardType="decimal-pad" />
            </View>
          ))}
        </View>

        {modo === "calc" && (
          <View style={e.calculo}>
            {calculo ? (
              <>
                <Text style={e.texto}>Meta: {fmt(calculo.kcal)} kcal · P {fmt(calculo.prot)} · C {fmt(calculo.carb)} · G {fmt(calculo.grasa)}</Text>
                <Text style={e.nota}>
                  Con tu perfil ({fmt(props.perfil.peso, 1)} kg, {fmt(props.perfil.estatura)} cm, {props.perfil.edad} años): metabolismo basal {fmt(calculo.tmb)} kcal × {fmt(Number(v.actividad.replace(",", ".")), 2)} de actividad = mantención {fmt(calculo.mant)} kcal.
                  Lo que queda después de la proteína se reparte entre carbos y grasa en la misma proporción que la pauta de la nutricionista.
                </Text>
              </>
            ) : <Text style={e.nota}>Completa los números para ver la meta.</Text>}
          </View>
        )}

        {prueba.advertencias.map(w => <Text key={w} style={e.aviso}>{w}</Text>)}
        {props.enUso && <Text style={e.nota}>Es el plan en uso: los cambios cuentan desde hoy; los días anteriores no cambian.</Text>}
        {error && <Text style={e.error}>{error}</Text>}
        <Pressable onPress={guardar} disabled={enviando} style={({ pressed }) => [e.primario, enviando && e.apagado, pressed && e.presionado]} accessibilityRole="button">
          <Text style={e.primarioTexto}>Guardar</Text>
        </Pressable>
        {a && !props.enUso && (
          <Pressable onPress={borrar} style={({ pressed }) => [e.secundario, pressed && e.presionado]} accessibilityRole="button">
            <Text style={e.peligroTexto}>Borrar plan</Text>
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
