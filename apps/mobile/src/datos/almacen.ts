// Almacenamiento en el teléfono. Mismas claves y misma forma que la web (localStorage
// nt_*), para que el respaldo JSON pase de una a otra tal cual.
// Lo que se guarda son hechos (Fase 2): cada registro lleva su copia congelada del
// alimento; los totales se derivan con el core. Solo store.ts llama a guardar().
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Core from "@nutreina/core";
import type { DatosApp } from "@nutreina/core";

export const CLAVES = {
  profile: "nt_profile",
  foods: "nt_foods",
  log: "nt_log",
  weights: "nt_weights",
  menus: "nt_menus"
} as const satisfies Record<keyof DatosApp, string>;

function leer<T>(crudo: string | null | undefined): T | null {
  if (crudo == null) return null;
  try { return JSON.parse(crudo) as T; } catch { return null; }
}

export async function cargar(): Promise<DatosApp> {
  const pares = await AsyncStorage.multiGet(Object.values(CLAVES));
  const v = new Map(pares);
  const foods = leer<DatosApp["foods"]>(v.get(CLAVES.foods)) ?? Core.alimentosIniciales();
  return {
    profile: { ...Core.perfilInicial(), ...(leer<Partial<DatosApp["profile"]>>(v.get(CLAVES.profile)) ?? {}) },
    foods,
    // Igual que la web: lo anterior a la Fase 2 se congela una vez con el catálogo actual.
    log: Core.congelarRegistros(leer<DatosApp["log"]>(v.get(CLAVES.log)) ?? [], foods).registros,
    weights: leer<DatosApp["weights"]>(v.get(CLAVES.weights)) ?? [],
    menus: leer<DatosApp["menus"]>(v.get(CLAVES.menus)) ?? []
  };
}

export async function guardar(parcial: Partial<DatosApp>): Promise<void> {
  const pares = (Object.keys(parcial) as (keyof DatosApp)[]).map(k => [CLAVES[k], JSON.stringify(parcial[k])] as [string, string]);
  await AsyncStorage.multiSet(pares);
}
