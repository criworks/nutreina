// Plan: el InBody y la pauta de la nutricionista, y el registro de peso.
// La pauta manda sobre cualquier cálculo de la app: acá se muestra tal cual la entregó.
// El peso informa cuánto se lleva y cuánto falta; nunca reta.
import { useMemo, useState, type ReactNode } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useEspacioBarra } from "../navegacion";
import type { IndicadorInBody, Metas, PlanNutricionista, TiempoComida } from "@nutreina/core";
import { useTema, type Colores, fuente } from "../../tema";
import { fmt, numero } from "../../lib/formato";
import { fechaConAnio, fechaLarga } from "../../lib/fechas";
import { correrFecha, hoyISO } from "../../datos/entorno";
import { usePlan } from "./usePlan";
import { estilos, type E } from "./estilos";

type Aviso = { texto: string; tipo: "ok" | "warn" } | null;

export function PantallaPlan() {
  const t = useTema();
  const espacioBarra = useEspacioBarra();
  const e = useMemo(() => estilos(t.c), [t.c]);
  const p = usePlan();
  const hoy = hoyISO();
  const [fecha, setFecha] = useState(hoy);
  const [kgTxt, setKgTxt] = useState("");
  const [aviso, setAviso] = useState<Aviso>(null);

  async function guardar() {
    const r = await p.anotarPeso({ fecha, kg: kgTxt.trim() === "" ? NaN : numero(kgTxt) });
    if (!r.ok) { setAviso({ texto: r.errores[0] ?? "No se pudo guardar", tipo: "warn" }); return; }
    setAviso({ texto: "Peso guardado", tipo: "ok" });
    setKgTxt("");
  }

  async function quitar(id: string) {
    const ok = await p.quitarPeso(id);
    setAviso(ok ? { texto: "Peso borrado", tipo: "ok" } : { texto: "No se pudo borrar", tipo: "warn" });
  }

  if (p.error) return <SafeAreaView style={e.pantalla}><Text style={e.vacio}>{p.error}</Text></SafeAreaView>;
  const ib = p.plan.inbody, pr = p.progreso;

  return (
    <SafeAreaView style={e.pantalla} edges={["left", "right"]}>
      <ScrollView contentContainerStyle={[e.contenido, { paddingBottom: espacioBarra + t.space.page }]} keyboardShouldPersistTaps="handled">

        <View style={e.tarjeta}>
          <View style={e.filaEntre}>
            <Text style={[e.subtitulo, { marginBottom: 0 }]}>Mi InBody</Text>
            <Text style={e.secundario}>{fechaConAnio(ib.fecha)}</Text>
          </View>
          <View style={[e.kpis, { marginTop: t.space.md }]}>
            <Kpi valor={fmt(ib.peso, 1)} etiqueta="peso kg" e={e} />
            <Kpi valor={`${fmt(ib.grasaPct, 1)}%`} etiqueta={`grasa (${fmt(ib.grasaKg, 1)} kg)`} e={e} />
            <Kpi valor={fmt(ib.musculo, 1)} etiqueta="músculo kg" e={e} />
          </View>
          <Dato nombre="Peso objetivo" e={e}>
            <Text style={e.texto}>{fmt(ib.objetivo, 1)} kg</Text>
          </Dato>
          <Text style={[e.secundario, { textAlign: "right", marginBottom: t.space.xs }]}>{ib.objetivoNota}</Text>
          <Dato nombre="IMC" e={e}><Text style={e.texto}>{fmt(ib.imc, 1)}</Text></Dato>
          <Dato nombre="Grasa visceral" e={e}><Indicador i={ib.visceral} dec={0} e={e} c={t.c} /></Dato>
          <Dato nombre="Relación cintura-cadera" e={e}><Indicador i={ib.cinturaCadera} dec={2} e={e} c={t.c} /></Dato>
          <Dato nombre="Grasa en el tronco" e={e}>
            <Text style={e.texto}>{fmt(ib.troncoKg, 1)} kg</Text>
            <Text style={[e.marca, { color: t.c.warn }]}>{ib.troncoPct}%</Text>
          </Dato>
          <Dato nombre="Tasa metabólica basal" e={e}><Text style={e.texto}>{fmt(ib.tmb)} kcal</Text></Dato>
          <Dato nombre="Puntaje InBody" e={e}><Text style={e.texto}>{ib.puntaje} / 100</Text></Dato>
        </View>

        <View style={e.tarjeta}>
          <Text style={e.subtitulo}>Mi peso</Text>
          {pr && (
            <View style={{ marginBottom: t.space.lg }}>
              <View style={e.filaEntre}>
                <Text style={e.secundario}>Actual</Text>
                <Text style={e.texto}>
                  <Text style={fuente.bold}>{fmt(pr.actual.kg, 1)}</Text>
                  <Text style={e.secundario}> → meta {fmt(ib.objetivo, 1)} kg</Text>
                </Text>
              </View>
              <View style={e.pista}><View style={[e.relleno, { width: `${pr.pct}%` }]} /></View>
              <Text style={e.secundario}>
                {pr.bajado > 0 && <>Llevas <Text style={[{ color: t.c.ink }, fuente.bold]}>−{fmt(pr.bajado, 1)} kg</Text> desde el InBody · </>}
                {pr.falta > 0 ? `faltan ${fmt(pr.falta, 1)} kg` : "¡Meta alcanzada!"}
              </Text>
            </View>
          )}
          <Text style={e.etiqueta}>Fecha</Text>
          <View style={e.barraFecha}>
            <Pressable style={e.flecha} onPress={() => setFecha(f => correrFecha(f, -1))} accessibilityLabel="Día anterior">
              <Text style={e.texto}>‹</Text>
            </Pressable>
            <Text style={e.fechaTexto}>{fecha === hoy ? "Hoy" : fechaLarga(fecha)}</Text>
            <Pressable style={e.flecha} disabled={fecha >= hoy} onPress={() => setFecha(f => correrFecha(f, 1))} accessibilityLabel="Día siguiente">
              <Text style={[e.texto, fecha >= hoy && { color: t.c.line }]}>›</Text>
            </Pressable>
          </View>
          <Text style={e.etiqueta}>Peso kg</Text>
          <TextInput
            style={e.campo} value={kgTxt} onChangeText={setKgTxt} keyboardType="decimal-pad"
            placeholder="73,2" placeholderTextColor={t.c.muted} accessibilityLabel="Peso en kilos"
          />
          <Pressable style={({ pressed }) => [e.primario, pressed && e.presionado]} onPress={guardar}>
            <Text style={e.primarioTexto}>Guardar peso</Text>
          </Pressable>
          {aviso && <Text style={[e.aviso, { color: aviso.tipo === "warn" ? t.c.warn : t.c.accent }]}>{aviso.texto}</Text>}
          <View style={{ marginTop: t.space.lg }}>
            {p.pesos.length === 0 && <Text style={e.vacio}>Todavía no hay pesos anotados</Text>}
            {p.pesos.map(w => (
              <View key={w.id} style={e.registro}>
                <View style={e.info}>
                  <Text style={e.texto}>
                    <Text style={e.negrita}>{fmt(w.kg, 1)} kg</Text>
                    {w.nota ? <Text style={[e.marca, { color: t.c.muted }]}> {w.nota} </Text> : null}
                  </Text>
                  <Text style={e.secundario}>{fechaConAnio(w.fecha)}</Text>
                </View>
                <Pressable style={e.chico} onPress={() => quitar(w.id)} accessibilityLabel={`Borrar peso del ${fechaConAnio(w.fecha)}`}>
                  <Text style={[e.secundario, { color: t.c.warn }]}>Borrar</Text>
                </Pressable>
              </View>
            ))}
          </View>
          <Text style={e.nota}>Pésate una vez por semana, a la misma hora y en ayunas.</Text>
        </View>

        <Pauta plan={p.plan} metas={p.metas} e={e} />
      </ScrollView>
    </SafeAreaView>
  );
}

