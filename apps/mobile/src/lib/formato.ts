// Números en formato chileno (1.234,5), sin depender del soporte de Intl del motor JS.
export function fmt(n: number | null | undefined, dec = 0): string {
  if (n == null || !isFinite(n)) return "—";
  const [ent = "0", frac] = Math.abs(n).toFixed(dec).split(".");
  const miles = ent.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const signo = n < 0 && Number(Math.abs(n).toFixed(dec)) !== 0 ? "-" : "";
  return signo + miles + (frac ? "," + frac : "");
}

// "120", "120,5" o "120.5" → número; vacío o inválido → NaN.
export function numero(texto: string): number {
  const t = texto.trim().replace(",", ".");
  return t === "" ? NaN : Number(t);
}
