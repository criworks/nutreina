// Lo que el core no lee por su cuenta (Fase 1): la fecha de hoy y los ids.
// Se resuelve acá, en el borde, y se le pasa al core como argumento.

/** Fecha local del teléfono como YYYY-MM-DD (igual que la web). */
export function hoyISO(ahora: Date = new Date()): string {
  const d = new Date(ahora.getTime() - ahora.getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 10);
}

/** Id único para un registro (mismo formato de respaldo que la web cuando no hay crypto). */
export function nuevoId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}
