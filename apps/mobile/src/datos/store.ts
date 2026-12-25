// Los datos de la app, compartidos por todas las pantallas. Es el único lugar que
// escribe en el teléfono: las comidas entran por Core.registrarComida() (Fase 1) y
// un respaldo por Core.leerRespaldo(), igual que en la web.
// Sin reintentos: si guardar falla, se vuelve a lo que había y se informa.
import { useSyncExternalStore } from "react";
import * as Core from "@nutreina/core";
import type { Alimento, CambiosRegistro, EntradaComida, ItemMenu, MenuGuardado, Peso, Registro, Resultado } from "@nutreina/core";
import { cargar, guardar, type DatosTelefono, type ItemPlatoGuardado } from "./almacen";
import { horaAnotacion, nuevoId } from "./entorno";

type Estado =
  | { fase: "cargando"; datos: null }
  | { fase: "error"; datos: null }
  | { fase: "listo"; datos: DatosTelefono };

let estado: Estado = { fase: "cargando", datos: null };
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach(f => f());
const fijar = (e: Estado) => { estado = e; avisar(); };

let carga: Promise<void> | null = null;
function iniciar() {
  carga ??= cargar().then(d => {
    fijar({ fase: "listo", datos: d });
    // Igual que la web: el peso del InBody entra una sola vez a la lista de pesos,
    // y los platos de la pauta, una sola vez a los menús (sin pisar los propios).
    let cambio: Partial<DatosTelefono> = {};
    const sem = Core.sembrarPesoInBody(d.weights, d.profile);
    if (sem) cambio = { ...sem };
    const platos = Core.sembrarPlatosPauta(d.menus, d.foods, cambio.profile ?? d.profile);
    if (platos) cambio = { ...cambio, ...platos };
    if (Object.keys(cambio).length) void escribir(cambio);
  }, () => fijar({ fase: "error", datos: null }));
}

export function useDatos(): Estado {
  iniciar();
  return useSyncExternalStore(f => { oyentes.add(f); return () => oyentes.delete(f); }, () => estado);
}

const falla = <T>(msg: string): Resultado<T> => ({ ok: false, errores: [msg], advertencias: [], valor: null });

async function escribir(cambio: Partial<DatosTelefono>): Promise<boolean> {
  if (estado.fase !== "listo") return false;
  const antes = estado.datos;
  fijar({ fase: "listo", datos: { ...antes, ...cambio } });
  try {
    await guardar(cambio);
    return true;
  } catch {
    // Solo se revierte si nadie escribió encima mientras tanto.
    if (estado.fase === "listo") fijar({ fase: "listo", datos: { ...estado.datos, ...pick(antes, cambio) } });
    return false;
  }
}
function pick(d: DatosTelefono, cambio: Partial<DatosTelefono>): Partial<DatosTelefono> {
  const out: Partial<DatosTelefono> = {};
  for (const k of Object.keys(cambio) as (keyof DatosTelefono)[]) Object.assign(out, { [k]: d[k] });
  return out;
}

export async function anotarComida(entrada: EntradaComida): Promise<Resultado<Registro>> {
  if (estado.fase !== "listo") return falla("Todavía cargando");
  // La hora es la del momento en que se anota, redondeada a la media hora.
  const r = Core.registrarComida({ hora: horaAnotacion(), ...entrada }, { alimentos: estado.datos.foods, id: nuevoId() });
  if (!r.ok || !r.valor) return r;
  const ok = await escribir({ log: [...estado.datos.log, r.valor] });
  return ok ? r : falla("No se pudo guardar en el teléfono");
}

/** Corrige un registro ya anotado, de a uno (Fase 2): Core.editarRegistro guarda en
 * "corregidos" qué campos cambió la persona. El alimento del catálogo no se toca. */
