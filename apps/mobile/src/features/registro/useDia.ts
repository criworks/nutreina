// El día que se muestra en Hoy, derivado de los datos compartidos con el core.
import { useEffect, useMemo, useState } from "react";
import { AppState } from "react-native";
import * as Core from "@nutreina/core";
import type { EntradaComida } from "@nutreina/core";
import { anotarComida, quitarRegistro, useDatos } from "../../datos/store";
import { hoyISO } from "../../datos/entorno";

export function useDia() {
  const { fase, datos } = useDatos();
  const [fecha, setFecha] = useState(hoyISO);

  useEffect(() => {
    // Si la app queda abierta y pasa la medianoche, "hoy" se actualiza al volver.
    const sub = AppState.addEventListener("change", s => { if (s === "active") setFecha(hoyISO()); });
    return () => sub.remove();
  }, []);

  const derivado = useMemo(() => datos && {
    metas: Core.metas(datos.profile),
    totales: Core.totalesDia(datos.log, fecha),
    registros: datos.log.filter(r => r.fecha === fecha)
  }, [datos, fecha]);

  return {
    cargando: fase === "cargando",
    error: fase === "error" ? "No se pudieron leer los datos del teléfono" : null,
    fecha,
    alimentos: datos?.foods ?? [],
    ...derivado,
    anotar: (entrada: Omit<EntradaComida, "fecha">) => anotarComida({ ...entrada, fecha }),
    quitar: quitarRegistro
  };
}
