// Mover los datos entre la web y el teléfono con el mismo respaldo JSON.
// Leer y armar el respaldo es del core; acá solo se elige el archivo y se comparte.
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import * as Core from "@nutreina/core";
import { respaldoJSON } from "../../datos/store";
import { hoyISO } from "../../datos/entorno";

/** Abre el selector de archivos y lee el respaldo. null = la persona canceló. */
export async function elegirRespaldo(): Promise<ReturnType<typeof Core.leerRespaldo> | null> {
  // "*/*": varios gestores de archivos de Android no marcan los .json como application/json.
  const r = await File.pickFileAsync({ mimeTypes: "*/*" });
  if (r.canceled) return null;
  return Core.leerRespaldo(await r.result.text());
}

/** Escribe el respaldo en un archivo temporal y abre el menú de compartir del teléfono. */
export async function compartirRespaldo(): Promise<string | null> {
  const json = respaldoJSON(new Date().toISOString());
  if (!json) return "Todavía cargando";
  if (!(await Sharing.isAvailableAsync())) return "Este teléfono no permite compartir archivos";
  const archivo = new File(Paths.cache, `nutricion-${hoyISO()}.json`);
  archivo.create({ overwrite: true });
  await archivo.write(json);
  await Sharing.shareAsync(archivo.uri, { mimeType: "application/json", dialogTitle: "Guardar respaldo" });
  return null;
}