export async function editarRegistro(id: string, cambios: CambiosRegistro): Promise<Resultado<Registro>> {
  if (estado.fase !== "listo") return falla("Todavía cargando");
  const log = estado.datos.log;
  const i = log.findIndex(r => r.id === id);
  const actual = log[i];
  if (!actual) return falla("Ese registro ya no existe");
  if (!actual.alimento) return falla("Este registro no tiene valores guardados para corregir");
  const r = Core.editarRegistro(actual, cambios);
  if (!r.ok || !r.valor) return r;
  const nuevo = log.slice();
  nuevo[i] = r.valor;
  const ok = await escribir({ log: nuevo });
  return ok ? r : falla("No se pudo guardar en el teléfono");
}

export async function quitarRegistro(id: string): Promise<boolean> {
  if (estado.fase !== "listo") return false;
  return escribir({ log: estado.datos.log.filter(r => r.id !== id) });
}

/* ---------- Armar el plato ---------- */
// Se valida con la misma función que registra, para no armar algo que después no se
// pueda anotar. El plato sobrevive a cerrar la app (nt_plato), como en la web.

export async function agregarAlPlato(entrada: EntradaComida): Promise<Resultado<ItemPlatoGuardado>> {
  if (estado.fase !== "listo") return falla("Todavía cargando");
  const r = Core.registrarComida(entrada, { alimentos: estado.datos.foods, id: nuevoId() });
  if (!r.ok || !r.valor) return { ...r, valor: null };
  const item = { id: r.valor.id, foodId: r.valor.foodId, gramos: r.valor.gramos, estado: r.valor.estado };
  const ok = await escribir({ plate: [...estado.datos.plate, item] });
  return ok ? { ...r, valor: item } : falla("No se pudo guardar en el teléfono");
}

export async function quitarDelPlato(id: string): Promise<boolean> {
  if (estado.fase !== "listo") return false;
  return escribir({ plate: estado.datos.plate.filter(it => it.id !== id) });
}

export async function vaciarPlato(): Promise<boolean> {
  if (estado.fase !== "listo") return false;
  return escribir({ plate: [] });
}

/** Anota todo el plato junto, cada alimento por Core.registrarComida. Lo que no se
 * pudo anotar (un alimento que ya no existe) queda en el plato. */
export async function anotarPlato(fecha: string): Promise<{ anotados: number; quedaron: number; ok: boolean }> {
  if (estado.fase !== "listo") return { anotados: 0, quedaron: 0, ok: false };
  const { foods, plate, log } = estado.datos;
  // Todo el plato queda junto (mismo plato.id) y a la misma hora. El borrador no tiene
  // nombre, así que se anota como "Plato".
  const hora = horaAnotacion();
  const plato = { id: nuevoId(), nombre: "Plato" };
  const rs = plate.map(it => Core.registrarComida({ fecha, hora, plato, foodId: it.foodId, gramos: it.gramos, estado: it.estado }, { alimentos: foods, id: nuevoId() }));
  const nuevos = rs.flatMap(r => (r.ok && r.valor ? [r.valor] : []));
  const quedan = plate.filter((_, i) => !rs[i]?.ok);
  const ok = await escribir({ log: [...log, ...nuevos], plate: quedan });
  return { anotados: ok ? nuevos.length : 0, quedaron: quedan.length, ok };
}

/* ---------- Menús: un plato guardado para repetirlo ---------- */
// Guarda alimento, gramos y estado, no nutrientes: al cargarlo se calcula con los
// valores actuales del alimento. Si ya hay un menú con ese nombre, se reemplaza
// (Core.validarMenu lo avisa), igual que en la web.

export async function guardarMenu(nombre: string): Promise<Resultado<{ id: string; nombre: string; reemplazo: boolean }>> {
  if (estado.fase !== "listo") return falla("Todavía cargando");
  const { menus, plate, foods } = estado.datos;
  const previo = menus.find(m => m.nombre.toLowerCase() === nombre.trim().toLowerCase());
  const r = Core.validarMenu({ id: previo?.id ?? nuevoId(), nombre, items: plate }, { alimentos: foods, menus });
  if (!r.ok || !r.valor) return { ...r, valor: null };
  const menu = { ...r.valor, id: r.valor.id ?? nuevoId() };
  const ok = await escribir({ menus: [...menus.filter(m => m.id !== menu.id), menu] });
  return ok ? { ...r, valor: { id: menu.id, nombre: menu.nombre, reemplazo: !!previo } } : falla("No se pudo guardar en el teléfono");
}

