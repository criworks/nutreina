// Alimentos y platos tal como los muestran las pantallas del catálogo, derivados de los
// datos compartidos. Los platos se calculan con los valores actuales de sus alimentos.
import { useMemo } from "react";
import * as Core from "@nutreina/core";
import type { Alimento, ItemMenu, MenuGuardado } from "@nutreina/core";
import { borrarAlimento, borrarMenu, guardarAlimento, guardarPlato, useDatos, vaciarPlato } from "../../datos/store";
import { hoyISO } from "../../datos/entorno";

export interface Aporte { gramos: number; kcal: number; prot: number; carb: number; grasa: number; }
export interface AlimentoVista { alimento: Alimento; enPlatos: number; }
export interface PlatoVista extends Aporte { menu: MenuGuardado; faltan: number; }

/** Lo que aporta una lista de alimentos con sus gramos: la misma cuenta que al anotar. */
export function aporte(items: ItemMenu[], porId: Map<string, Alimento>): Aporte & { faltan: number } {
  const t = { gramos: 0, kcal: 0, prot: 0, carb: 0, grasa: 0, faltan: 0 };
  for (const it of items) {
    const a = porId.get(it.foodId);
    if (!a) { t.faltan++; continue; }
    if (!(it.gramos > 0)) continue;
    const n = Core.nutrientes(a, it.gramos, it.estado);
    t.gramos += it.gramos; t.kcal += n.kcal; t.prot += n.prot; t.carb += n.carb; t.grasa += n.grasa;
  }
  return t;
}

export const ordenar = <T>(xs: T[], nombre: (x: T) => string) => [...xs].sort((a, b) => nombre(a).localeCompare(nombre(b), "es", { numeric: true }));
export const normalizar = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

export function useCatalogo() {
  const { fase, datos } = useDatos();
  const derivado = useMemo(() => {
    if (!datos) return null;
    const porId = new Map(datos.foods.map(a => [a.id, a]));
    const alimentos: AlimentoVista[] = ordenar(datos.foods, a => a.nombre).map(a => ({
      alimento: a, enPlatos: datos.menus.filter(m => m.items.some(it => it.foodId === a.id)).length
    }));
    const platos: PlatoVista[] = ordenar(datos.menus, m => m.nombre).map(m => ({ menu: m, ...aporte(m.items, porId) }));
    // Para ver, antes de comer, qué dejaría el plato en el día de hoy (Fase 0).
    const metas = Core.metas(datos.profile);
    const totalesHoy = Core.totalesDia(datos.log, hoyISO());
    return { porId, alimentos, platos, metas, totalesHoy, borrador: datos.plate };
  }, [datos]);
  return {
    cargando: fase === "cargando",
    error: fase === "error" ? "No se pudieron leer los datos del teléfono" : null,
    ...derivado,
    guardarAlimento, borrarAlimento, guardarPlato, borrarPlato: borrarMenu, vaciarBorrador: vaciarPlato
  };
}
