// El día que se muestra en Hoy, derivado de los datos compartidos con el core.
import { useEffect, useMemo, useState } from "react";
import { AppState } from "react-native";
import * as Core from "@nutreina/core";
import type { EntradaComida } from "@nutreina/core";
import { anotarAlimentos, anotarMenus, editarRegistro, quitarRegistro, useDatos } from "../../datos/store";
import { correrFecha, hoyISO } from "../../datos/entorno";

export interface Aporte { gramos: number; kcal: number; prot: number; carb: number; grasa: number; }
/** Un menú con lo que aporta hoy, calculado con los valores actuales de sus alimentos. */
export interface MenuVista extends Aporte {
  id: string; nombre: string; items: number; faltan: number;
  detalle: (Aporte & { nombre: string })[];
}

export function useDia() {
  const { fase, datos } = useDatos();
  const [hoy, setHoy] = useState(hoyISO);
  const [fecha, setFecha] = useState(hoy);

  useEffect(() => {
    // Si la app queda abierta y pasa la medianoche, "hoy" se actualiza al volver,
    // y si se estaba mirando el día de hoy, se pasa al nuevo.
    const sub = AppState.addEventListener("change", s => {
      if (s !== "active") return;
      const nuevo = hoyISO();
      setHoy(viejo => { setFecha(f => (f === viejo ? nuevo : f)); return nuevo; });
    });
    return () => sub.remove();
  }, []);

  const derivado = useMemo(() => {
    if (!datos) return null;
    const porId = new Map(datos.foods.map(a => [a.id, a]));
    const menus: MenuVista[] = [...datos.menus].sort((a, b) => a.nombre.localeCompare(b.nombre, "es")).map(m => {
      const items = m.items.flatMap(it => { const a = porId.get(it.foodId); return a ? [{ alimento: a, gramos: it.gramos, estado: it.estado }] : []; });
      // La misma cuenta que al anotarlo: Core.nutrientes con los valores actuales.
      const detalle = items.map(it => ({ nombre: it.alimento.nombre, gramos: it.gramos, ...Core.nutrientes(it.alimento, it.gramos, it.estado) }));
      const suma = (k: keyof Aporte) => detalle.reduce((t, x) => t + x[k], 0);
      return {
        id: m.id, nombre: m.nombre, items: items.length, faltan: m.items.length - items.length, detalle,
        gramos: suma("gramos"), kcal: suma("kcal"), prot: suma("prot"), carb: suma("carb"), grasa: suma("grasa")
      };
    });
    return {
      menus,
      metas: Core.metasDia(datos.profile, fecha),
      totales: Core.totalesDia(datos.log, fecha),
      registros: datos.log.filter(r => r.fecha === fecha),
      bloques: Core.agruparDia(datos.log, fecha)
    };
  }, [datos, fecha]);

  return {
    cargando: fase === "cargando",
    error: fase === "error" ? "No se pudieron leer los datos del teléfono" : null,
    fecha,
    esHoy: fecha === hoy,
    irA: (dias: number) => setFecha(f => correrFecha(f, dias)),
    irAHoy: () => setFecha(hoy),
    alimentos: datos?.foods ?? [],
    ...derivado,
    quitar: quitarRegistro,
    editar: editarRegistro,
    anotarAlimentos: (entradas: Omit<EntradaComida, "fecha">[]) => anotarAlimentos(entradas.map(en => ({ ...en, fecha }))),
    anotarMenus: (elegidos: { id: string; hora?: string }[]) => anotarMenus(elegidos, fecha)
  };
}