/** Suma los alimentos del menú al plato. Los que ya no existen se omiten. */
export async function cargarMenu(id: string): Promise<{ ok: boolean; cargados: number; omitidos: number }> {
  if (estado.fase !== "listo") return { ok: false, cargados: 0, omitidos: 0 };
  const { menus, foods, plate } = estado.datos;
  const m = menus.find(x => x.id === id);
  if (!m) return { ok: false, cargados: 0, omitidos: 0 };
  const items = m.items.filter(it => foods.some(a => a.id === it.foodId))
    .map(it => ({ id: nuevoId(), foodId: it.foodId, gramos: it.gramos, estado: it.estado }));
  const ok = await escribir({ plate: [...plate, ...items] });
  return { ok, cargados: ok ? items.length : 0, omitidos: m.items.length - items.length };
}

/** Anota un plato guardado (menú) tal cual, desde Hoy: cada alimento por
 * Core.registrarComida, todos juntos con el nombre del plato y la misma hora.
 * Se calcula con los valores actuales de los alimentos; los que ya no existen se omiten. */
/** Anota varios menús guardados de una vez (Hoy → Platos): cada uno queda agrupado con su
 * nombre, todos a la misma hora y en una sola escritura. Los alimentos que ya no existen
 * se omiten. Si guardar falla, no queda nada a medias. */
export async function anotarMenus(ids: string[], fecha: string): Promise<{ ok: boolean; anotados: number; omitidos: number }> {
  if (estado.fase !== "listo") return { ok: false, anotados: 0, omitidos: 0 };
  const { menus, foods, log } = estado.datos;
  const hora = horaAnotacion();
  let omitidos = 0;
  const nuevos: Registro[] = [];
  for (const id of ids) {
    const m = menus.find(x => x.id === id);
    if (!m) continue;
    const plato = { id: nuevoId(), nombre: m.nombre };
    for (const it of m.items) {
      const r = Core.registrarComida({ fecha, hora, plato, foodId: it.foodId, gramos: it.gramos, estado: it.estado }, { alimentos: foods, id: nuevoId() });
      if (r.ok && r.valor) nuevos.push(r.valor); else omitidos++;
    }
  }
  if (!nuevos.length) return { ok: false, anotados: 0, omitidos };
  const ok = await escribir({ log: [...log, ...nuevos] });
  return { ok, anotados: ok ? nuevos.length : 0, omitidos };
}

/** Anota varios alimentos sueltos de una vez (Hoy → Alimentos), a la misma hora y en una
 * sola escritura. Cada uno pasa por Core.registrarComida; si uno no valida, no se anota
 * ninguno y se informa cuál. */
export async function anotarAlimentos(entradas: EntradaComida[]): Promise<Resultado<Registro[]>> {
  if (estado.fase !== "listo") return falla("Todavía cargando");
  const { foods, log } = estado.datos;
  const hora = horaAnotacion();
  const rs = entradas.map(en => Core.registrarComida({ hora, ...en }, { alimentos: foods, id: nuevoId() }));
  const malo = rs.find(r => !r.ok || !r.valor);
  if (malo) return { ok: false, errores: malo.errores, advertencias: [], valor: null };
  const nuevos = rs.map(r => r.valor as Registro);
  const ok = await escribir({ log: [...log, ...nuevos] });
  return ok ? { ok: true, errores: [], advertencias: rs.flatMap(r => r.advertencias), valor: nuevos } : falla("No se pudo guardar en el teléfono");
}

export async function borrarMenu(id: string): Promise<boolean> {
  if (estado.fase !== "listo") return false;
  return escribir({ menus: estado.datos.menus.filter(m => m.id !== id) });
}

/* ---------- Catálogo: alimentos y platos que se crean antes, para anotar desde Hoy ---------- */
// Editar o borrar un alimento afecta solo lo que se anote después (Fase 2): cada registro
// ya guardó su copia congelada. Un plato guarda alimento, gramos y estado, no nutrientes.

