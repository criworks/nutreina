// Estado del día y la única forma de anotar una comida desde la app:
// todo pasa por Core.registrarComida() (Fase 1), igual que en la web.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";
import * as Core from "@nutreina/core";
import type { EntradaComida, Registro, Resultado } from "@nutreina/core";
import { cargar, guardarLog, type Datos } from "../../datos/almacen";
import { hoyISO, nuevoId } from "../../datos/entorno";

export function useDia() {
  const [datos, setDatos] = useState<Datos | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fecha, setFecha] = useState(hoyISO);
  // El log vigente, para encadenar escrituras seguidas sin leer un estado viejo.
  const logRef = useRef<Registro[]>([]);

  useEffect(() => {
    cargar()
      .then(d => { logRef.current = d.log; setDatos(d); })
      .catch(() => setError("No se pudieron leer los datos del teléfono"));
    // Si la app queda abierta y pasa la medianoche, "hoy" se actualiza al volver.
    const sub = AppState.addEventListener("change", s => { if (s === "active") setFecha(hoyISO()); });
    return () => sub.remove();
  }, []);

  const escribir = useCallback(async (nuevo: Registro[]) => {
    const antes = logRef.current;
    logRef.current = nuevo;
    setDatos(d => (d ? { ...d, log: nuevo } : d));
    try {
      await guardarLog(nuevo);
      return true;
    } catch {
      // Sin reintentos: se revierte y se informa.
      logRef.current = antes;
      setDatos(d => (d ? { ...d, log: antes } : d));
      return false;
    }
  }, []);

  const anotar = useCallback(async (entrada: Omit<EntradaComida, "fecha">): Promise<Resultado<Registro>> => {
    if (!datos) return { ok: false, errores: ["Todavía cargando"], advertencias: [], valor: null };
    const r = Core.registrarComida({ ...entrada, fecha }, { alimentos: datos.alimentos, id: nuevoId() });
    if (!r.ok || !r.valor) return r;
    const ok = await escribir([...logRef.current, r.valor]);
    return ok ? r : { ok: false, errores: ["No se pudo guardar en el teléfono"], advertencias: [], valor: null };
  }, [datos, fecha, escribir]);

  const quitar = useCallback((id: string) => escribir(logRef.current.filter(r => r.id !== id)), [escribir]);

  const derivado = useMemo(() => {
    if (!datos) return null;
    return {
      metas: Core.metas(datos.perfil),
      totales: Core.totalesDia(datos.log, fecha),
      registros: datos.log.filter(r => r.fecha === fecha)
    };
  }, [datos, fecha]);

  return { cargando: !datos && !error, error, fecha, alimentos: datos?.alimentos ?? [], ...derivado, anotar, quitar };
}
