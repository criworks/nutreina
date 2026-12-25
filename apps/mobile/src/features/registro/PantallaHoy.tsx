// Hoy: el día anotado. Arriba el encabezado y las métricas; abajo lo registrado.
// Registrar una comida vive ahora en Plan → Registrar comida.
// La app informa, no impide: pasarse de la meta se muestra en color, nunca bloquea.
import { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Core from "@nutreina/core";
import { useTema } from "../../tema";
import { fmt } from "../../lib/formato";
import { useDia } from "./useDia";
import { estilos } from "./estilos";
import { EditarRegistro } from "./EditarRegistro";
import { MetricasDia } from "./MetricasDia";
import { EncabezadoDia } from "./EncabezadoDia";

export function PantallaHoy() {
  const t = useTema();
  const e = useMemo(() => estilos(t.c), [t.c]);
  const dia = useDia();

  const [editando, setEditando] = useState<string | null>(null);
  const [avisoLista, setAvisoLista] = useState<{ texto: string; tipo: "ok" | "warn" } | null>(null);

  // Al cambiar de día se cierra lo que estaba abierto en la lista de ese día.
  function cambiarDia(ir: () => void) { ir(); setEditando(null); setAvisoLista(null); }

  if (dia.error) return <SafeAreaView style={e.pantalla}><Text style={e.vacio}>{dia.error}</Text></SafeAreaView>;
  if (dia.cargando || !dia.metas || !dia.totales || !dia.registros) return <SafeAreaView style={e.pantalla} />;

  return (
    <SafeAreaView style={e.pantalla} edges={["top", "left", "right"]}>
      <ScrollView contentContainerStyle={e.contenido}>
        <EncabezadoDia
          fecha={dia.fecha} esHoy={dia.esHoy} c={t.c}
          onAnterior={() => cambiarDia(() => dia.irA(-1))}
          onSiguiente={() => cambiarDia(() => dia.irA(1))}
          onHoy={() => cambiarDia(dia.irAHoy)}
        />
        <MetricasDia metas={dia.metas} totales={dia.totales} c={t.c} />

        <View style={e.tarjeta}>
          <Text style={e.subtitulo}>{dia.esHoy ? "Lo anotado hoy" : "Lo anotado ese día"}</Text>
          {avisoLista && <Text style={[e.aviso, e.espacioAbajo, { color: avisoLista.tipo === "warn" ? t.c.warn : t.c.accent }]}>{avisoLista.texto}</Text>}
          {dia.registros.length === 0 && <Text style={e.vacio}>Nada registrado este día.</Text>}
          {dia.registros.map((r, i) => {
            const n = Core.nutrientesRegistro(r);
            const editado = (r.corregidos ?? []).length > 0;
            const gramosTexto = r.estado === "crudo" && n ? `${fmt(r.gramos)} g crudo (${fmt(n.g)} g cocido)` : `${fmt(r.gramos)} g`;
            const alimento = r.alimento;
            return (
              <View key={r.id} style={i > 0 && e.separador}>
                <View style={e.registro}>
                  <View style={e.info}>
                    <Text style={[e.texto, e.negrita]}>
                      {alimento?.nombre ?? r.foodId}{editado ? "  " : ""}{editado && <Text style={e.marca}> editado </Text>}
                    </Text>
                    <Text style={e.secundario}>
                      {n ? `${gramosTexto} · ${fmt(n.kcal)} kcal · P ${fmt(n.prot, 1)}` : `${fmt(r.gramos)} g · alimento borrado antes de guardar sus valores`}
                    </Text>
                  </View>
                  <View style={e.botonesRegistro}>
                    {alimento && (
                      <Pressable onPress={() => { setEditando(editando === r.id ? null : r.id); setAvisoLista(null); }} style={e.chico}>
                        <Text style={e.secundario}>Editar</Text>
                      </Pressable>
                    )}
                    <Pressable onPress={() => dia.quitar(r.id)} style={e.chico} accessibilityLabel={`Quitar ${alimento?.nombre ?? ""}`}>
                      <Text style={[e.secundario, { color: t.c.warn }]}>Quitar</Text>
                    </Pressable>
                  </View>
                </View>
                {editando === r.id && alimento && (
                  <EditarRegistro
                    registro={{ ...r, alimento }} e={e} c={t.c}
                    onGuardar={cambios => dia.editar(r.id, cambios)}
                    onCerrar={a => { setEditando(null); setAvisoLista(a ?? null); }}
                  />
                )}
              </View>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}