function Kpi({ valor, etiqueta, e }: { valor: string; etiqueta: string; e: E }) {
  return (
    <View style={e.kpi}>
      <Text style={e.kpiValor}>{valor}</Text>
      <Text style={e.kpiEtiqueta}>{etiqueta}</Text>
    </View>
  );
}

function Dato({ nombre, children, e }: { nombre: string; children: ReactNode; e: E }) {
  return (
    <View style={e.dato}>
      <Text style={[e.secundario, { flexShrink: 1 }]}>{nombre}</Text>
      <View style={e.datoValor}>{children}</View>
    </View>
  );
}

function Indicador({ i, dec, e, c }: { i: IndicadorInBody; dec: number; e: E; c: Colores }) {
  return (
    <>
      <Text style={e.texto}>{fmt(i.valor, dec)}</Text>
      <Text style={[e.marca, { color: i.alto ? c.warn : c.accent }]}>{i.ref}</Text>
    </>
  );
}

// Las metas son las del plan "Pauta de la nutricionista", aunque esté en uso otro plan.
function Pauta({ plan, metas, e }: { plan: PlanNutricionista; metas: Metas | null; e: E }) {
  const [abierta, setAbierta] = useState<string | null>(null);
  return (
    <View style={e.tarjeta}>
      <Text style={e.subtitulo}>Pauta de mi nutricionista</Text>
      {metas && (
        <View style={e.kpis}>
          <Kpi valor={fmt(metas.kcal)} etiqueta="kcal" e={e} />
          <Kpi valor={fmt(metas.prot)} etiqueta="proteína g" e={e} />
          <Kpi valor={metas.carb == null ? "—" : fmt(metas.carb)} etiqueta="carbos g" e={e} />
          <Kpi valor={metas.grasa == null ? "—" : fmt(metas.grasa)} etiqueta="grasa g" e={e} />
        </View>
      )}
      <Text style={e.notaPauta}>{plan.nota}</Text>
      {plan.comidas.map(m => (
        <Comida key={m.titulo} m={m} abierta={abierta === m.titulo} onToggle={() => setAbierta(a => (a === m.titulo ? null : m.titulo))} e={e} />
      ))}
    </View>
  );
}

