// Lo que el core no lee por su cuenta (Fase 1): la fecha y la hora de hoy, y los ids.
// Se resuelve acá, en el borde, y se le pasa al core como argumento.
import * as Core from "@nutreina/core";

/** Fecha local del teléfono como YYYY-MM-DD (igual que la web). */
export function hoyISO(ahora: Date = new Date()): string {
  const d = new Date(ahora.getTime() - ahora.getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 10);
}

/** Id único para un registro (mismo formato de respaldo que la web cuando no hay crypto). */
export function nuevoId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

/** Corre una fecha YYYY-MM-DD n días (negativo = hacia atrás). Igual que la web. */
export function correrFecha(iso: string, dias: number): string {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + dias);
  return hoyISO(d);
}

/** Hora en que se anota algo: la media hora más cercana a la del teléfono ("08:30"). */
export function horaAnotacion(ahora: Date = new Date()): string {
  return Core.horaRedondeada(ahora.getHours(), ahora.getMinutes());
}
