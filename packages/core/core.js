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

  // En modo "pauta" mandan las metas fijas (las de la nutricionista u otro plan); en
  // modo "calc", Mifflin-St Jeor × actividad − déficit.
  function metas(p) {
    const tmb = 10 * p.peso + 6.25 * p.estatura - 5 * p.edad + (p.sexo === "F" ? -161 : 5);
    const mant = tmb * p.actividad;
    const base = { tmb, mant, protMin: p.peso * 1.6, protMax: p.peso * 2.0 };
    if (p.modo === "pauta")
      return Object.assign(base, { kcal: p.metaKcal, prot: p.metaProt, carb: p.metaCarb, grasa: p.metaGrasa, pauta: true });
    // Con déficit también hay meta de carbos y grasa (pedido de la persona, 2026-12-30: Hoy
    // muestra siempre los mismos macros). Lo que queda después de la proteína se reparte
    // entre carbos y grasa en la misma proporción que la pauta de la nutricionista.
    const kcal = mant - p.deficit, prot = p.peso * p.protGkg;
    const resto = Math.max(0, kcal - prot * 4);
    const kc = PERFIL.metaCarb * 4, kg = PERFIL.metaGrasa * 9, parteCarb = kc / (kc + kg);
    return Object.assign(base, { kcal, prot, carb: resto * parteCarb / 4, grasa: resto * (1 - parteCarb) / 9, pauta: false });
  }

  /* ---------- Planes de metas ---------- */

  // Un plan es un juego de metas con nombre, para cambiar de una semana a otra (pedido de
  // la persona, 2026-12-25). "pauta" = metas fijas (las de la nutricionista u otras);
  // "calc" = mantención (Mifflin-St Jeor × actividad) − déficit, con proteína por kg y el
  // resto repartido entre carbos y grasa como en la pauta.
  // El plan en uso se copia a los campos de siempre del perfil (modo, metaKcal, deficit...),
  // así metas() y la web siguen igual. Al cambiar de plan, lo que valía hasta ayer queda en
  // historialMetas: los días anteriores mantienen las metas que tenían (como un registro
  // guarda su copia del alimento).
  const CAMPOS_PAUTA = ["metaKcal", "metaProt", "metaCarb", "metaGrasa"];
  const CAMPOS_CALC = ["deficit", "actividad", "protGkg"];
  const CAMPOS_METAS = ["modo"].concat(CAMPOS_PAUTA, CAMPOS_CALC);
  const copiarCampos = (o, campos) => { const out = {}; for (const k of campos) if (o[k] != null) out[k] = o[k]; return out; };

  // Los dos planes con que parte: la pauta de la nutricionista y el déficit del principio.
  function planesIniciales(p) {
    const base = Object.assign(perfilInicial(), p || {});
    return [
      Object.assign({ id: "pauta", nombre: "Pauta de la nutricionista", modo: "pauta" }, copiarCampos(base, CAMPOS_PAUTA)),
      Object.assign({ id: "deficit", nombre: "Déficit calórico", modo: "calc" }, copiarCampos(base, CAMPOS_CALC))
    ];
  }

  // Agrega los planes iniciales al perfil una sola vez. null si ya los tiene.
  function sembrarPlanes(perfil) {
    if (Array.isArray(perfil.planes)) return null;
    return Object.assign({}, perfil, { planes: planesIniciales(perfil), planActivo: perfil.modo === "calc" ? "deficit" : "pauta" });
  }

  function validarPlan(input) {
    const errores = [], advertencias = [];
    const nombre = String(input.nombre || "").trim();
    if (!nombre) errores.push("Ponle un nombre al plan");
    const modo = input.modo === "calc" ? "calc" : "pauta";
    const num = v => (v === "" || v == null ? null : Number(v));
    const plan = { nombre, modo };
    if (modo === "pauta") {
      const [k, pr, c, g] = CAMPOS_PAUTA.map(f => num(input[f]));
      if (!(k > 0)) errores.push("Indica las calorías del día");
      if (!(pr >= 0) || pr === null) errores.push("Indica la proteína del día");
      if (!(c >= 0) || c === null) errores.push("Indica los carbohidratos del día");
      if (!(g >= 0) || g === null) errores.push("Indica la grasa del día");
      Object.assign(plan, { metaKcal: k, metaProt: pr, metaCarb: c, metaGrasa: g });
      if (k > 0 && k < 1200) advertencias.push("Menos de 1.200 kcal es muy poco: revísalo con tu nutricionista");
    } else {
      const [d, a, pg] = CAMPOS_CALC.map(f => num(input[f]));
      if (d === null || !(d >= 0) || d > 1500) errores.push("El déficit va de 0 a 1.500 kcal");
      if (a === null || !(a >= 1) || a > 2.5) errores.push("El factor de actividad va de 1 a 2,5");
      if (pg === null || !(pg > 0) || pg > 3.5) errores.push("La proteína va de 0 a 3,5 g por kg");
      Object.assign(plan, { deficit: d, actividad: a, protGkg: pg });
      if (d > 750) advertencias.push("Un déficit de más de 750 kcal es fuerte: revísalo con tu nutricionista");
    }
    return resultado(errores, advertencias, plan);
  }

  // Deja en uso las metas de un plan desde la fecha dada. Lo que valía antes queda en el
  // historial para los días anteriores (si ya se cambió hoy, no hace falta otra entrada).
  function aplicarPlan(perfil, plan, fecha) {
    const hist = (perfil.historialMetas || []).filter(h => h.hasta <= fecha);
    const ultimo = hist.length ? hist[hist.length - 1].hasta : null;
    if (ultimo !== fecha) hist.push({ hasta: fecha, metas: copiarCampos(perfil, CAMPOS_METAS) });
    const campos = plan.modo === "calc" ? CAMPOS_CALC : CAMPOS_PAUTA;
    return Object.assign({}, perfil, copiarCampos(plan, campos), { modo: plan.modo, planActivo: plan.id, historialMetas: hist });
  }

  function activarPlan(perfil, planId, fecha) {
    const p = sembrarPlanes(perfil) || perfil;
    const plan = p.planes.find(x => x.id === planId);
    if (!plan) return resultado(["Ese plan ya no existe"], [], null);
    if (p.planActivo === planId) return resultado([], [], p);
    return resultado([], [], aplicarPlan(p, plan, fecha));
  }

  // Crea (sin id en el plan: se usa ctx.id) o reemplaza un plan. Si es el que está en uso,
  // sus metas nuevas cuentan desde la fecha dada; los días anteriores no cambian.
  function guardarPlan(perfil, input, ctx) {
    const r = validarPlan(input);
    if (!r.ok) return r;
    const p = sembrarPlanes(perfil) || perfil;
    const id = input.id || ctx.id;
    if (input.id && !p.planes.some(x => x.id === id)) return resultado(["Ese plan ya no existe"], [], null);
    if (p.planes.some(x => x.id !== id && x.nombre.toLowerCase() === r.valor.nombre.toLowerCase()))
      return resultado(["Ya tienes un plan con ese nombre"], [], null);
    const plan = Object.assign({ id }, r.valor);
    let out = Object.assign({}, p, { planes: input.id ? p.planes.map(x => (x.id === id ? plan : x)) : p.planes.concat([plan]) });
    if (out.planActivo === id) out = aplicarPlan(out, plan, ctx.fecha);
    return resultado([], r.advertencias, out);
  }

  function borrarPlan(perfil, planId) {
    const p = sembrarPlanes(perfil) || perfil;
    if (p.planActivo === planId) return resultado(["Es el plan en uso: cambia a otro antes de borrarlo"], [], null);
    return resultado([], [], Object.assign({}, p, { planes: p.planes.filter(x => x.id !== planId) }));
  }

  // Las metas de un día: las del plan que estaba en uso ese día.
  function metasDia(perfil, fecha) {
    const h = (perfil.historialMetas || []).find(x => fecha < x.hasta);
    return metas(h ? Object.assign({}, perfil, h.metas) : perfil);
  }

  // Las metas que daría un plan con este perfil (para mostrarlo sin ponerlo en uso).
  function metasPlan(perfil, plan) {
    return metas(Object.assign({}, perfil, copiarCampos(plan, plan.modo === "calc" ? CAMPOS_CALC : CAMPOS_PAUTA), { modo: plan.modo }));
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
  // entrada: { fecha, foodId, gramos, estado, hora?, plato? } ; ctx: { alimentos, id }
  // hora: "HH:MM" en que se anotó (la app la redondea con horaRedondeada).
  // plato: { id, nombre } si el alimento se anotó como parte de un plato; los registros
  // con el mismo plato.id se muestran juntos. Ambos son opcionales: los registros
  // viejos no los tienen y siguen valiendo igual.
  function registrarComida(entrada, ctx) {
    const errores = [], advertencias = [];
    const alimento = ctx.alimentos.find(a => a.id === entrada.foodId);
    const gramos = Number(entrada.gramos);
    let estado = entrada.estado === "crudo" ? "crudo" : "cocido";

    if (!alimento) errores.push("Elige un alimento");
    if (!isFinite(gramos) || gramos <= 0 || gramos > GRAMOS_MAX) errores.push("Ingresa gramos válidos");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(entrada.fecha || "")) errores.push("Fecha no válida");
    if (entrada.hora != null && !esHora(entrada.hora)) errores.push("Hora no válida");
    const plato = entrada.plato;
    if (plato != null && !(plato && typeof plato.id === "string" && plato.id && typeof plato.nombre === "string" && plato.nombre.trim()))
      errores.push("Plato no válido");
    if (alimento && estado === "crudo" && !alimento.factorCocido) {
      estado = "cocido";
      advertencias.push("Este alimento no tiene factor crudo→cocido; se anotó como cocido");
    }
    const r = alimento && { id: ctx.id, fecha: entrada.fecha, foodId: entrada.foodId, gramos, estado, alimento: fotoAlimento(alimento) };
    if (r && entrada.hora != null) r.hora = entrada.hora;
    if (r && plato != null) r.plato = { id: plato.id, nombre: plato.nombre.trim() };
    return resultado(errores, advertencias, r);
  }

  /* ---------- Hora y lista del día ---------- */

  const esHora = h => typeof h === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(h);
  const dosDigitos = n => String(n).padStart(2, "0");

  // La hora que se guarda al anotar: la media hora más cercana ("08:00", "08:30").
  // Lo que pasa de las 23:45 se queda en "23:30", para no cambiar de día.
  // Recibe horas y minutos (no lee el reloj).
  function horaRedondeada(horas, minutos) {
    const total = Math.min(Math.round((horas * 60 + minutos) / 30) * 30, 23 * 60 + 30);
    return `${dosDigitos(Math.floor(total / 60))}:${dosDigitos(total % 60)}`;
  }

  // La hora que escribe la persona, redondeada igual que la de por defecto ("16:15" →
  // "16:30", "16:14" → "16:00"). Acepta "16:15", "16.15", "16,15", "16h15", "16 15",
  // "1615", "915" y solo la hora ("16"). Devuelve null si no es una hora del día.
  function leerHora(texto) {
    const t = String(texto == null ? "" : texto).trim().toLowerCase();
    let m = t.match(/^(\d{1,2})\s*(?:[:.,h ]\s*(\d{1,2})?)?$/);
    if (!m) m = t.match(/^(\d{1,2})(\d{2})$/);
    if (!m) return null;
    const horas = Number(m[1]), minutos = m[2] == null ? 0 : Number(m[2]);
    if (horas > 23 || minutos > 59) return null;
    return horaRedondeada(horas, minutos);
  }

  // Lo anotado en un día, como lo muestra Hoy: bloques por hora (de la más temprana a
  // la más tarde) y, dentro de cada uno, alimentos sueltos y platos (los registros con
  // el mismo plato.id juntos), en el orden en que se anotaron. Los registros sin hora
  // (anteriores a este cambio) van en un bloque con hora null, al principio.
  function agruparDia(registros, fecha) {
    const bloques = new Map();
    for (const r of registros) {
      if (r.fecha !== fecha) continue;
      const hora = esHora(r.hora) ? r.hora : null;
      if (!bloques.has(hora)) bloques.set(hora, []);
      const items = bloques.get(hora);
      const pid = r.plato && r.plato.id;
      const previo = pid ? items.find(it => it.tipo === "plato" && it.plato.id === pid) : null;
      if (previo) previo.registros.push(r);
      else if (pid) items.push({ tipo: "plato", plato: { id: pid, nombre: r.plato.nombre }, registros: [r] });
      else items.push({ tipo: "alimento", registro: r });
    }
    return [...bloques.entries()]
      .sort(([a], [b]) => (a === b ? 0 : a === null ? -1 : b === null ? 1 : a < b ? -1 : 1))
      .map(([hora, items]) => ({ hora, items }));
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

  /* ---------- Peso ---------- */

  const PESO_MIN = 30, PESO_MAX = 250;

  // Anota un peso. Un día tiene un solo peso anotado a mano: si ya había uno en esa
  // fecha, se reemplaza (los que traen nota, como el del InBody, se mantienen).
  // Devuelve la lista nueva; no modifica la entrada.
  function registrarPeso(pesos, entrada, ctx) {
    const errores = [];
    const kg = Number(entrada.kg);
    if (!isFinite(kg) || kg < PESO_MIN || kg > PESO_MAX) errores.push("Ingresa un peso válido");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(entrada.fecha || "")) errores.push("Fecha no válida");
    const lista = pesos.filter(w => w.fecha !== entrada.fecha || w.nota).concat([{ id: ctx.id, fecha: entrada.fecha, kg }]);
    return resultado(errores, [], lista);
  }

  // Cuánto se lleva desde el punto de partida (el InBody) hacia el peso objetivo.
  // null si no hay pesos anotados.
  function progresoPeso(pesos, partida, objetivo) {
    const ordenados = pesos.slice().sort((a, b) => b.fecha.localeCompare(a.fecha));
    const actual = ordenados[0];
    if (!actual) return null;
    const bajado = partida - actual.kg, falta = actual.kg - objetivo;
    const pct = partida > objetivo ? Math.max(0, Math.min(100, bajado / (partida - objetivo) * 100)) : 0;
    return { actual, bajado, falta, pct, ordenados };
  }

  /* ---------- Plan de la nutricionista ---------- */

  // El InBody del 7 dic 2026 y la pauta con sus opciones de comida, tal como los
  // entregó la nutricionista. Es dato, no cálculo: la app no los recalcula ni los
  // contradice. Lo comparten la web y el teléfono; una prueba falla si el texto de
  // la pestaña Plan de la web se aparta de esto.
  const PLAN = {
    inbody: {
      fecha: "2026-12-07", peso: 73.7, objetivo: 68, grasaPct: 21.5, grasaKg: 15.9, musculo: 32.8,
      objetivoNota: "−5,7 kg de grasa, 0 músculo", imc: 25.8,
      visceral: { valor: 7, ref: "rango 1–9", alto: false },
      cinturaCadera: { valor: 0.94, ref: "ref 0,80–0,90", alto: true },
      troncoKg: 8.9, troncoPct: 222, tmb: 1619, puntaje: 78
    },
    nota: "5 tiempos de comida, sin pasar más de 4 horas sin comer. Los cereales se pesan cocidos y las carnes crudas.",
    comidas: [
      { titulo: "Desayuno y once", elegir: true, numerada: true, opciones: [
        "2 reb. pan integral + 1 cdta mermelada sin azúcar + 1 cda queso cottage + 200–300 ml leche protein + 1 fruta",
        "½ marraqueta + 1 cda palta u 8 aceitunas + 2 láminas pechuga de pollo + infusión",
        "2 reb. pan integral + 1 lámina queso + 2 huevos revueltos + 200–300 ml leche protein",
        "3 cdas granola + 1 yogurt protein (o 200 ml leche protein) + 1 fruta + 100 g berries + infusión",
        "Batido: ½ taza avena + ½ taza leche semi/descremada + 1 fruta + 1 scoop proteína (+ 1 cdta mantequilla de maní opcional)",
        "2 reb. pan integral + 1 cdta mermelada sin azúcar + 2 reb. quesillo + 200–300 ml leche protein",
        "½ marraqueta + 1 lámina queso + 2 láminas pechuga de pollo + 350–400 ml leche protein",
        "2 reb. pan integral + 1 cda palta + 2 huevos + infusión",
        "2 reb. pan integral + ½ lata atún con 1 yogurt natural + 1 cda palta + mostaza + hojas verdes + infusión",
        "7 galletas de salvado + omelette (3 huevos + 2 porc. verduras + mostaza) + infusión",
        "½ marraqueta + 2 láminas pechuga + 2 reb. quesillo + hojas verdes + tomate + 6 aceitunas",
        "2 panqueques (80 g avena + 2 huevos + 200 ml leche protein) + relleno sin azúcar + infusión",
        "Porridge 60 g avena + 1 fruta + 1 cda chía + 2 huevos + 1 yogurt griego + infusión",
        "1 fajita L + 2 huevos + 2 láminas pechuga + infusión + 1 fruta",
        "4 galletas de arroz + 2 cdtas mantequilla de maní + 200–300 ml leche protein + 1 fruta",
        "2 reb. pan integral + 1 lámina queso + tomate + 2 láminas pechuga + infusión",
        "2 reb. pan integral + 100 g pollo + 1 cda palta + mostaza + hojas verdes + tomate + infusión"
      ] },
      { titulo: "Merienda mañana o tarde", elegir: true, numerada: false, opciones: [
        "1 yogurt semidescremado o protein + 1 barrita de cereal",
        "1 fruta + 1 jalea sin azúcar + 1 yogurt protein",
        "1 fruta + 1 cdta mantequilla de maní",
        "200 ml leche protein + 1 puñado de frutos secos sin sal",
        "2 galletas de arroz + 1 cda mermelada o manjar sin azúcar",
        "1 barrita de proteína",
        "1 manzana verde + 1 cda mantequilla de maní, almendras o avellanas",
        "120 g flan o sémola con leche descremada y endulzante",
        "1 yogurt + 200 g berries",
        "1½ taza de palomitas sin azúcar",
        "1 panqueque de avena + 1 cdta manjar o mermelada sin azúcar"
      ] },
      { titulo: "Almuerzo", elegir: true, numerada: true, opciones: [
        "Carne magra: 240 g pollo o pavo (crudo) + ¾ taza arroz integral (100 g) + 3 porc. verduras + 1 cdta aceite de oliva",
        "Legumbres: 2 hamburguesas de legumbres o 1½ taza lentejas + 1 huevo + ¾ taza quinoa (100 g) + 3 porc. verduras + 1 cdta aceite",
        "Pescado: 240 g pescado + ¾ taza cuscús (100 g) + 3 porc. verduras + 1 cdta aceite",
        "Vacuno: 160 g vacuno magro + 2 huevos + ¾ taza fideos integrales (100 g) + 2½ porc. verduras + 1 cdta aceite"
      ] },
      { titulo: "Cena", elegir: true, numerada: true, opciones: [
        "6 albóndigas pequeñas (carne molida 4%) + ¾ taza fideos integrales + 2 porc. verduras + 1 cdta aceite",
        "2 hamburguesas de jurel con sofrito + 2 papas medianas + 2 porc. verduras + 1 cdta aceite",
        "1 bowl crema de legumbres + ½ marraqueta integral tostada + 2 porc. verduras + 1 cdta aceite",
        "240 g pechuga de pollo + 1 taza choclo + 2 porc. verduras + 1 cdta aceite"
      ], nota: "Cortes magros: vacuno lomo liso, filete, posta negra/rosada, pollo ganso · cerdo filete, posta, pulpa, lomo centro." },
      { titulo: "Hidratación, suplementos y entreno", elegir: false, numerada: false, opciones: [
        "Agua: 2,4–3 L al día como mínimo; 500 ml extra después de entrenar.",
        "Omega 3 (800 EPA / 400 DHA): 2 cápsulas con las comidas.",
        "Magnesio bisglicinato (200–300 mg): 1 cápsula 1 hora antes de dormir.",
        "Cúrcuma + jengibre + pimienta (500 mg): 1 cápsula en la mañana, antes del desayuno.",
        "Post entreno (no puede faltar): proteína de alto valor biológico + carbohidratos complejos.",
        "Pre entreno: opcional si el objetivo es composición corporal; si comes, carbohidratos simples y poca fibra o grasa."
      ] }
    ]
  };

  function planNutricionista() { return JSON.parse(JSON.stringify(PLAN)); }

  // Las opciones de la pauta que se pueden armar con el catálogo inicial, como platos
  // (menús) listos para anotar. El número es el de la opción en la pauta. Supuestos:
  // las carnes van crudas como las pesa la pauta (el factor las pasa a cocido);
  // 1 reb. pan integral = 30 g, ½ marraqueta = 50 g, 1 lámina de queso = 20 g de
  // mantecoso, 2 láminas de pechuga = 30 g de pollo cocido, 1 huevo = 55 g,
  // 1 reb. quesillo = 30 g, 1 cda palta = 15 g, ½ lata de atún = 60 g, 1 cdta
  // aceite = 5 g, 1 porción de verduras = 80 g de brócoli, 1½ taza lentejas = 300 g.
  // Infusión, mostaza, hojas verdes, tomate, mermelada y relleno sin azúcar casi
  // no aportan y quedan fuera. Las opciones con fruta, granola, galletas, cuscús,
  // fideos integrales, choclo, jurel u otro alimento que no está en el catálogo
  // no se arman.
  const PLATOS_PAUTA = [
    ["pauta-desayuno-2", "Desayuno 2 · ½ marraqueta, palta y pollo", [["pan",50],["palta",15],["pollo",30]]],
    ["pauta-desayuno-3", "Desayuno 3 · pan integral, queso, 2 huevos y leche", [["panintegral",60],["mantecoso",20],["huevo",110],["lecheprotein",250]]],
    ["pauta-desayuno-6", "Desayuno 6 · pan integral, quesillo y leche", [["panintegral",60],["quesillo",60],["lecheprotein",250]]],
    ["pauta-desayuno-7", "Desayuno 7 · ½ marraqueta, queso, pollo y leche", [["pan",50],["mantecoso",20],["pollo",30],["lecheprotein",375]]],
    ["pauta-desayuno-8", "Desayuno 8 · pan integral, palta y 2 huevos", [["panintegral",60],["palta",15],["huevo",110]]],
    ["pauta-desayuno-9", "Desayuno 9 · pan integral, atún, yogur y palta", [["panintegral",60],["atun",60],["yogur",150],["palta",15]]],
    ["pauta-desayuno-12", "Desayuno 12 · panqueques de avena, huevo y leche", [["avena",80],["huevo",110],["lecheprotein",200]]],
    ["pauta-desayuno-16", "Desayuno 16 · pan integral, queso y pollo", [["panintegral",60],["mantecoso",20],["pollo",30]]],
    ["pauta-desayuno-17", "Desayuno 17 · pan integral, pollo y palta", [["panintegral",60],["pollo",75],["palta",15]]],
    ["pauta-almuerzo-1", "Almuerzo 1 · pollo, arroz integral y verduras", [["pollo",180],["arrozintegral",100],["brocoli",240],["aceite",5]]],
    ["pauta-almuerzo-2", "Almuerzo 2 · lentejas, huevo, quinoa y verduras", [["lentejas",300],["huevo",55],["quinoa",100],["brocoli",240],["aceite",5]]]
  ];
  function platosPauta() {
    return PLATOS_PAUTA.map(([id, nombre, items]) =>
      ({ id, nombre, items: items.map(([foodId, gramos, estado]) => ({ foodId, gramos, estado: estado || "cocido" })) }));
  }

  // Los platos de la pauta entran una sola vez a los menús (marca platosPautaSembrados
  // en el perfil, como el peso del InBody), así borrar uno no lo hace volver. No pisa
  // nada: se salta el que ya está (mismo id o mismo nombre) y el que usa un alimento
  // que la persona ya no tiene. Devuelve null si no hay nada que cambiar.
  function sembrarPlatosPauta(menus, alimentos, perfil) {
    if (perfil.platosPautaSembrados) return null;
    const ids = new Set(alimentos.map(a => a.id));
    const nuevos = platosPauta().filter(p =>
      p.items.every(it => ids.has(it.foodId)) &&
      !menus.some(m => m.id === p.id || m.nombre.toLowerCase() === p.nombre.toLowerCase()));
    return { menus: menus.concat(nuevos), profile: Object.assign({}, perfil, { platosPautaSembrados: true }) };
  }

  // Los platos van en peso cocido (pedido de la persona: "la carne debe ir cocida"). Pasa
  // cada alimento guardado en crudo a su peso cocido con el factor del alimento, así el
  // plato aporta lo mismo. Sin factor (o sin el alimento), crudo ya se contaba como cocido:
  // solo cambia la marca. Lo anotado no se toca. Devuelve null si no hay nada que cambiar.
  function menusEnCocido(menus, alimentos) {
    if (!menus.some(m => m.items.some(it => it.estado === "crudo"))) return null;
    return menus.map(m => !m.items.some(it => it.estado === "crudo") ? m : Object.assign({}, m, {
      items: m.items.map(it => it.estado !== "crudo" ? it : {
        foodId: it.foodId, estado: "cocido",
        gramos: Math.round(gramosCocidos(alimentos.find(a => a.id === it.foodId), it.gramos, "crudo") * 10) / 10
      })
    }));
  }

  // El peso del InBody se agrega una sola vez a la lista de pesos (marca weightsSeeded
  // en el perfil, como hacía la web), así borrarlo después no lo hace volver.
  // Devuelve null si no hay nada que cambiar.
  function sembrarPesoInBody(pesos, perfil) {
    if (perfil.weightsSeeded) return null;
    const ib = PLAN.inbody;
    const nuevos = pesos.some(w => w.fecha === ib.fecha) ? pesos.slice()
      : pesos.concat([{ id: "inbody-" + ib.fecha, fecha: ib.fecha, kg: ib.peso, nota: "InBody" }]);
    return { weights: nuevos, profile: Object.assign({}, perfil, { weightsSeeded: true }) };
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

  return { metas, gramosCocidos, nutrientes, nutrientesRegistro, totalesDia, congelarRegistros, horaRedondeada, leerHora, agruparDia, editarRegistro, validarMenu, simularPlato, registrarComida, validarAlimento, alimentosIniciales, perfilInicial, armarRespaldo, leerRespaldo, registrarPeso, progresoPeso, planNutricionista, sembrarPesoInBody, platosPauta, sembrarPlatosPauta, menusEnCocido, planesIniciales, sembrarPlanes, validarPlan, activarPlan, guardarPlan, borrarPlan, metasDia, metasPlan, GRAMOS_MAX };
});
