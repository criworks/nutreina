// Almacenamiento en el teléfono. Mismas claves y misma forma que la web (localStorage
// nt_*), para que el respaldo JSON pase de una a otra tal cual.
// Lo que se guarda son hechos (Fase 2): cada registro lleva su copia congelada del
// alimento; los totales se derivan con el core. Solo store.ts llama a guardar().
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Core from "@nutreina/core";
import type { DatosApp, Estado } from "@nutreina/core";

/** Un alimento en el plato que se está armando (borrador, igual que nt_plato en la web). */
export interface ItemPlatoGuardado { id: string; foodId: string; gramos: number; estado: Estado; }
/** Lo que guarda el teléfono: lo del respaldo más el plato en armado, que no va al respaldo. */
export interface DatosTelefono extends DatosApp { plate: ItemPlatoGuardado[]; }

export const CLAVES = {
  profile: "nt_profile",
  foods: "nt_foods",
  log: "nt_log",
  weights: "nt_weights",
  menus: "nt_menus",
  plate: "nt_plato"
} as const satisfies Record<keyof DatosTelefono, string>;

function leer<T>(crudo: string | null | undefined): T | null {
  if (crudo == null) return null;
  try { return JSON.parse(crudo) as T; } catch { return null; }
}

export async function cargar(): Promise<DatosTelefono> {
  const pares = await AsyncStorage.multiGet(Object.values(CLAVES));
  const v = new Map(pares);
  const foods = leer<DatosApp["foods"]>(v.get(CLAVES.foods)) ?? Core.alimentosIniciales();
  return {
    profile: { ...Core.perfilInicial(), ...(leer<Partial<DatosApp["profile"]>>(v.get(CLAVES.profile)) ?? {}) },
    foods,
    // Igual que la web: lo anterior a la Fase 2 se congela una vez con el catálogo actual.
    log: Core.congelarRegistros(leer<DatosApp["log"]>(v.get(CLAVES.log)) ?? [], foods).registros,
    weights: leer<DatosApp["weights"]>(v.get(CLAVES.weights)) ?? [],
    menus: leer<DatosApp["menus"]>(v.get(CLAVES.menus)) ?? [],
    plate: leer<ItemPlatoGuardado[]>(v.get(CLAVES.plate)) ?? []
  };
}

export async function guardar(parcial: Partial<DatosTelefono>): Promise<void> {
  const pares = (Object.keys(parcial) as (keyof DatosTelefono)[]).map(k => [CLAVES[k], JSON.stringify(parcial[k])] as [string, string]);
  await AsyncStorage.multiSet(pares);
}
