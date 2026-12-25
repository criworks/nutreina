// Crear o editar un plato (Plan → Platos): un nombre y alimentos de tu lista, cada uno con
// sus gramos y si se pesa crudo o cocido. Se ve lo que suma con la misma cuenta que al
// anotarlo (Core.nutrientes) y lo que dejaría en el día de hoy (Core.simularPlato), para
// armarlo antes de comer. Se guarda por Core.validarMenu, vía el store.
// Si quedó un plato a medio armar de la vista anterior (nt_plato), "Nuevo plato" parte con
// esos alimentos y, al guardarlo, el borrador se vacía.
import { useMemo, useState } from "react";
import { Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as Core from "@nutreina/core";
import type { Alimento, Estado, ItemMenu, Metas, MenuGuardado, Simulacion, Totales } from "@nutreina/core";
import { size } from "@nutreina/tokens";
import { useTema, fuente, type Colores } from "../../tema";
import { fmt, numero } from "../../lib/formato";
import { nuevoId } from "../../datos/entorno";
import { useEspacioBarra } from "../navegacion";
import { estilos, type E } from "./estilos";
import { aporte, normalizar, useCatalogo, type AlimentoVista } from "./useCatalogo";

interface Fila { clave: string; foodId: string; gramos: string; estado: Estado; }
const txt = (n: number) => String(n).replace(".", ",");

export function FormPlato() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const cat = useCatalogo();
  if (cat.cargando || !cat.platos || !cat.alimentos || !cat.porId || !cat.metas || !cat.totalesHoy || !cat.borrador) return null;
  const menu = cat.platos.find(x => x.menu.id === id)?.menu ?? null;
  return <Formulario key={menu?.id ?? "nuevo"} menu={menu} perdido={!!id && !menu} alimentos={cat.alimentos} porId={cat.porId}
    metas={cat.metas} totalesHoy={cat.totalesHoy} borrador={id ? [] : cat.borrador} />;
}

