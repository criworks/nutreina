// Lo anotado en el día, como en el diseño de Figma: a la izquierda la hora (redondeada
// a la media hora al anotar) y a la derecha los bloques de esa hora, que son alimentos
// sueltos o platos (sus alimentos juntos, con el total arriba). Los registros de antes
// de este cambio no tienen hora y van primero, con "—"; no se les inventa una.
// Tocar un alimento muestra Editar y Quitar (Fase 2: se corrige de a uno).
import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as Core from "@nutreina/core";
import type { BloqueDia, CambiosRegistro, Registro, Resultado, Totales } from "@nutreina/core";
import { size } from "@nutreina/tokens";
import type { Colores } from "../../tema";
import { fmt } from "../../lib/formato";
import { estilosLista, estilosMetricas, type E } from "./estilos";
import { Letra } from "./MetricasDia";
import { EditarRegistro } from "./EditarRegistro";

type L = ReturnType<typeof estilosLista>;
type Aviso = { texto: string; tipo: "ok" | "warn" };

export function ListaDia(p: {
  bloques: BloqueDia[];
  onQuitar: (id: string) => void;
  onEditar: (id: string, cambios: CambiosRegistro) => Promise<Resultado<Registro>>;
  aviso: Aviso | null; onAviso: (a: Aviso | null) => void;
  abierto: string | null; onAbrir: (id: string | null) => void;
  e: E; c: Colores;
}) {
  const l = useMemo(() => estilosLista(p.c), [p.c]);
  const m = useMemo(() => estilosMetricas(p.c), [p.c]);
  const [cerrados, setCerrados] = useState<Set<string>>(new Set());
  const alternarPlato = (id: string) => setCerrados(s => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  const fila = (r: Registro) => (
    <Alimento key={r.id} r={r} abierto={p.abierto === r.id}
      onTocar={() => { p.onAbrir(p.abierto === r.id ? null : r.id); p.onAviso(null); }}
      onQuitar={() => { p.onAbrir(null); p.onQuitar(r.id); }}
      onEditar={cambios => p.onEditar(r.id, cambios)}
      onCerrar={a => { p.onAbrir(null); p.onAviso(a ?? null); }}
      l={l} m={m} e={p.e} c={p.c} />
  );

  return (
    <View style={l.lista}>
      {p.aviso && <Text style={[p.e.aviso, { color: p.aviso.tipo === "warn" ? p.c.warn : p.c.accent }]}>{p.aviso.texto}</Text>}
      {p.bloques.length === 0 && <Text style={p.e.vacio}>Nada registrado este día.</Text>}
      {p.bloques.map(b => (
        <View key={b.hora ?? "sin-hora"} style={l.bloque}>
          <Text style={l.hora} numberOfLines={1} accessibilityLabel={b.hora ? `A las ${horaVisible(b.hora)}` : "Sin hora"}>
            {b.hora ? horaVisible(b.hora) : "—"}
          </Text>
          <View style={l.columna}>
            {b.items.map(it => it.tipo === "alimento" ? (
              <View key={it.registro.id} style={l.tarjeta}>{fila(it.registro)}</View>
            ) : (
              <View key={it.plato.id} style={l.tarjeta}>
                <Pressable onPress={() => alternarPlato(it.plato.id)} style={l.cabezaPlato} accessibilityRole="button"
                  accessibilityState={{ expanded: !cerrados.has(it.plato.id) }}>
                  <View style={l.nombreFila}>
                    <Text style={l.nombre} numberOfLines={1}>{it.plato.nombre}</Text>
                    <Ionicons name={cerrados.has(it.plato.id) ? "chevron-down" : "chevron-up"} size={size.iconSmall} color={p.c.muted} />
                  </View>
                  <Meta gramos={it.registros.reduce((t, r) => t + r.gramos, 0)} n={suma(it.registros)} l={l} m={m} />
                </Pressable>
                {!cerrados.has(it.plato.id) && <View style={l.hijos}>{it.registros.map(fila)}</View>}
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

function Alimento(p: {
  r: Registro; abierto: boolean; onTocar: () => void; onQuitar: () => void;
  onEditar: (cambios: CambiosRegistro) => Promise<Resultado<Registro>>; onCerrar: (a?: Aviso) => void;
  l: L; m: ReturnType<typeof estilosMetricas>; e: E; c: Colores;
}) {
  const { r, l, e, c } = p;
  const [editando, setEditando] = useState(false);
  const n = Core.nutrientesRegistro(r);
  const editado = (r.corregidos ?? []).length > 0;
  const alimento = r.alimento;
  return (
    <View>
      <Pressable onPress={() => { setEditando(false); p.onTocar(); }} style={l.alimento} accessibilityRole="button"
        accessibilityState={{ expanded: p.abierto }} accessibilityHint="Muestra Editar y Quitar">
        <View style={l.nombreFila}>
          <Text style={l.nombre} numberOfLines={1}>{alimento?.nombre ?? r.foodId}</Text>
          {editado && <Text style={e.marca}> editado </Text>}
        </View>
        {n
          ? <Meta gramos={r.gramos} crudo={r.estado === "crudo"} n={n} l={l} m={p.m} />
          : <Text style={l.metaTexto}>{fmt(r.gramos)}g · alimento borrado antes de guardar sus valores</Text>}
      </Pressable>
      {p.abierto && !editando && (
        <View style={l.acciones}>
          {alimento && (
            <Pressable onPress={() => setEditando(true)} style={e.chico}>
              <Text style={e.secundario}>Editar</Text>
            </Pressable>
          )}
          <Pressable onPress={p.onQuitar} style={e.chico} accessibilityLabel={`Quitar ${alimento?.nombre ?? ""}`}>
            <Text style={[e.secundario, { color: c.warn }]}>Quitar</Text>
          </Pressable>
        </View>
      )}
      {p.abierto && editando && alimento && (
        <EditarRegistro registro={{ ...r, alimento }} e={e} c={c} onGuardar={p.onEditar}
          onCerrar={a => { setEditando(false); p.onCerrar(a); }} />
      )}
    </View>
  );
}

// "120g  198kcal  (P) 37,2  (C) 37,2  (G) 37,2", como en el diseño.
function Meta(p: { gramos: number; crudo?: boolean; n: Totales; l: L; m: ReturnType<typeof estilosMetricas> }) {
  const { l } = p;
  return (
    <View style={l.meta}>
      <Text style={l.metaTexto}>{fmt(p.gramos)}g{p.crudo ? " crudo" : ""}</Text>
      <Text style={l.metaTexto}>{fmt(p.n.kcal)}kcal</Text>
      {([["P", p.n.prot], ["C", p.n.carb], ["G", p.n.grasa]] as const).map(([letra, v]) => (
        <View key={letra} style={l.macro}>
          <Letra letra={letra} m={p.m} />
          <Text style={l.metaTexto}>{fmt(v, 1)}</Text>
        </View>
      ))}
    </View>
  );
}

const suma = (rs: Registro[]): Totales => rs.reduce((t, r) => {
  const n = Core.nutrientesRegistro(r);
  return n ? { kcal: t.kcal + n.kcal, prot: t.prot + n.prot, carb: t.carb + n.carb, grasa: t.grasa + n.grasa } : t;
}, { kcal: 0, prot: 0, carb: 0, grasa: 0 });

// "08:30" se muestra "8:30", como en el diseño.
const horaVisible = (h: string) => h.replace(/^0(\d)/, "$1");
