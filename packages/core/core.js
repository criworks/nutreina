/* Core de la app de nutrición.
 *
 * Reglas (ver CLAUDE.md, Fase 1):
 * - Sin DOM, sin localStorage, sin leer la fecha ni el reloj: todo lo que depende
 *   del entorno entra como argumento. Así la misma cuenta corre en el navegador,
 *   en las pruebas (node --test) y en el CLI.
 * - Las funciones que validan devuelven { ok, errores, advertencias, valor } en vez
 *   de mostrar mensajes. "Aceptar con advertencia" es un resultado legítimo: la app
 *   informa, no impide.
 * - Todo registro de comida pasa por registrarComida(), que congela una copia
 *   del alimento (Fase 2). Armar el plato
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

  /* ---------- Catálogo inicial ---------- */

  // Lo que trae la app la primera vez (y al "Restaurar alimentos iniciales").
  // Vive acá para que la web y la app móvil partan del mismo catálogo.
  // Valores por 100 g cocidos; el último número es el factor crudo→cocido.
  const ALIMENTOS = [
  ["pollo","Pechuga de pollo cocida",165,31,0,3.6,0.75],
  ["lomo","Lomo liso cocido",190,27,0,8,0.75],
  ["sobrecostilla","Sobrecostilla cocida",230,25,0,14,0.75],
  ["salmon","Salmón cocido",206,22,0,12,0.80],
  ["atun","Atún en agua (escurrido)",116,26,0,1,null],
  ["huevo","Huevo entero (revuelto/frito)",150,12.5,1.1,10.5,null],
  ["mantecoso","Queso mantecoso",350,23,1,28,null],
  ["avena","Avena (seca)",380,13,66,7,null],
  ["zapallo","Semillas de zapallo",560,30,11,49,null],
  ["mani","Mantequilla de maní",590,25,20,50,null],
  ["yogur","Yogur natural alto en proteína",44,6.2,4,0.5,null],
  ["cottage","Queso cottage",98,11,3.4,4.3,null],
  ["mozzarella","Mozzarella",280,22,2.2,22,null],
  ["papa","Papa cocida (sin aceite)",87,1.9,20,0.1,null],
  ["brocoli","Brócoli cocido",35,2.4,7,0.4,null],
  ["esparragos","Espárragos cocidos",22,2.4,4,0.2,null],
  ["arroz","Arroz cocido",130,2.7,28,0.3,null],
  ["pasta","Pasta cocida",158,5.8,31,0.9,null],
  ["pan","Pan (marraqueta, aprox.)",270,9,55,2,null],
  ["leche","Leche entera",61,3.2,4.8,3.3,null],
  ["mantequilla","Mantequilla",717,0.9,0.1,81,null],
  ["aceite","Aceite (1 cda = 14 g)",884,0,0,100,null],
  ["panintegral","Pan integral (rebanada ≈ 30 g)",250,10,43,3.5,null],
  ["quesillo","Quesillo",100,13,3,4,null],
  ["lecheprotein","Leche protein sin azúcar (100 ml)",55,6.2,4.6,1.2,null],
  ["arrozintegral","Arroz integral cocido",123,2.7,25.6,1,null],
  ["quinoa","Quinoa cocida",120,4.4,21.3,1.9,null],
  ["lentejas","Lentejas cocidas",116,9,20,0.4,null],
  ["pescado","Pescado blanco cocido (merluza/reineta)",105,22,0,1.5,0.80],
  ["pavo","Pechuga de pavo cocida",135,30,0,1,0.75],
  ["palta","Palta (1 cda ≈ 15 g)",160,2,8.5,14.7,null]
];
  // Porción habitual en gramos, para precargar el campo.
  const PORCIONES = { panintegral:60, quesillo:60, lecheprotein:250, arrozintegral:100, quinoa:100, lentejas:150, palta:15, huevo:155, yogur:150, aceite:14, mantecoso:30, avena:30, zapallo:15, mani:16, pollo:120, lomo:125, papa:200, arroz:250, pasta:200, pan:120 };
  const PERFIL = { sexo: "M", edad: 38, peso: 73.7, estatura: 169, actividad: 1.4, deficit: 350, protGkg: 1.8,
    modo: "pauta", metaKcal: 2000, metaProt: 135, metaCarb: 235, metaGrasa: 65, pautaVer: 1 };

  // Devuelven copias nuevas: quien las recibe puede modificarlas sin tocar el catálogo.
  function alimentosIniciales() {
    return ALIMENTOS.map(([id, nombre, kcal, prot, carb, grasa, factorCocido]) => {
      const f = { id, nombre, kcal, prot, carb, grasa };
      if (factorCocido) f.factorCocido = factorCocido;
      if (PORCIONES[id]) f.porcion = PORCIONES[id];
      return f;
    });
  }
  function perfilInicial() { return Object.assign({}, PERFIL); }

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

  // Un registro lleva congelados los valores del alimento al momento de anotarlo
  // (Fase 2). Editar el alimento después no mueve el histórico: los totales se
  // derivan de esta copia, nunca del catálogo actual.
  function fotoAlimento(a) {
    const f = { nombre: a.nombre, kcal: a.kcal, prot: a.prot, carb: a.carb || 0, grasa: a.grasa || 0 };
    if (a.factorCocido) f.factorCocido = a.factorCocido;
    return f;
  }

  function nutrientesRegistro(r) {
    return r.alimento ? nutrientes(r.alimento, r.gramos, r.estado) : null;
  }

  function totalesDia(registros, fecha) {
    return registros.filter(r => r.fecha === fecha).reduce((t, r) => {
      const n = nutrientesRegistro(r);
      return n ? sumar(t, n) : t;
    }, vacio());
  }

  // Convierte una vez los registros anteriores a la Fase 2 (sin copia del
  // alimento) usando los valores actuales del catálogo, que es exactamente lo que
  // la app mostraba hasta ahora. Idempotente. Un registro cuyo alimento ya no
  // existe queda como estaba y se cuenta en huerfanos.
  function congelarRegistros(registros, alimentos) {
    const porId = new Map(alimentos.map(a => [a.id, a]));
    let migrados = 0, huerfanos = 0;
    const out = registros.map(r => {
      if (r.alimento) return r;
      const a = porId.get(r.foodId);
      if (!a) { huerfanos++; return r; }
      migrados++;
      return Object.assign({}, r, { alimento: fotoAlimento(a) });
    });
    return { registros: out, migrados, huerfanos };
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
    return resultado(errores, advertencias, alimento &&
      { id: ctx.id, fecha: entrada.fecha, foodId: entrada.foodId, gramos, estado, alimento: fotoAlimento(alimento) });
  }

  // Corrige un registro ya anotado, de a uno. cambios puede traer gramos, estado,
  // fecha y valores por 100 g (kcal, prot, carb, grasa). Los nombres de los campos
  // corregidos se acumulan en "corregidos", para distinguir lo que puso la
  // persona de lo que vino del catálogo.
  function editarRegistro(registro, cambios) {
    const errores = [], advertencias = [];
    const r = Object.assign({}, registro, { alimento: Object.assign({}, registro.alimento) });
    const corregidos = new Set(registro.corregidos || []);
    if ("gramos" in cambios) {
      const g = Number(cambios.gramos);
      if (!isFinite(g) || g <= 0 || g > GRAMOS_MAX) errores.push("Ingresa gramos válidos");
      else if (g !== r.gramos) { r.gramos = g; corregidos.add("gramos"); }
    }
    if ("fecha" in cambios) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(cambios.fecha || "")) errores.push("Fecha no válida");
      else if (cambios.fecha !== r.fecha) { r.fecha = cambios.fecha; corregidos.add("fecha"); }
    }
    if ("estado" in cambios) {
      let e = cambios.estado === "crudo" ? "crudo" : "cocido";
      if (e === "crudo" && !r.alimento.factorCocido) { e = "cocido"; advertencias.push("Este alimento no tiene factor crudo→cocido; se dejó como cocido"); }
      if (e !== r.estado) { r.estado = e; corregidos.add("estado"); }
    }
    for (const k of ["kcal", "prot", "carb", "grasa"]) {
      if (!(k in cambios)) continue;
      const v = Number(cambios[k]);
      if (cambios[k] == null || !isFinite(v) || v < 0) errores.push(`Valor no válido: ${k}`);
      else if (v !== r.alimento[k]) { r.alimento[k] = v; corregidos.add(k); }
    }
    r.corregidos = [...corregidos];
    return resultado(errores, advertencias, r);
  }

  // Un menú es un plato guardado para repetirlo. Guarda alimento, gramos y estado,
  // no nutrientes: al cargarlo se calcula con los valores actuales del alimento,
  // igual que cualquier comida que se anota hoy.
  function validarMenu(input, ctx) {
    const errores = [], advertencias = [];
    const nombre = String(input.nombre || "").trim().slice(0, 60);
    if (!nombre) errores.push("Ponle nombre al menú");
    const items = (input.items || []).filter(it => ctx.alimentos.some(a => a.id === it.foodId))
      .map(it => ({ foodId: it.foodId, gramos: Number(it.gramos), estado: it.estado === "crudo" ? "crudo" : "cocido" }));
    if (items.length < (input.items || []).length) advertencias.push("Se omitieron alimentos que ya no existen");
    if (!items.length) errores.push("El plato está vacío");
    if (items.some(it => !isFinite(it.gramos) || it.gramos <= 0 || it.gramos > GRAMOS_MAX)) errores.push("Hay gramos no válidos");
    if (nombre && (ctx.menus || []).some(m => m.nombre.toLowerCase() === nombre.toLowerCase() && m.id !== input.id))
      advertencias.push("Ya había un menú con ese nombre; se reemplazó");
    return resultado(errores, advertencias, { id: input.id, nombre, items });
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

  /* ---------- Respaldo ---------- */

  // El respaldo JSON es la forma de mover los datos entre copias (web, artifact,
  // app móvil). Mismo formato en todas: lo arma y lo lee el core.
  function armarRespaldo(estado, exportado) {
    return { version: 2, exportado, profile: estado.profile, foods: estado.foods, log: estado.log,
      weights: estado.weights, menus: estado.menus };
  }

  // Lee un respaldo (texto JSON u objeto ya parseado). Exige alimentos y registro;
  // el perfil se completa con el inicial, el peso falta = vacío, y los menús solo
  // reemplazan si vienen (menus: null = dejar los que había). Los registros
  // anteriores a la Fase 2 se congelan con los alimentos del mismo respaldo.
  function leerRespaldo(entrada) {
    let d = entrada;
    if (typeof entrada === "string") { try { d = JSON.parse(entrada); } catch (e) { d = null; } }
    if (!d || typeof d !== "object" || !Array.isArray(d.foods) || !Array.isArray(d.log))
      return resultado(["Archivo no válido"], [], null);
    const c = congelarRegistros(d.log, d.foods);
    const advertencias = c.huerfanos ? [`${c.huerfanos} registro(s) sin alimento conocido no suman en los totales`] : [];
    return resultado([], advertencias, {
      profile: Object.assign(perfilInicial(), d.profile || {}),
      foods: d.foods,
      log: c.registros,
      weights: Array.isArray(d.weights) ? d.weights : [],
      menus: Array.isArray(d.menus) ? d.menus : null
    });
  }

  return { metas, gramosCocidos, nutrientes, nutrientesRegistro, totalesDia, congelarRegistros, editarRegistro, validarMenu, simularPlato, registrarComida, validarAlimento, alimentosIniciales, perfilInicial, armarRespaldo, leerRespaldo, GRAMOS_MAX };
});
