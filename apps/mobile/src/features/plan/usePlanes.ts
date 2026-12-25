// Planes de metas (Plan → Planes): la pauta de la nutricionista, el déficit u otros que
// arme la persona, para cambiar de una semana a otra. Las cuentas salen del core.
import { useMemo } from "react";
import * as Core from "@nutreina/core";
import type { Metas, Plan } from "@nutreina/core";
import { borrarPlanMetas, guardarPlanMetas, usarPlan, useDatos } from "../../datos/store";

export interface PlanVista { plan: Plan; metas: Metas; enUso: boolean; }

export function usePlanes() {
  const { fase, datos } = useDatos();
  const derivado = useMemo(() => {
    if (!datos) return null;
    const perfil = Core.sembrarPlanes(datos.profile) ?? datos.profile;
    const planes: PlanVista[] = (perfil.planes ?? []).map(plan => ({
      plan, metas: Core.metasPlan(perfil, plan), enUso: plan.id === perfil.planActivo
    }));
    return { perfil, planes };
  }, [datos]);
  return {
    cargando: fase === "cargando",
    error: fase === "error" ? "No se pudieron leer los datos del teléfono" : null,
    perfil: derivado?.perfil ?? null,
    planes: derivado?.planes ?? null,
    usarPlan,
    guardarPlan: guardarPlanMetas,
    borrarPlan: borrarPlanMetas
  };
}

/** "2.000 kcal · P 135 · C 235 · G 65" o, en un déficit, "1.902 kcal · P 133". */
export function resumenMetas(m: Metas, fmt: (n: number) => string): string {
  const partes = [`${fmt(m.kcal)} kcal`, `P ${fmt(m.prot)}`];
  if (m.carb != null) partes.push(`C ${fmt(m.carb)}`);
  if (m.grasa != null) partes.push(`G ${fmt(m.grasa)}`);
  return partes.join(" · ");
}
