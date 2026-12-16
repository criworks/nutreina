// Los datos de la app, compartidos por todas las pantallas. Es el único lugar que
// escribe en el teléfono: las comidas entran por Core.registrarComida() (Fase 1) y
// un respaldo por Core.leerRespaldo(), igual que en la web.
// Sin reintentos: si guardar falla, se vuelve a lo que había y se informa.
import { useSyncExternalStore } from "react";
import * as Core from "@nutreina/core";
import type { DatosApp, EntradaComida, Registro, Resultado } from "@nutreina/core";
import { cargar, guardar } from "./almacen";
import { nuevoId } from "./entorno";

type Estado =
  | { fase: "cargando"; datos: null }
  | { fase: "error"; datos: null }
  | { fase: "listo"; datos: DatosApp };

let estado: Estado = { fase: "cargando", datos: null };
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach(f => f());
const fijar = (e: Estado) => { estado = e; avisar(); };

let carga: Promise<void> | null = null;
function iniciar() {
  carga ??= cargar().then(d => fijar({ fase: "listo", datos: d }), () => fijar({ fase: "error", datos: null }));
}

export function useDatos(): Estado {
  iniciar();
  return useSyncExternalStore(f => { oyentes.add(f); return () => oyentes.delete(f); }, () => estado);
}

const falla = <T>(msg: string): Resultado<T> => ({ ok: false, errores: [msg], advertencias: [], valor: null });

async function escribir(cambio: Partial<DatosApp>): Promise<boolean> {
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
function pick(d: DatosApp, cambio: Partial<DatosApp>): Partial<DatosApp> {
  const out: Partial<DatosApp> = {};
  for (const k of Object.keys(cambio) as (keyof DatosApp)[]) Object.assign(out, { [k]: d[k] });
  return out;
}

export async function anotarComida(entrada: EntradaComida): Promise<Resultado<Registro>> {
  if (estado.fase !== "listo") return falla("Todavía cargando");
  const r = Core.registrarComida(entrada, { alimentos: estado.datos.foods, id: nuevoId() });
  if (!r.ok || !r.valor) return r;
  const ok = await escribir({ log: [...estado.datos.log, r.valor] });
  return ok ? r : falla("No se pudo guardar en el teléfono");
}

export async function quitarRegistro(id: string): Promise<boolean> {
  if (estado.fase !== "listo") return false;
  return escribir({ log: estado.datos.log.filter(r => r.id !== id) });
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
