/* Core de la app de nutrición.
 *
 * Reglas (ver CLAUDE.md, Fase 1):
 * - Sin DOM, sin localStorage, sin leer la fecha ni el reloj: todo lo que depende
 *   del entorno entra como argumento. Así la misma cuenta corre en el navegador,
 *   en las pruebas (node --test) y en el CLI.
 * - Las funciones que validan devuelven { ok, errores, advertencias, valor } en vez
 *   de mostrar mensajes. "Aceptar con advertencia" es un resultado legítimo: la app
 *   informa, no impide.
 * - Todo registro de comida pasa por registrarComida(). Armar el plato
 *   (simularPlato) usa la misma cuenta que registrar, para que lo que se ve antes
 *   de comer sea exactamente lo que queda anotado.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.NTCore = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const GRAMOS_MAX = 5000;
  const FACTOR_MAX = 3;

  const resultado = (errores, advertencias, valor) =>
    ({ ok: errores.length === 0, errores, advertencias, valor: errores.length ? null : valor });

  /* ---------- Metas ---------- */

  // En modo "pauta" mandan las metas de la nutricionista; el cálculo propio
  // (Mifflin-St Jeor − déficit) es solo una referencia.
  function metas(p) {
    const tmb = 10 * p.peso + 6.25 * p.estatura - 5 * p.edad + (p.sexo === "F" ? -161 : 5);
    const mant = tmb * p.actividad;
    const base = { tmb, mant, protMin: p.peso * 1.6, protMax: p.peso * 2.0 };
    if (p.modo === "pauta")
      return Object.assign(base, { kcal: p.metaKcal, prot: p.metaProt, carb: p.metaCarb, grasa: p.metaGrasa, pauta: true });
    return Object.assign(base, { kcal: mant - p.deficit, prot: p.peso * p.protGkg, carb: null, grasa: null, pauta: false });
  }

  /* ---------- Nutrientes ---------- */

  // Los valores de un alimento son por 100 g cocidos. Si se pesa crudo y el
  // alimento tiene factor, se convierte a cocido antes de calcular.
  function gramosCocidos(alimento, gramos, estado) {
    if (estado === "crudo" && alimento && alimento.factorCocido) return gramos * alimento.factorCocido;
    return gramos;
  }

  function nutrientes(alimento, gramos, estado) {
    const g = gramosCocidos(alimento, gramos, estado), k = g / 100;
    return { g, kcal: alimento.kcal * k, prot: alimento.prot * k, carb: (alimento.carb || 0) * k, grasa: (alimento.grasa || 0) * k };
  }

  const vacio = () => ({ kcal: 0, prot: 0, carb: 0, grasa: 0 });
  function sumar(t, n) { t.kcal += n.kcal; t.prot += n.prot; t.carb += n.carb; t.grasa += n.grasa; return t; }

  function totalesDia(registros, alimentos, fecha) {
    const porId = new Map(alimentos.map(a => [a.id, a]));
    return registros.filter(r => r.fecha === fecha).reduce((t, r) => {
      const a = porId.get(r.foodId);
      return a ? sumar(t, nutrientes(a, r.gramos, r.estado)) : t;
    }, vacio());
  }

  /* ---------- Armar el plato ---------- */

  // Antes de comer: cuánto aporta el plato y cómo queda el día si se come.
  // items: [{ alimento, gramos, estado }]. No valida: es para mirar, no guarda nada.
  function simularPlato(totalesActuales, m, items) {
    const plato = items.reduce((t, it) => sumar(t, nutrientes(it.alimento, it.gramos, it.estado)), vacio());
    const despues = sumar(Object.assign({}, totalesActuales), plato);
    const restante = {};
    for (const k of ["kcal", "prot", "carb", "grasa"]) restante[k] = m[k] == null ? null : m[k] - despues[k];
    return { plato, despues, restante };
  }

  /* ---------- Escritura ---------- */

  // Único punto de entrada para anotar una comida.
  // entrada: { fecha, foodId, gramos, estado } ; ctx: { alimentos, id }
  function registrarComida(entrada, ctx) {
    const errores = [], advertencias = [];
    const alimento = ctx.alimentos.find(a => a.id === entrada.foodId);
    const gramos = Number(entrada.gramos);
    let estado = entrada.estado === "crudo" ? "crudo" : "cocido";

    if (!alimento) errores.push("Elige un alimento");
    if (!isFinite(gramos) || gramos <= 0 || gramos > GRAMOS_MAX) errores.push("Ingresa gramos válidos");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(entrada.fecha || "")) errores.push("Fecha no válida");
    if (alimento && estado === "crudo" && !alimento.factorCocido) {
      estado = "cocido";
      advertencias.push("Este alimento no tiene factor crudo→cocido; se anotó como cocido");
    }
    return resultado(errores, advertencias, { id: ctx.id, fecha: entrada.fecha, foodId: entrada.foodId, gramos, estado });
  }

  // Valida los campos del formulario de alimento. No asigna id.
  function validarAlimento(input) {
    const errores = [];
    const nombre = String(input.nombre || "").trim();
    const kcal = input.kcal, prot = input.prot, factor = input.factorCocido, porcion = input.porcion;
    if (!nombre) errores.push("Falta el nombre");
    if (kcal == null || !(kcal >= 0)) errores.push("Indica las kcal por 100 g");
    if (prot == null || !(prot >= 0)) errores.push("Indica la proteína por 100 g");
    if (factor != null && (factor <= 0 || factor > FACTOR_MAX)) errores.push("El factor debe estar entre 0 y 3");
    const a = { nombre, kcal, prot, carb: input.carb ?? 0, grasa: input.grasa ?? 0 };
    if (factor) a.factorCocido = factor;
    if (porcion) a.porcion = porcion;
    return resultado(errores, [], a);
  }

  return { metas, gramosCocidos, nutrientes, totalesDia, simularPlato, registrarComida, validarAlimento, GRAMOS_MAX };
});
