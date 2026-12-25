// Fechas para mostrar, en castellano y sin depender de Intl.
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
export function fechaLarga(iso: string) {
  const [a = 0, m = 1, d = 1] = iso.split("-").map(Number);
  const dia = new Date(a, m - 1, d).getDay();
  return `${DIAS[dia] ?? ""} ${d} de ${MESES[m - 1] ?? ""}`;
}

export function fechaCorta(iso: string) {
  const [, m = 1, d = 1] = iso.split("-").map(Number);
  return `${d} ${(MESES[m - 1] ?? "").slice(0, 3)}`;
}

export function fechaConAnio(iso: string) {
  return `${fechaCorta(iso)} ${iso.slice(0, 4)}`;
}

// Título del día como en el diseño: "Dom 20 dic".
export function fechaTitulo(iso: string) {
  const [a = 0, m = 1, d = 1] = iso.split("-").map(Number);
  const dia = DIAS[new Date(a, m - 1, d).getDay()] ?? "";
  return `${dia.charAt(0).toUpperCase()}${dia.slice(1, 3)} ${d} ${(MESES[m - 1] ?? "").slice(0, 3)}`;
}
