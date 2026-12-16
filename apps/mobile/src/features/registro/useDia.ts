// El día que se muestra en Hoy, derivado de los datos compartidos con el core.
import { useEffect, useMemo, useState } from "react";
import { AppState } from "react-native";
import * as Core from "@nutreina/core";
import type { Alimento, EntradaComida, ItemPlato } from "@nutreina/core";
import { agregarAlPlato, anotarComida, anotarPlato, quitarDelPlato, quitarRegistro, useDatos, vaciarPlato } from "../../datos/store";
import type { ItemPlatoGuardado } from "../../datos/almacen";
import { hoyISO } from "../../datos/entorno";

export interface ItemPlatoVista { guardado: ItemPlatoGuardado; alimento: Alimento | null; }

export function useDia() {
  const { fase, datos } = useDatos();
  const [fecha, setFecha] = useState(hoyISO);

  useEffect(() => {
    // Si la app queda abierta y pasa la medianoche, "hoy" se actualiza al volver.
    const sub = AppState.addEventListener("change", s => { if (s === "active") setFecha(hoyISO()); });
    return () => sub.remove();
  }, []);

  const derivado = useMemo(() => {
    if (!datos) return null;
    const porId = new Map(datos.foods.map(a => [a.id, a]));
    // El plato se calcula con los valores actuales del alimento, como en la web: es un borrador.
    const plato: ItemPlatoVista[] = datos.plate.map(it => ({ guardado: it, alimento: porId.get(it.foodId) ?? null }));
    const itemsPlato: ItemPlato[] = plato.flatMap(p => p.alimento ? [{ alimento: p.alimento, gramos: p.guardado.gramos, estado: p.guardado.estado }] : []);
    return {
      metas: Core.metas(datos.profile),
      totales: Core.totalesDia(datos.log, fecha),
      registros: datos.log.filter(r => r.fecha === fecha),
      plato,
      itemsPlato
    };
  }, [datos, fecha]);

  return {
    cargando: fase === "cargando",
    error: fase === "error" ? "No se pudieron leer los datos del teléfono" : null,
    fecha,
    alimentos: datos?.foods ?? [],
    ...derivado,
    anotar: (entrada: Omit<EntradaComida, "fecha">) => anotarComida({ ...entrada, fecha }),
    quitar: quitarRegistro,
    alPlato: (entrada: Omit<EntradaComida, "fecha">) => agregarAlPlato({ ...entrada, fecha }),
    quitarDelPlato,
    vaciarPlato,
    anotarPlato: () => anotarPlato(fecha)
  };
}
