// Hoy: el día anotado. Arriba el encabezado y las métricas; abajo lo registrado.
// Se anota con el botón redondo (alimentos o platos ya creados); el formulario completo
// (buscar, armar el plato, menús) está en Plan → Registrar comida.
// La app informa, no impide: pasarse de la meta se muestra en color, nunca bloquea.
import { useMemo, useState } from "react";
import { ScrollView, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useEspacioBarra } from "../navegacion";
import { useTema } from "../../tema";
import { useDia } from "./useDia";
import { estilos } from "./estilos";
import { ListaDia } from "./ListaDia";
import { BotonAnotar } from "./BotonAnotar";
import { MetricasDia } from "./MetricasDia";
import { EncabezadoDia } from "./EncabezadoDia";

export function PantallaHoy() {
  const t = useTema();
  const espacioBarra = useEspacioBarra();
  const e = useMemo(() => estilos(t.c), [t.c]);
  const dia = useDia();

  const [abierto, setAbierto] = useState<string | null>(null);
  const [avisoLista, setAvisoLista] = useState<{ texto: string; tipo: "ok" | "warn" } | null>(null);

  // Al cambiar de día se cierra lo que estaba abierto en la lista de ese día.
  function cambiarDia(ir: () => void) { ir(); setAbierto(null); setAvisoLista(null); }

  if (dia.error) return <SafeAreaView style={e.pantalla}><Text style={e.vacio}>{dia.error}</Text></SafeAreaView>;
  if (dia.cargando || !dia.metas || !dia.totales || !dia.bloques || !dia.menus) return <SafeAreaView style={e.pantalla} />;

  return (
    <SafeAreaView style={e.pantalla} edges={["top", "left", "right"]}>
      <ScrollView contentContainerStyle={[e.contenido, { paddingBottom: espacioBarra + t.space.page }]}>
        <EncabezadoDia
          fecha={dia.fecha} esHoy={dia.esHoy} c={t.c}
          onAnterior={() => cambiarDia(() => dia.irA(-1))}
          onSiguiente={() => cambiarDia(() => dia.irA(1))}
          onHoy={() => cambiarDia(dia.irAHoy)}
        />
        <MetricasDia metas={dia.metas} totales={dia.totales} c={t.c} />

        <ListaDia
          bloques={dia.bloques} onQuitar={id => void dia.quitar(id)} onEditar={dia.editar}
          aviso={avisoLista} onAviso={setAvisoLista} abierto={abierto} onAbrir={setAbierto}
          e={e} c={t.c}
        />
      </ScrollView>
      <BotonAnotar alimentos={dia.alimentos} menus={dia.menus ?? []} onAnotarAlimentos={dia.anotarAlimentos} onAnotarMenus={dia.anotarMenus}
        onAviso={a => { setAbierto(null); setAvisoLista(a); }} c={t.c} />
    </SafeAreaView>
  );
}


