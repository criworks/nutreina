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
  // La tarjeta de la pauta muestra las metas de la nutricionista aunque esté en uso otro plan.
  const metas = useMemo(() => {
    if (!datos) return null;
    const perfil = Core.sembrarPlanes(datos.profile) ?? datos.profile;
    const pauta = perfil.planes?.find(x => x.id === "pauta");
    return pauta ? Core.metasPlan(perfil, pauta) : Core.metas(Core.perfilInicial());
  }, [datos]);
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
