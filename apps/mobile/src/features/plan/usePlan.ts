// Lo que muestra la pestaña Plan, derivado con el core: el InBody y la pauta son datos
// de la nutricionista (no se recalculan) y el progreso de peso sale de Core.progresoPeso.
import { useMemo } from "react";
import * as Core from "@nutreina/core";
import { anotarPeso, quitarPeso, useDatos } from "../../datos/store";

const PLAN = Core.planNutricionista();

export function usePlan() {
  const { fase, datos } = useDatos();
  const progreso = useMemo(
    () => (datos ? Core.progresoPeso(datos.weights, PLAN.inbody.peso, PLAN.inbody.objetivo) : null),
    [datos]
  );
  const metas = useMemo(() => (datos ? Core.metas(datos.profile) : null), [datos]);
  return {
    cargando: fase === "cargando",
    error: fase === "error" ? "No se pudieron leer los datos del teléfono" : null,
    plan: PLAN,
    metas,
    progreso,
    pesos: progreso?.ordenados ?? [],
    anotarPeso,
    quitarPeso
  };
}
