// Botón redondo de Hoy (diseño de Figma): se abre en "Alimentos" y "Platos" para anotar
// en el día que se está viendo, eligiendo entre lo que ya existe. Alimentos pide los
// gramos (y crudo/cocido si el alimento tiene factor); un plato guardado se anota tal
// cual, con su nombre, y después se corrige de a uno en la lista si hace falta.
// Todo pasa por Core.registrarComida (vía el store). Informa, no impide.
import { useMemo, useState } from "react";
import { FlatList, Modal, Pressable, Text, TextInput, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import Svg, { Path } from "react-native-svg";
import * as Core from "@nutreina/core";
import type { Alimento, EntradaComida, Estado, Registro, Resultado } from "@nutreina/core";
import { size } from "@nutreina/tokens";
import type { Colores } from "../../tema";
import { fmt, numero } from "../../lib/formato";
import { estilosBoton, type E } from "./estilos";
import type { MenuVista } from "./useDia";

type Aviso = { texto: string; tipo: "ok" | "warn" };
type B = ReturnType<typeof estilosBoton>;

// Íconos del diseño (caja de 24 × 24).
const MANZANA = "M15.5503 6.80438C16.5153 6.29443 17.3231 5.53115 17.8869 4.59657C18.4506 3.66199 18.749 2.59145 18.75 1.5C18.75 1.30109 18.671 1.11032 18.5304 0.96967C18.3897 0.829018 18.1989 0.75 18 0.75H17.25C16.1778 0.750406 15.1253 1.03811 14.202 1.58319C13.2787 2.12827 12.5184 2.9108 12 3.84938C11.4817 2.9108 10.7213 2.12827 9.79802 1.58319C8.87472 1.03811 7.82222 0.750406 6.75003 0.75H6.00003C5.80112 0.75 5.61035 0.829018 5.4697 0.96967C5.32905 1.11032 5.25003 1.30109 5.25003 1.5C5.25003 1.69891 5.32905 1.88968 5.4697 2.03033C5.61035 2.17098 5.80112 2.25 6.00003 2.25H6.75003C7.81995 2.25147 8.85447 2.63347 9.66858 3.3277C10.4827 4.02193 11.0233 4.98312 11.1938 6.03937C9.20856 6.23369 7.36097 7.14067 5.99304 8.59243C4.6251 10.0442 3.82947 11.9424 3.75344 13.9357C3.6774 15.9289 4.32611 17.8822 5.57947 19.434C6.83282 20.9857 8.60595 22.0308 10.5706 22.3758C12.5352 22.7208 14.5583 22.3423 16.2654 21.3104C17.9724 20.2785 19.2478 18.663 19.8554 16.7631C20.463 14.8632 20.3617 12.8075 19.5702 10.9765C18.7787 9.14559 17.3506 7.6634 15.5503 6.80438ZM17.1872 2.25C17.0103 3.28732 16.4761 4.23008 15.6772 4.91496C14.8783 5.59984 13.865 5.98368 12.8128 6C12.9897 4.96268 13.5239 4.01992 14.3228 3.33504C15.1217 2.65016 16.1351 2.26632 17.1872 2.25ZM17.2397 15.1238C17.0468 16.2111 16.5246 17.2129 15.7437 17.9937C14.9629 18.7746 13.9611 19.2968 12.8738 19.4897C12.8329 19.4963 12.7915 19.4998 12.75 19.5C12.562 19.4997 12.3809 19.4288 12.2427 19.3013C12.1044 19.1738 12.0191 18.999 12.0037 18.8116C11.9882 18.6242 12.0438 18.4378 12.1592 18.2894C12.2747 18.141 12.4418 18.0414 12.6272 18.0103C13.4077 17.8716 14.1267 17.4967 14.6872 16.9362C15.2477 16.3757 15.6226 15.6567 15.7613 14.8762C15.7957 14.6816 15.9056 14.5083 16.0671 14.3943C16.2286 14.2802 16.4286 14.2345 16.6236 14.2671C16.8186 14.2998 16.9928 14.4081 17.1084 14.5685C17.2239 14.7289 17.2715 14.9285 17.2407 15.1238H17.2397Z";
const BOWL = "M7.66594 5.15626C8.1675 4.53189 8.29125 4.11001 8.23969 3.92439C8.20031 3.7847 8.01375 3.71251 8.01188 3.71251C7.84211 3.65672 7.69784 3.54214 7.60505 3.38942C7.51226 3.23669 7.47706 3.05585 7.50578 2.87947C7.5345 2.70309 7.62525 2.54276 7.76169 2.42736C7.89814 2.31196 8.0713 2.24906 8.25 2.25001C8.32564 2.2501 8.40084 2.26147 8.47312 2.28376C8.56687 2.31282 9.40219 2.59595 9.67219 3.48001C9.90281 4.23657 9.62063 5.11595 8.83406 6.0947C8.3325 6.71907 8.20875 7.14095 8.26031 7.32657C8.29969 7.46626 8.4825 7.53657 8.48438 7.53751C8.65383 7.59321 8.79789 7.70748 8.89069 7.85981C8.98349 8.01214 9.01896 8.19256 8.99074 8.36869C8.96251 8.54482 8.87244 8.70512 8.73668 8.82082C8.60092 8.93652 8.42837 9.00006 8.25 9.00001C8.17436 8.99992 8.09916 8.98855 8.02688 8.96626C7.93313 8.9372 7.09781 8.65407 6.82781 7.77001C6.59719 7.01345 6.87937 6.13407 7.66594 5.15626ZM10.5778 7.77095C10.8478 8.65501 11.6831 8.93814 11.7769 8.9672C11.8492 8.98917 11.9244 9.00023 12 9.00001C12.1784 9.00006 12.3509 8.93652 12.4867 8.82082C12.6224 8.70512 12.7125 8.54482 12.7407 8.36869C12.769 8.19256 12.7335 8.01214 12.6407 7.85981C12.5479 7.70748 12.4038 7.59321 12.2344 7.53751C12.2344 7.53751 12.0469 7.46626 12.0103 7.32657C11.9587 7.13907 12.0825 6.71907 12.5841 6.0947C13.3706 5.11595 13.6528 4.23657 13.4222 3.48001C13.1522 2.59595 12.3178 2.31282 12.2231 2.28376C12.1508 2.26147 12.0756 2.2501 12 2.25001C11.8218 2.24975 11.6493 2.31294 11.5135 2.42827C11.3776 2.5436 11.2873 2.70353 11.2587 2.87941C11.23 3.05528 11.2649 3.23562 11.3571 3.3881C11.4493 3.54059 11.5928 3.65526 11.7619 3.71157C11.7619 3.71157 11.9494 3.78376 11.9897 3.92345C12.0413 4.11095 11.9175 4.53095 11.4159 5.15532C10.6294 6.13407 10.3472 7.01345 10.5778 7.77001V7.77095ZM14.3278 7.77095C14.5978 8.65501 15.4331 8.93814 15.5269 8.9672C15.5992 8.98917 15.6744 9.00023 15.75 9.00001C15.9284 9.00006 16.1009 8.93652 16.2367 8.82082C16.3724 8.70512 16.4625 8.54482 16.4907 8.36869C16.519 8.19256 16.4835 8.01214 16.3907 7.85981C16.2979 7.70748 16.1538 7.59321 15.9844 7.53751C15.9844 7.53751 15.7969 7.46626 15.7603 7.32657C15.7087 7.13907 15.8325 6.71907 16.3341 6.0947C17.1206 5.11595 17.4028 4.23657 17.1722 3.48001C16.9022 2.59595 16.0678 2.31282 15.9731 2.28376C15.9008 2.26147 15.8256 2.2501 15.75 2.25001C15.5718 2.24975 15.3993 2.31294 15.2635 2.42827C15.1276 2.5436 15.0373 2.70353 15.0087 2.87941C14.98 3.05528 15.0149 3.23562 15.1071 3.3881C15.1993 3.54059 15.3428 3.65526 15.5119 3.71157C15.5119 3.71157 15.6994 3.78376 15.7397 3.92345C15.7913 4.11095 15.6675 4.53095 15.1659 5.15532C14.3794 6.13407 14.0972 7.01345 14.3278 7.77001V7.77095ZM21 10.5H3C2.80109 10.5 2.61032 10.579 2.46967 10.7197C2.32902 10.8603 2.25 11.0511 2.25 11.25C2.2533 13.0336 2.74415 14.7824 3.66948 16.3072C4.59481 17.832 5.9194 19.0748 7.5 19.9013V20.25C7.5 20.6478 7.65804 21.0294 7.93934 21.3107C8.22064 21.592 8.60218 21.75 9 21.75H15C15.3978 21.75 15.7794 21.592 16.0607 21.3107C16.342 21.0294 16.5 20.6478 16.5 20.25V19.9013C18.0806 19.0748 19.4052 17.832 20.3305 16.3072C21.2558 14.7824 21.7467 13.0336 21.75 11.25C21.75 11.0511 21.671 10.8603 21.5303 10.7197C21.3897 10.579 21.1989 10.5 21 10.5Z";

export function BotonAnotar(p: {
  alimentos: Alimento[]; menus: MenuVista[];
  onAnotar: (entrada: Omit<EntradaComida, "fecha">) => Promise<Resultado<Registro>>;
  onAnotarMenu: (id: string) => Promise<{ ok: boolean; anotados: number; omitidos: number }>;
  onAviso: (a: Aviso) => void;
  e: E; c: Colores;
}) {
  const b = useMemo(() => estilosBoton(p.c), [p.c]);
  const [abierto, setAbierto] = useState(false);
  const [hoja, setHoja] = useState<"alimentos" | "platos" | null>(null);
  // En la misma fila que la barra de abajo, como en el diseño.
  const abajo = useSafeAreaInsets().bottom;

  const elegir = (h: "alimentos" | "platos") => { setAbierto(false); setHoja(h); };

  return (
    <>
      {abierto && <Pressable style={b.velo} onPress={() => setAbierto(false)} accessibilityLabel="Cerrar" />}
      <View style={[b.zona, { marginBottom: abajo }]} pointerEvents="box-none">
        {abierto && (
          <View style={b.opciones}>
            <Opcion texto="Alimentos" d={MANZANA} onPress={() => elegir("alimentos")} b={b} c={p.c} />
            <Opcion texto="Platos" d={BOWL} onPress={() => elegir("platos")} b={b} c={p.c} />
          </View>
        )}
        <Pressable onPress={() => setAbierto(a => !a)} style={({ pressed }) => [b.principal, pressed && b.presionado]}
          accessibilityRole="button" accessibilityLabel={abierto ? "Cerrar" : "Anotar"} accessibilityState={{ expanded: abierto }}>
          <Ionicons name={abierto ? "close" : "add"} size={size.iconLarge} color={p.c.accentInk} />
        </Pressable>
      </View>

      <Modal visible={hoja !== null} animationType="slide" onRequestClose={() => setHoja(null)}>
        <SafeAreaView style={p.e.pantalla}>
          {hoja === "alimentos" && (
            <HojaAlimentos alimentos={p.alimentos} b={b} e={p.e} c={p.c} onCerrar={() => setHoja(null)}
              onAnotar={async entrada => {
                const r = await p.onAnotar(entrada);
                if (r.ok) { setHoja(null); p.onAviso({ texto: r.advertencias[0] ?? `Anotado: ${r.valor?.alimento?.nombre ?? ""}`, tipo: r.advertencias.length ? "warn" : "ok" }); }
                return r;
              }} />
          )}
          {hoja === "platos" && (
            <HojaPlatos menus={p.menus} b={b} e={p.e} c={p.c} onCerrar={() => setHoja(null)}
              onElegir={async m => {
                const r = await p.onAnotarMenu(m.id);
                setHoja(null);
                p.onAviso(!r.ok
                  ? { texto: r.anotados === 0 && r.omitidos ? "Ese plato no tiene alimentos que existan" : "No se pudo guardar en el teléfono", tipo: "warn" }
                  : r.omitidos
                    ? { texto: `${m.nombre} anotado; ${r.omitidos} alimento(s) ya no existen`, tipo: "warn" }
                    : { texto: `${m.nombre} anotado`, tipo: "ok" });
              }} />
          )}
        </SafeAreaView>
      </Modal>
    </>
  );
}

function Opcion(p: { texto: string; d: string; onPress: () => void; b: B; c: Colores }) {
  return (
    <Pressable onPress={p.onPress} style={({ pressed }) => [p.b.opcion, pressed && p.b.presionado]} accessibilityRole="button">
      <Text style={p.b.opcionTexto}>{p.texto}</Text>
      <View style={p.b.opcionIcono}>
        <Svg width={size.iconLarge} height={size.iconLarge} viewBox="0 0 24 24"><Path d={p.d} fill={p.c.icon} /></Svg>
      </View>
    </Pressable>
  );
}

function Cabecera(p: { titulo: string; onCerrar: () => void; b: B; c: Colores }) {
  return (
    <View style={p.b.cabecera}>
      <Text style={p.b.titulo} accessibilityRole="header">{p.titulo}</Text>
      <Pressable onPress={p.onCerrar} style={p.b.cerrar} accessibilityRole="button" accessibilityLabel="Cerrar">
        <Ionicons name="close" size={size.iconLarge} color={p.c.muted} />
      </Pressable>
    </View>
  );
}

function HojaAlimentos(p: {
  alimentos: Alimento[]; onAnotar: (entrada: Omit<EntradaComida, "fecha">) => Promise<Resultado<Registro>>;
  onCerrar: () => void; b: B; e: E; c: Colores;
}) {
  const { b, e, c } = p;
  const [busca, setBusca] = useState("");
  const [elegido, setElegido] = useState<Alimento | null>(null);
  const [gramosTxt, setGramosTxt] = useState("");
  const [estado, setEstado] = useState<Estado>("cocido");
  const [error, setError] = useState<string | null>(null);
  const lista = useMemo(() => {
    const q = normalizar(busca);
    return [...p.alimentos].filter(a => !q || normalizar(a.nombre).includes(q)).sort((x, y) => x.nombre.localeCompare(y.nombre, "es"));
  }, [busca, p.alimentos]);
  const gramos = numero(gramosTxt);

  if (elegido) {
    // La misma cuenta que se va a anotar.
    const n = gramos > 0 ? Core.nutrientes(elegido, gramos, estado) : null;
    return (
      <View style={b.hoja}>
        <Cabecera titulo={elegido.nombre} onCerrar={p.onCerrar} b={b} c={c} />
        <Text style={e.etiqueta}>Gramos</Text>
        <TextInput style={e.campo} value={gramosTxt} onChangeText={setGramosTxt} keyboardType="decimal-pad" autoFocus
          placeholder="120" placeholderTextColor={c.muted} />
        {!!elegido.factorCocido && (
          <View style={[e.segmento, e.espacioAbajo]}>
            {(["cocido", "crudo"] as const).map(v => (
              <Pressable key={v} onPress={() => setEstado(v)} style={[e.segBoton, estado === v && e.segOn]}>
                <Text style={[e.texto, estado === v && e.segOnTexto]}>{v === "cocido" ? "Cocido" : "Crudo"}</Text>
              </Pressable>
            ))}
          </View>
        )}
        <View style={e.vista}>
          <Text style={e.texto}>
            {n ? `${fmt(n.kcal)} kcal · P ${fmt(n.prot, 1)} · C ${fmt(n.carb, 1)} · G ${fmt(n.grasa, 1)}` : "Escribe los gramos."}
          </Text>
        </View>
        {error && <Text style={[e.aviso, e.espacioAbajo, { color: c.warn }]}>{error}</Text>}
        <View style={e.fila}>
          <Pressable onPress={() => { setElegido(null); setError(null); }} style={({ pressed }) => [e.secundarioBoton, e.mitad, pressed && e.presionado]}>
            <Text style={e.texto}>Otro alimento</Text>
          </Pressable>
          <Pressable style={({ pressed }) => [e.primario, e.mitad, pressed && e.presionado]}
            onPress={async () => {
              const r = await p.onAnotar({ foodId: elegido.id, gramos: gramosTxt.trim() === "" ? NaN : gramos, estado });
              if (!r.ok) setError(r.errores[0] ?? "No se pudo anotar");
            }}>
            <Text style={e.primarioTexto}>Anotar</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={b.hoja}>
      <Cabecera titulo="Alimentos" onCerrar={p.onCerrar} b={b} c={c} />
      <TextInput style={e.campo} value={busca} onChangeText={setBusca} placeholder="Buscar" placeholderTextColor={c.muted} autoCorrect={false} />
      <FlatList data={lista} keyExtractor={a => a.id} keyboardShouldPersistTaps="handled"
        ListEmptyComponent={<Text style={e.vacio}>No hay alimentos con ese nombre.</Text>}
        renderItem={({ item: a }) => (
          <Pressable onPress={() => { setElegido(a); setGramosTxt(a.porcion ? String(a.porcion) : ""); setEstado("cocido"); }} style={e.opcion}>
            <Text style={e.texto}>{a.nombre}</Text>
            <Text style={e.secundario}>{fmt(a.kcal)} kcal · P {fmt(a.prot, 1)} / 100 g</Text>
          </Pressable>
        )} />
    </View>
  );
}

function HojaPlatos(p: { menus: MenuVista[]; onElegir: (m: MenuVista) => void; onCerrar: () => void; b: B; e: E; c: Colores }) {
  const { b, e, c } = p;
  return (
    <View style={b.hoja}>
      <Cabecera titulo="Platos" onCerrar={p.onCerrar} b={b} c={c} />
      <FlatList data={p.menus} keyExtractor={m => m.id}
        ListEmptyComponent={<Text style={e.vacio}>Todavía no hay platos. Se arman en Plan → Registrar comida: junta alimentos en el plato y "Guardar menú".</Text>}
        renderItem={({ item: m }) => (
          <Pressable onPress={() => p.onElegir(m)} style={e.opcion} accessibilityRole="button" accessibilityHint="Lo anota en el día">
            <Text style={e.texto}>{m.nombre}</Text>
            <Text style={e.secundario}>
              {m.items} alimento(s) · {fmt(m.kcal)} kcal · P {fmt(m.prot, 1)}{m.faltan ? ` · ${m.faltan} ya no existe(n)` : ""}
            </Text>
          </Pressable>
        )} />
    </View>
  );
}

const normalizar = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