function Formulario(p: {
  menu: MenuGuardado | null; perdido: boolean; alimentos: AlimentoVista[]; porId: Map<string, Alimento>;
  metas: Metas; totalesHoy: Totales; borrador: ItemMenu[];
}) {
  const t = useTema();
  const e = useMemo(() => estilos(t.c), [t.c]);
  const espacioBarra = useEspacioBarra();
  const router = useRouter();
  const cat = useCatalogo();
  const m = p.menu;
  const [nombre, setNombre] = useState(m?.nombre ?? "");
  const [desdeBorrador] = useState(() => !m && p.borrador.length > 0);
  const [filas, setFilas] = useState<Fila[]>(() => (m?.items ?? p.borrador).map(it => ({ clave: nuevoId(), foodId: it.foodId, gramos: txt(it.gramos), estado: it.estado })));
  const [eligiendo, setEligiendo] = useState(!m && !desdeBorrador);
  const [busca, setBusca] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const items = filas.map(f => ({ foodId: f.foodId, gramos: numero(f.gramos), estado: f.estado }));
  const total = aporte(items, p.porId);
  const simulacion = Core.simularPlato(p.totalesHoy, p.metas, items.flatMap(it => {
    const a = p.porId.get(it.foodId);
    return a && it.gramos > 0 ? [{ alimento: a, gramos: it.gramos, estado: it.estado }] : [];
  }));
  const q = normalizar(busca);
  const opciones = q ? p.alimentos.filter(x => normalizar(x.alimento.nombre).includes(q)) : p.alimentos;

  if (p.perdido) return <SafeAreaView style={e.pantalla}><Text style={[e.vacio, e.contenido]}>Ese plato ya no existe.</Text></SafeAreaView>;

  const cambiar = (clave: string, cambio: Partial<Fila>) => setFilas(fs => fs.map(f => (f.clave === clave ? { ...f, ...cambio } : f)));
  function agregar(a: Alimento) {
    setFilas(fs => [...fs, { clave: nuevoId(), foodId: a.id, gramos: txt(a.porcion ?? 100), estado: "cocido" }]);
    setError(null);
  }

  async function guardar() {
    setEnviando(true);
    const r = await cat.guardarPlato({ id: m?.id, nombre, items });
    setEnviando(false);
    if (!r.ok) { setError(r.errores[0] ?? "No se pudo guardar"); return; }
    if (desdeBorrador) await cat.vaciarBorrador();
    router.back();
  }

  function borrar() {
    if (!m) return;
    Alert.alert(`¿Borrar "${m.nombre}"?`, "Lo que ya anotaste con este plato se mantiene en tus días.", [
      { text: "Cancelar", style: "cancel" },
      { text: "Borrar", style: "destructive", onPress: async () => { if (await cat.borrarPlato(m.id)) router.back(); else setError("No se pudo borrar"); } }
    ]);
  }

  return (
    <SafeAreaView style={e.pantalla} edges={["left", "right"]}>
      <Stack.Screen options={{ title: m ? "Editar plato" : "Nuevo plato" }} />
      <ScrollView contentContainerStyle={[e.contenido, { paddingBottom: espacioBarra + t.space.page }]} keyboardShouldPersistTaps="handled">
        <View>
          <Text style={e.etiqueta}>Nombre</Text>
          <TextInput style={e.campo} value={nombre} onChangeText={setNombre} placeholder="Ej: Bowl de yogurt" placeholderTextColor={t.c.muted} maxLength={60} />
        </View>

        <View style={e.grupo}>
          <Text style={e.seccion}>Alimentos</Text>
          {desdeBorrador && <Text style={e.nota}>Parte con el plato que tenías a medio armar. Ponle nombre y guárdalo.</Text>}
          {filas.length === 0 && <Text style={e.nota}>Agrega alimentos de tu lista.</Text>}
          {filas.map(f => <FilaItem key={f.clave} f={f} alimento={p.porId.get(f.foodId) ?? null} e={e} muted={t.c.muted} warn={t.c.warn}
            onCambiar={c => cambiar(f.clave, c)} onQuitar={() => setFilas(fs => fs.filter(x => x.clave !== f.clave))} />)}
          {filas.length > 0 && (
            <View style={e.total}>
              <Text style={e.seccion}>Total del plato</Text>
              <View style={e.meta}>
                <Text style={e.metaTexto}>{fmt(total.gramos)} g</Text>
                <Text style={e.metaTexto}>{fmt(total.kcal)} kcal</Text>
                <Text style={e.metaTexto}>P {fmt(total.prot, 1)}</Text>
                <Text style={e.metaTexto}>C {fmt(total.carb, 1)}</Text>
                <Text style={e.metaTexto}>G {fmt(total.grasa, 1)}</Text>
              </View>
              <Text style={[e.metaTexto, e.quedaria]}>
                Si lo comes hoy, te quedarían: <Quedaria r={simulacion.restante} pauta={p.metas.pauta} c={t.c} />
              </Text>
            </View>
          )}
        </View>

        {eligiendo ? (
          <View style={e.grupo}>
            <View style={e.fila2}>
              <TextInput style={[e.busca, { flex: 1 }]} value={busca} onChangeText={setBusca} placeholder="Buscar alimento" placeholderTextColor={t.c.muted}
                autoCorrect={false} accessibilityLabel="Buscar alimento para el plato" />
              <Pressable onPress={() => { setEligiendo(false); setBusca(""); }} style={({ pressed }) => [e.icono, pressed && e.presionado]} accessibilityLabel="Dejar de agregar">
                <Ionicons name="close" size={size.icon} color={t.c.icon} />
              </Pressable>
            </View>
            {opciones.length === 0 && <Text style={e.vacio}>{q ? "No hay nada con ese nombre." : "No hay alimentos. Créalos en Plan → Alimentos."}</Text>}
            {opciones.map(({ alimento: a }) => (
              <Pressable key={a.id} onPress={() => agregar(a)} style={({ pressed }) => [e.opcion, pressed && e.presionado]}
                accessibilityRole="button" accessibilityLabel={`Agregar ${a.nombre}`}>
                <View style={e.filaArriba}>
                  <Text style={e.nombre} numberOfLines={1}>{a.nombre}</Text>
                  <Ionicons name="add" size={size.icon} color={t.c.accent} />
                </View>
                <Text style={e.metaTexto}>100 g: {fmt(a.kcal)} kcal · P {fmt(a.prot, 1)}{filas.some(f => f.foodId === a.id) ? " · ya está en el plato" : ""}</Text>
              </Pressable>
            ))}
          </View>
        ) : (
          <Pressable onPress={() => setEligiendo(true)} style={({ pressed }) => [e.secundario, pressed && e.presionado]} accessibilityRole="button">
            <Ionicons name="add" size={size.icon} color={t.c.ink} />
            <Text style={e.secundarioTexto}>Agregar alimento</Text>
          </Pressable>
        )}

        {error && <Text style={e.error}>{error}</Text>}
        <Pressable onPress={guardar} disabled={enviando} style={({ pressed }) => [e.primario, enviando && e.apagado, pressed && e.presionado]} accessibilityRole="button">
          <Text style={e.primarioTexto}>Guardar plato</Text>
        </Pressable>
        {m && (
          <Pressable onPress={borrar} style={({ pressed }) => [e.secundario, pressed && e.presionado]} accessibilityRole="button">
            <Text style={e.peligroTexto}>Borrar plato</Text>
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function FilaItem(p: { f: Fila; alimento: Alimento | null; onCambiar: (c: Partial<Fila>) => void; onQuitar: () => void; e: E; muted: string; warn: string }) {
  const { f, alimento: a, e } = p;
  const g = numero(f.gramos);
  const n = a && g > 0 ? Core.nutrientes(a, g, f.estado) : null;
  return (
    <View style={e.item}>
      <View style={e.filaArriba}>
        <Text style={e.nombre} numberOfLines={1}>{a?.nombre ?? "Alimento que ya no existe"}</Text>
        <Pressable onPress={p.onQuitar} style={({ pressed }) => [e.icono, pressed && e.presionado]} accessibilityLabel={`Quitar ${a?.nombre ?? "alimento"}`}>
          <Ionicons name="trash-outline" size={size.iconSmall} color={p.warn} />
        </Pressable>
      </View>
      {a ? (
        <>
          <View style={e.fila2}>
            <TextInput style={e.gramos} value={f.gramos} onChangeText={s => p.onCambiar({ gramos: s })} keyboardType="decimal-pad"
              accessibilityLabel={`Gramos de ${a.nombre}`} />
            <Text style={e.texto}>g</Text>
            {/* Crudo solo si el alimento sabe convertir a cocido; si no, se anota cocido. */}
            {a.factorCocido ? (
              <View style={e.segmento}>
                {(["cocido", "crudo"] as const).map(v => (
                  <Pressable key={v} onPress={() => p.onCambiar({ estado: v })} style={[e.segBoton, f.estado === v && e.segOn]}
                    accessibilityRole="button" accessibilityState={{ selected: f.estado === v }}>
                    <Text style={[e.segTexto, f.estado === v && e.segOnTexto]}>{v === "cocido" ? "Cocido" : "Crudo"}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>
          <Text style={e.metaTexto}>
            {n ? `${f.estado === "crudo" ? `${fmt(n.g)} g cocido · ` : ""}${fmt(n.kcal)} kcal · P ${fmt(n.prot, 1)} · C ${fmt(n.carb, 1)} · G ${fmt(n.grasa, 1)}` : "Indica los gramos"}
          </Text>
        </>
      ) : <Text style={[e.metaTexto, { color: p.warn }]}>Se quita al guardar.</Text>}
    </View>
  );
}

// Informa, no impide: dice cuánto falta o cuánto se pasaría, nunca bloquea.
function Quedaria({ r, pauta, c }: { r: Simulacion["restante"]; pauta: boolean; c: Colores }) {
  const partes: [number | null, string][] = [[r.kcal, "kcal"], [r.prot, "g prot"], ...(pauta ? [[r.carb, "g carbos"], [r.grasa, "g grasa"]] as [number | null, string][] : [])];
  return (
    <>
      {partes.filter(([v]) => v != null).map(([v, u], i) => (
        <Text key={u}>
          {i > 0 ? " · " : ""}
          {(v as number) >= 0
            ? <Text style={{ color: c.ink, ...fuente.semibold }}>{fmt(v)} {u}</Text>
            : <Text style={{ color: c.warn, ...fuente.semibold }}>{fmt(-(v as number))} {u} de más</Text>}
        </Text>
      ))}
    </>
  );
}