export type CamposAlimento = Parameters<typeof Core.validarAlimento>[0];
const mismoNombre = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Crea un alimento (sin id) o reemplaza los valores de uno existente. Pasa por Core.validarAlimento. */
export async function guardarAlimento(campos: CamposAlimento, id?: string): Promise<Resultado<Alimento>> {
  if (estado.fase !== "listo") return falla("Todavía cargando");
  const r = Core.validarAlimento(campos);
  if (!r.ok || !r.valor) return { ...r, valor: null };
  const { foods } = estado.datos;
  if (foods.some(a => a.id !== id && mismoNombre(a.nombre, r.valor!.nombre))) return falla("Ya tienes un alimento con ese nombre");
  if (id && !foods.some(a => a.id === id)) return falla("Ese alimento ya no existe");
  const alimento: Alimento = { id: id ?? nuevoId(), ...r.valor };
  const ok = await escribir({ foods: id ? foods.map(a => (a.id === id ? alimento : a)) : [...foods, alimento] });
  return ok ? { ...r, valor: alimento } : falla("No se pudo guardar en el teléfono");
}

/** Borra un alimento del catálogo. Lo ya anotado se mantiene con sus valores; en los platos
 * que lo usan queda marcado como que ya no existe, igual que en la web. */
export async function borrarAlimento(id: string): Promise<boolean> {
  if (estado.fase !== "listo") return false;
  return escribir({ foods: estado.datos.foods.filter(a => a.id !== id) });
}

/** Crea o edita un plato (menú) con sus alimentos. Pasa por Core.validarMenu. Otro plato
 * con el mismo nombre no se pisa: se avisa. */
export async function guardarPlato(plato: { id?: string; nombre: string; items: ItemMenu[] }): Promise<Resultado<MenuGuardado>> {
  if (estado.fase !== "listo") return falla("Todavía cargando");
  const { menus, foods } = estado.datos;
  if (menus.some(m => m.id !== plato.id && mismoNombre(m.nombre, plato.nombre))) return falla("Ya tienes un plato con ese nombre");
  const id = plato.id ?? nuevoId();
  const r = Core.validarMenu({ ...plato, id }, { alimentos: foods, menus });
  if (!r.ok || !r.valor) return { ...r, valor: null };
  const menu: MenuGuardado = { ...r.valor, id };
  const ok = await escribir({ menus: plato.id ? menus.map(m => (m.id === id ? menu : m)) : [...menus, menu] });
  return ok ? { ...r, valor: menu } : falla("No se pudo guardar en el teléfono");
}

/* ---------- Peso ---------- */
// Un día tiene un solo peso anotado a mano (Core.registrarPeso reemplaza el de esa
// fecha; el del InBody se mantiene), igual que en la web.

export async function anotarPeso(entrada: { fecha: string; kg: number }): Promise<Resultado<Peso[]>> {
  if (estado.fase !== "listo") return falla("Todavía cargando");
  const r = Core.registrarPeso(estado.datos.weights, entrada, { id: nuevoId() });
  if (!r.ok || !r.valor) return r;
  const ok = await escribir({ weights: r.valor });
  return ok ? r : falla("No se pudo guardar en el teléfono");
}

export async function quitarPeso(id: string): Promise<boolean> {
  if (estado.fase !== "listo") return false;
  return escribir({ weights: estado.datos.weights.filter(w => w.id !== id) });
}

/** Reemplaza los datos por los de un respaldo ya leído con Core.leerRespaldo. */
export async function reemplazarConRespaldo(valor: NonNullable<ReturnType<typeof Core.leerRespaldo>["valor"]>): Promise<boolean> {
  if (estado.fase !== "listo") return false;
  const { menus, ...resto } = valor;
  return escribir(menus ? { ...resto, menus } : resto);
}

/** El respaldo en el mismo formato que exporta la web. */
export function respaldoJSON(exportado: string): string | null {
  if (estado.fase !== "listo") return null;
  return JSON.stringify(Core.armarRespaldo(estado.datos, exportado), null, 2);
}
