// Plan → Planes: elegir con qué metas se cuenta el día. Cambiar de plan cuenta desde hoy;
// los días anteriores mantienen las metas que tenían. La app informa, no impide.
import { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { size } from "@nutreina/tokens";
import { useTema } from "../../tema";
import { fmt } from "../../lib/formato";
import { useEspacioBarra } from "../navegacion";
import { estilosPlanes } from "./estilosPlanes";
import { resumenMetas, usePlanes } from "./usePlanes";

export function PantallaPlanes() {
  const t = useTema();
  const e = useMemo(() => estilosPlanes(t.c), [t.c]);
  const espacioBarra = useEspacioBarra();
  const router = useRouter();
  const p = usePlanes();
  const [error, setError] = useState<string | null>(null);

  if (p.error) return <SafeAreaView style={e.pantalla}><Text style={[e.vacio, e.contenido]}>{p.error}</Text></SafeAreaView>;
  if (!p.planes) return <SafeAreaView style={e.pantalla} />;

  async function usar(id: string) {
    const r = await p.usarPlan(id);
    setError(r.ok ? null : r.errores[0] ?? "No se pudo cambiar el plan");
  }

  return (
    <SafeAreaView style={e.pantalla} edges={["left", "right"]}>
      <ScrollView contentContainerStyle={[e.contenido, { paddingBottom: espacioBarra + t.space.page }]}>
        <Text style={e.nota}>El plan en uso pone las metas de Hoy. Cambiarlo cuenta desde hoy: los días anteriores quedan con las metas que tenían.</Text>
        {error && <Text style={e.error}>{error}</Text>}
        <View style={e.lista}>
          {p.planes.map(({ plan, metas, enUso }) => (
            <Pressable key={plan.id} onPress={() => router.push({ pathname: "/plan/plan-metas", params: { id: plan.id } })}
              style={({ pressed }) => [e.fila, enUso && e.filaEnUso, pressed && e.presionado]}
              accessibilityRole="button" accessibilityLabel={`Editar ${plan.nombre}`}>
              <View style={e.filaArriba}>
                <Text style={e.nombre} numberOfLines={2}>{plan.nombre}</Text>
                {enUso && <Text style={e.enUso}>En uso</Text>}
                <Ionicons name="chevron-forward" size={size.iconSmall} color={t.c.muted} />
              </View>
              <Text style={e.metaTexto}>{resumenMetas(metas, n => fmt(n))}</Text>
              <Text style={e.metaTexto}>
                {plan.modo === "calc" ? `Mantención ${fmt(metas.mant)} kcal − ${fmt(plan.deficit ?? 0)} de déficit · ${fmt(plan.protGkg ?? 0, 1)} g proteína por kg` : "Metas fijas"}
              </Text>
              {!enUso && (
                <Pressable onPress={() => usar(plan.id)} style={({ pressed }) => [e.usar, pressed && e.presionado]}
                  accessibilityRole="button" accessibilityLabel={`Usar ${plan.nombre}`}>
                  <Text style={e.usarTexto}>Usar este plan</Text>
                </Pressable>
              )}
            </Pressable>
          ))}
        </View>
        <Pressable onPress={() => router.push("/plan/plan-metas")} style={({ pressed }) => [e.secundario, pressed && e.presionado]} accessibilityRole="button">
          <Text style={e.texto}>Nuevo plan</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
