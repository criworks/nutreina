// Almacenamiento en el teléfono. Mismas claves y misma forma que la web (localStorage
// nt_*), para que el respaldo JSON de la web se pueda importar tal cual.
// Lo que se guarda son hechos (Fase 2): cada registro lleva su copia congelada del
// alimento; los totales se derivan con el core.
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Core from "@nutreina/core";
import type { Alimento, Perfil, Registro } from "@nutreina/core";

export const CLAVES = {
  perfil: "nt_profile",
  alimentos: "nt_foods",
  log: "nt_log",
  pesos: "nt_weights",
  plato: "nt_plato",
  menus: "nt_menus"
} as const;

export interface Datos {
  perfil: Perfil;
  alimentos: Alimento[];
  log: Registro[];
}

async function leer<T>(clave: string): Promise<T | null> {
  const crudo = await AsyncStorage.getItem(clave);
  if (crudo == null) return null;
  try { return JSON.parse(crudo) as T; } catch { return null; }
}

export async function cargar(): Promise<Datos> {
  const [perfil, alimentos, log] = await Promise.all([
    leer<Partial<Perfil>>(CLAVES.perfil),
    leer<Alimento[]>(CLAVES.alimentos),
    leer<Registro[]>(CLAVES.log)
  ]);
  const cat = alimentos ?? Core.alimentosIniciales();
  return {
    perfil: { ...Core.perfilInicial(), ...(perfil ?? {}) },
    alimentos: cat,
    // Igual que la web: lo anterior a la Fase 2 se congela una vez con el catálogo actual.
    log: Core.congelarRegistros(log ?? [], cat).registros
  };
}

export async function guardarLog(log: Registro[]): Promise<void> {
  await AsyncStorage.setItem(CLAVES.log, JSON.stringify(log));
}
