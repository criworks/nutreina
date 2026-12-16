// Hoy: el momento crítico de la app (Fase 0). Antes de comer se ve qué aporta una
// porción frente a lo que queda del día; después se anota. La app informa, no impide:
// pasarse de la meta se muestra en color, nunca bloquea.
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Core from "@nutreina/core";
import type { Alimento, Estado, Metas, Simulacion, Totales } from "@nutreina/core";
import { font, radius, size, space } from "@nutreina/tokens";
import { useTema, type Colores } from "../../tema";
import { fmt, numero } from "../../lib/formato";
import { useDia, type ItemPlatoVista } from "./useDia";

export function PantallaHoy() {
  const t = useTema();
  const e = useMemo(() => estilos(t.c), [t.c]);
  const dia = useDia();

  const [busca, setBusca] = useState("");
  const [alimento, setAlimento] = useState<Alimento | null>(null);
  const [gramosTxt, setGramosTxt] = useState("");
  const [estado, setEstado] = useState<Estado>("cocido");
  const [aviso, setAviso] = useState<{ texto: string; tipo: "ok" | "warn" } | null>(null);

  const gramos = numero(gramosTxt);
  const opciones = useMemo(() => {
    const q = normalizar(busca);
    if (!q || (alimento && busca === alimento.nombre)) return [];
    return dia.alimentos.filter(a => normalizar(a.nombre).includes(q)).slice(0, 8);
  }, [busca, alimento, dia.alimentos]);

  const simulacion: Simulacion | null = useMemo(() => {
    if (!alimento || !(gramos > 0) || !dia.totales || !dia.metas || !dia.itemsPlato) return null;
    return Core.simularPlato(dia.totales, dia.metas, [...dia.itemsPlato, { alimento, gramos, estado }]);
  }, [alimento, gramos, estado, dia.totales, dia.metas, dia.itemsPlato]);

  function elegir(a: Alimento) {
    setAlimento(a); setBusca(a.nombre);
    if (!gramosTxt && a.porcion) setGramosTxt(String(a.porcion));
    if (!a.factorCocido) setEstado("cocido");
  }

  const entrada = () => ({ foodId: alimento?.id ?? "", gramos: gramosTxt.trim() === "" ? NaN : gramos, estado });

  async function agregar() {
    const r = await dia.anotar(entrada());
    if (!r.ok) { setAviso({ texto: r.errores[0] ?? "No se pudo anotar", tipo: "warn" }); return; }
    setAviso({ texto: r.advertencias[0] ?? `Agregado: ${r.valor?.alimento?.nombre ?? ""}`, tipo: r.advertencias.length ? "warn" : "ok" });
    setGramosTxt("");
  }

  async function alPlato() {
    const r = await dia.alPlato(entrada());
    if (!r.ok) { setAviso({ texto: r.errores[0] ?? "No se pudo agregar", tipo: "warn" }); return; }
    setAviso({ texto: r.advertencias[0] ?? "Al plato", tipo: r.advertencias.length ? "warn" : "ok" });
    setGramosTxt("");
  }

  async function anotarPlato() {
    const r = await dia.anotarPlato();
    if (!r.ok) { setAviso({ texto: "No se pudo guardar en el teléfono", tipo: "warn" }); return; }
    setAviso(r.quedaron
      ? { texto: `Anotado; ${r.quedaron} sin alimento quedó en el plato`, tipo: "warn" }
      : { texto: "Plato anotado", tipo: "ok" });
  }

  if (dia.error) return <SafeAreaView style={e.pantalla}><Text style={e.vacio}>{dia.error}</Text></SafeAreaView>;
  if (dia.cargando || !dia.metas || !dia.totales || !dia.registros || !dia.plato || !dia.itemsPlato) return <SafeAreaView style={e.pantalla} />;

  return (
    <SafeAreaView style={e.pantalla} edges={["top", "left", "right"]}>
      <ScrollView contentContainerStyle={e.contenido} keyboardShouldPersistTaps="handled">
        <Text style={e.titulo}>Hoy</Text>
        <Text style={e.secundario}>{fechaLarga(dia.fecha)}</Text>

        <View style={e.tarjeta}>
          <Resumen metas={dia.metas} totales={dia.totales} e={e} c={t.c} />
        </View>

        <View style={e.tarjeta}>
          <Text style={e.subtitulo}>Registrar una comida</Text>

          <Text style={e.etiqueta}>Alimento</Text>
          <TextInput
            style={e.campo} value={busca} placeholder="Busca: pollo, arroz…" placeholderTextColor={t.c.muted}
            onChangeText={s => { setBusca(s); if (alimento && s !== alimento.nombre) setAlimento(null); }}
            autoCorrect={false}
          />
          {opciones.map(a => (
            <Pressable key={a.id} onPress={() => elegir(a)} style={e.opcion}>
              <Text style={e.texto}>{a.nombre}</Text>
              <Text style={e.secundario}>{fmt(a.kcal)} kcal · P {fmt(a.prot, 1)} / 100 g</Text>
            </Pressable>
          ))}

          <View style={e.fila}>
            <View style={e.mitad}>
              <Text style={e.etiqueta}>Gramos</Text>
              <TextInput
                style={e.campo} value={gramosTxt} onChangeText={setGramosTxt} keyboardType="decimal-pad"
                placeholder="120" placeholderTextColor={t.c.muted}
              />
            </View>
            <View style={e.mitad}>
              <Text style={e.etiqueta}>Estado</Text>
              <View style={e.segmento}>
                {(["cocido", "crudo"] as const).map(v => (
                  <Pressable key={v} onPress={() => setEstado(v)} style={[e.segBoton, estado === v && e.segOn]}>
                    <Text style={[e.texto, estado === v && e.segOnTexto]}>{v === "cocido" ? "Cocido" : "Crudo"}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>

          <View style={e.vista}>
            {alimento && simulacion ? (
              <Vista alimento={alimento} gramos={gramos} estado={estado} s={simulacion} pauta={dia.metas.pauta} conPlato={dia.plato.length > 0} e={e} c={t.c} />
            ) : (
              <Text style={e.texto}>Elige un alimento y los gramos.</Text>
            )}
          </View>

          <View style={e.fila}>
            <Pressable onPress={alPlato} style={({ pressed }) => [e.secundarioBoton, e.mitad, pressed && e.presionado]}>
              <Text style={e.texto}>+ Al plato</Text>
            </Pressable>
            <Pressable onPress={agregar} style={({ pressed }) => [e.primario, e.mitad, pressed && e.presionado]}>
              <Text style={e.primarioTexto}>Agregar al día</Text>
            </Pressable>
          </View>
          {aviso && <Text style={[e.aviso, { color: aviso.tipo === "warn" ? t.c.warn : t.c.accent }]}>{aviso.texto}</Text>}
        </View>

        {dia.plato.length > 0 && (
          <Plato
            plato={dia.plato} s={Core.simularPlato(dia.totales, dia.metas, dia.itemsPlato)} pauta={dia.metas.pauta}
            onQuitar={id => dia.quitarDelPlato(id)} onVaciar={() => dia.vaciarPlato()} onAnotar={anotarPlato} e={e} c={t.c}
          />
        )}

        <View style={e.tarjeta}>
          <Text style={e.subtitulo}>Lo anotado hoy</Text>
          {dia.registros.length === 0 && <Text style={e.vacio}>Nada registrado este día.</Text>}
          {dia.registros.map((r, i) => {
            const n = Core.nutrientesRegistro(r);
            return (
              <View key={r.id} style={[e.registro, i > 0 && e.separador]}>
                <View style={e.info}>
                  <Text style={[e.texto, e.negrita]}>{r.alimento?.nombre ?? r.foodId}</Text>
                  <Text style={e.secundario}>
                    {fmt(r.gramos)} g {r.estado} · {n ? `${fmt(n.kcal)} kcal · P ${fmt(n.prot, 1)}` : "sin datos"}
                  </Text>
                </View>
                <Pressable onPress={() => dia.quitar(r.id)} style={e.chico} accessibilityLabel={`Quitar ${r.alimento?.nombre ?? ""}`}>
                  <Text style={[e.secundario, { color: t.c.warn }]}>Quitar</Text>
                </Pressable>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

type E = ReturnType<typeof estilos>;

function Resumen({ metas, totales, e, c }: { metas: Metas; totales: Totales; e: E; c: Colores }) {
  return (
    <>
      <Barra etiqueta="Calorías" valor={totales.kcal} meta={metas.kcal} unidad="kcal" dec={0} color={c.accent} e={e} c={c} />
      <Barra etiqueta="Proteína" valor={totales.prot} meta={metas.prot} unidad="g" dec={1} color={c.prot} e={e} c={c} sinExceso />
      {metas.pauta && metas.carb != null && (
        <Barra etiqueta="Carbohidratos" valor={totales.carb} meta={metas.carb} unidad="g" dec={0} color={c.carb} e={e} c={c} />
      )}
      {metas.pauta && metas.grasa != null && (
        <Barra etiqueta="Grasa" valor={totales.grasa} meta={metas.grasa} unidad="g" dec={0} color={c.fat} e={e} c={c} />
      )}
    </>
  );
}

// Igual que la web: pasarse se pinta en warn (salvo en proteína, donde pasarse no es problema).
function Barra(p: { etiqueta: string; valor: number; meta: number; unidad: string; dec: number; color: string; e: E; c: Colores; sinExceso?: boolean }) {
  const { e, c } = p;
  const pct = p.meta > 0 ? Math.min(100, (p.valor / p.meta) * 100) : 0;
  const resta = p.meta - p.valor;
  const pasado = resta < 0;
  return (
    <View style={e.barraBloque}>
      <View style={e.filaEntre}>
        <Text style={e.texto}>{p.etiqueta}</Text>
        <Text style={e.texto}>
          <Text style={e.negrita}>{fmt(p.valor, p.dec)}</Text>
          <Text style={e.secundario}> / {fmt(p.meta, p.dec)} {p.unidad}</Text>
        </Text>
      </View>
      <View style={e.pista}>
        <View style={[e.relleno, { width: `${pct}%`, backgroundColor: pasado && !p.sinExceso ? c.warn : p.color }]} />
      </View>
      <Text style={e.secundario}>
        {pasado
          ? <>Te pasaste por <Text style={{ color: c.warn, fontWeight: font.weight.bold }}>{fmt(-resta, p.dec)} {p.unidad}</Text></>
          : <>Faltan <Text style={{ color: c.ink, fontWeight: font.weight.bold }}>{fmt(resta, p.dec)} {p.unidad}</Text></>}
      </Text>
    </View>
  );
}

function Vista(p: { alimento: Alimento; gramos: number; estado: Estado; s: Simulacion; pauta: boolean; conPlato: boolean; e: E; c: Colores }) {
  const { alimento, gramos, estado, s, e } = p;
  // La misma cuenta que se va a anotar: Core.nutrientes, vía simularPlato.
  const n = Core.nutrientes(alimento, gramos, estado);
  return (
    <>
      {estado === "crudo" && alimento.factorCocido ? (
        <Text style={e.texto}>{fmt(gramos)} g crudo → <Text style={e.negrita}>{fmt(n.g)} g cocido</Text></Text>
      ) : null}
      <Text style={e.texto}>
        <Text style={e.negrita}>{fmt(n.kcal)} kcal</Text> · <Text style={e.negrita}>{fmt(n.prot, 1)} g proteína</Text> · C {fmt(n.carb, 1)} · G {fmt(n.grasa, 1)}
      </Text>
      <Text style={[e.secundario, e.despues]}>
        {p.conPlato ? "Con el plato, te quedarían: " : "Te quedarían: "}<Quedaria r={s.restante} pauta={p.pauta} c={p.c} />
      </Text>
    </>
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
            ? <Text style={{ color: c.ink, fontWeight: font.weight.bold }}>{fmt(v)} {u}</Text>
            : <Text style={{ color: c.warn, fontWeight: font.weight.bold }}>{fmt(-(v as number))} {u} de más</Text>}
        </Text>
      ))}
    </>
  );
}

function Plato(p: { plato: ItemPlatoVista[]; s: Simulacion; pauta: boolean; onQuitar: (id: string) => void; onVaciar: () => void; onAnotar: () => void; e: E; c: Colores }) {
  const { e, c, s } = p;
  return (
    <View style={e.tarjeta}>
      <Text style={e.subtitulo}>Plato en armado</Text>
      {p.plato.map(({ guardado: it, alimento }, i) => {
        const n = alimento ? Core.nutrientes(alimento, it.gramos, it.estado) : null;
        return (
          <View key={it.id} style={[e.registro, i > 0 && e.separador]}>
            <View style={e.info}>
              <Text style={[e.texto, e.negrita]}>{alimento?.nombre ?? it.foodId}</Text>
              <Text style={e.secundario}>
                {n ? `${fmt(it.gramos)} g ${it.estado} · ${fmt(n.kcal)} kcal · P ${fmt(n.prot, 1)}` : "alimento borrado"}
              </Text>
            </View>
            <Pressable onPress={() => p.onQuitar(it.id)} style={e.chico} accessibilityLabel={`Quitar ${alimento?.nombre ?? ""} del plato`}>
              <Text style={[e.secundario, { color: c.warn }]}>Quitar</Text>
            </Pressable>
          </View>
        );
      })}
      <View style={[e.vista, e.espacioArriba]}>
        <Text style={e.texto}>
          Plato: <Text style={e.negrita}>{fmt(s.plato.kcal)} kcal</Text> · <Text style={e.negrita}>{fmt(s.plato.prot, 1)} g proteína</Text> · C {fmt(s.plato.carb, 1)} · G {fmt(s.plato.grasa, 1)}
        </Text>
        <Text style={[e.secundario, e.despues]}>Después de comerlo te quedan: <Quedaria r={s.restante} pauta={p.pauta} c={c} /></Text>
      </View>
      <View style={e.fila}>
        <Pressable onPress={p.onVaciar} style={({ pressed }) => [e.secundarioBoton, e.mitad, pressed && e.presionado]}>
          <Text style={e.texto}>Vaciar</Text>
        </Pressable>
        <Pressable onPress={p.onAnotar} style={({ pressed }) => [e.primario, e.mitad, pressed && e.presionado]}>
          <Text style={e.primarioTexto}>Anotar plato</Text>
        </Pressable>
      </View>
    </View>
  );
}

const normalizar = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
function fechaLarga(iso: string) {
  const [a = 0, m = 1, d = 1] = iso.split("-").map(Number);
  const dia = new Date(a, m - 1, d).getDay();
  return `${DIAS[dia] ?? ""} ${d} de ${MESES[m - 1] ?? ""}`;
}

function estilos(c: Colores) {
  // Medidas desde los tokens: nada de números sueltos en la pantalla.
  const texto = { color: c.ink, fontSize: font.size.body, lineHeight: font.size.body * font.lineHeight };
  return StyleSheet.create({
    pantalla: { flex: 1, backgroundColor: c.bg },
    contenido: { padding: space.page, paddingBottom: space.page * 2, width: "100%", maxWidth: size.maxWidth, alignSelf: "center" },
    titulo: { color: c.ink, fontSize: font.size.title, fontWeight: font.weight.bold },
    subtitulo: { color: c.ink, fontSize: font.size.body, fontWeight: font.weight.bold, marginBottom: space.lg },
    texto,
    negrita: { fontWeight: font.weight.semibold },
    secundario: { color: c.muted, fontSize: font.size.small },
    etiqueta: { color: c.muted, fontSize: font.size.small, marginBottom: space.xs },
    tarjeta: { backgroundColor: c.card, borderColor: c.line, borderWidth: 1, borderRadius: radius.card, padding: space.xxl, marginTop: space.xl },
    campo: {
      ...texto, backgroundColor: c.bg, borderColor: c.line, borderWidth: 1, borderRadius: radius.control,
      minHeight: size.control, paddingHorizontal: space.xl, marginBottom: space.lg
    },
    opcion: { paddingVertical: space.md, borderBottomColor: c.line, borderBottomWidth: 1, marginBottom: space.xs },
    fila: { flexDirection: "row", gap: space.lg },
    filaEntre: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginBottom: space.sm },
    mitad: { flex: 1 },
    segmento: { flexDirection: "row", borderColor: c.line, borderWidth: 1, borderRadius: radius.control, overflow: "hidden", minHeight: size.control },
    segBoton: { flex: 1, alignItems: "center", justifyContent: "center" },
    segOn: { backgroundColor: c.accent },
    segOnTexto: { color: c.accentInk, fontWeight: font.weight.semibold },
    vista: { backgroundColor: c.bg, borderRadius: radius.control, paddingVertical: space.lg, paddingHorizontal: space.xl, marginBottom: space.lg },
    primario: { backgroundColor: c.accent, borderRadius: radius.control, minHeight: size.control, alignItems: "center", justifyContent: "center" },
    presionado: { opacity: 0.85 },
    secundarioBoton: {
      borderColor: c.line, borderWidth: 1, borderRadius: radius.control, minHeight: size.control,
      alignItems: "center", justifyContent: "center"
    },
    espacioArriba: { marginTop: space.lg },
    primarioTexto: { color: c.accentInk, fontSize: font.size.body, fontWeight: font.weight.semibold },
    despues: { marginTop: space.xs },
    aviso: { fontSize: font.size.small, marginTop: space.md, textAlign: "center" },
    barraBloque: { marginBottom: space.lg },
    pista: { height: size.barHeight, backgroundColor: c.track, borderRadius: radius.pill, overflow: "hidden", marginBottom: space.xs },
    relleno: { height: "100%", borderRadius: radius.pill },
    vacio: { color: c.muted, textAlign: "center", paddingVertical: space.xxl, fontSize: font.size.small },
    registro: { flexDirection: "row", alignItems: "center", gap: space.lg, paddingVertical: space.lg },
    separador: { borderTopColor: c.line, borderTopWidth: 1 },
    info: { flex: 1, minWidth: 0 },
    chico: { minHeight: size.iconButton, paddingHorizontal: space.lg, justifyContent: "center", borderColor: c.line, borderWidth: 1, borderRadius: radius.control }
  });
}