function Comida({ m, abierta, onToggle, e }: { m: TiempoComida; abierta: boolean; onToggle: () => void; e: E }) {
  // Si todas las opciones traen "Nombre: ...", el nombre va en negrita (como en la web).
  const conNombre = m.opciones.every(o => /^[^:]{1,45}:\s/.test(o));
  return (
    <View style={e.comida}>
      <Pressable style={e.comidaTitulo} onPress={onToggle} accessibilityRole="button" accessibilityState={{ expanded: abierta }}>
        <Text style={[e.texto, e.negrita, { flexShrink: 1 }]}>{m.titulo}</Text>
        <Text style={e.secundario}>{m.elegir ? `elige 1 de ${m.opciones.length}` : ""} {abierta ? "▴" : "▾"}</Text>
      </Pressable>
      {abierta && (
        <View>
          {m.opciones.map((o, i) => {
            const corte = conNombre ? o.indexOf(":") + 1 : 0;
            return (
              <View key={i} style={e.opcionFila}>
                <Text style={e.opcionMarca}>{m.numerada ? `${i + 1}.` : "•"}</Text>
                <Text style={e.opcionTexto}>
                  {corte > 0 && <Text style={e.negrita}>{o.slice(0, corte)}</Text>}
                  {o.slice(corte)}
                </Text>
              </View>
            );
          })}
          {m.nota && <Text style={e.nota}>{m.nota}</Text>}
        </View>
      )}
    </View>
  );
}
