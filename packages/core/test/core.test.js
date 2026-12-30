const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const C = require("../core.js");

const pollo = { id: "pollo", nombre: "Pechuga de pollo cocida", kcal: 165, prot: 31, carb: 0, grasa: 3.6, factorCocido: 0.75 };
const arroz = { id: "arrozintegral", nombre: "Arroz integral cocido", kcal: 123, prot: 2.7, carb: 25.6, grasa: 1 };
const alimentos = [pollo, arroz];
const perfilPauta = { sexo: "M", edad: 38, peso: 73.7, estatura: 169, actividad: 1.4, deficit: 350, protGkg: 1.8,
  modo: "pauta", metaKcal: 2000, metaProt: 135, metaCarb: 235, metaGrasa: 65 };
const cerca = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≠ ${b}`);

test("en modo pauta mandan las metas de la nutricionista", () => {
  const m = C.metas(perfilPauta);
  assert.deepEqual([m.kcal, m.prot, m.carb, m.grasa, m.pauta], [2000, 135, 235, 65, true]);
});

test("en modo cálculo: Mifflin-St Jeor × actividad − déficit", () => {
  const m = C.metas(Object.assign({}, perfilPauta, { modo: "calc" }));
  cerca(m.tmb, 10 * 73.7 + 6.25 * 169 - 5 * 38 + 5);
  cerca(m.kcal, m.tmb * 1.4 - 350);
  cerca(m.prot, 73.7 * 1.8);
  // Lo que queda después de la proteína, repartido como en la pauta (235 g carbos / 65 g grasa).
  cerca(m.carb * 4 + m.grasa * 9 + m.prot * 4, m.kcal);
  cerca((m.carb * 4) / (m.grasa * 9), (235 * 4) / (65 * 9));
  assert.deepEqual([Math.round(m.kcal), Math.round(m.prot), Math.round(m.carb), Math.round(m.grasa)], [1902, 133, 211, 58]);
});

test("120 g de pollo crudo son 90 g cocidos", () => {
  const n = C.nutrientes(pollo, 120, "crudo");
  cerca(n.g, 90); cerca(n.kcal, 148.5); cerca(n.prot, 27.9);
});

test("sin factor, crudo se calcula como cocido", () => {
  cerca(C.nutrientes(arroz, 100, "crudo").kcal, 123);
});

test("totales del día suman solo esa fecha, desde la copia congelada", () => {
  const reg = (fecha, foodId, gramos, estado) => C.registrarComida({ fecha, foodId, gramos, estado }, { alimentos, id: "x" }).valor;
  const log = [reg("2026-12-15", "pollo", 120, "crudo"), reg("2026-12-15", "arrozintegral", 100, "cocido"),
    { fecha: "2026-12-15", foodId: "huerfano", gramos: 100, estado: "cocido" }, reg("2026-12-14", "pollo", 500, "cocido")];
  const t = C.totalesDia(log, "2026-12-15");
  cerca(t.kcal, 148.5 + 123); cerca(t.prot, 27.9 + 2.7);
});

test("armar el plato: lo que aporta y cuánto queda del día", () => {
  const m = C.metas(perfilPauta);
  const s = C.simularPlato({ kcal: 1000, prot: 60, carb: 100, grasa: 30 }, m,
    [{ alimento: pollo, gramos: 120, estado: "crudo" }, { alimento: arroz, gramos: 100, estado: "cocido" }]);
  cerca(s.plato.kcal, 271.5);
  cerca(s.restante.kcal, 2000 - 1271.5);
  cerca(s.restante.prot, 135 - 60 - 30.6);
});

test("armar el plato y registrarlo dan la misma cuenta", () => {
  const r = C.registrarComida({ fecha: "2026-12-15", foodId: "pollo", gramos: 120, estado: "crudo" }, { alimentos, id: "x" });
  const s = C.simularPlato({ kcal: 0, prot: 0, carb: 0, grasa: 0 }, C.metas(perfilPauta), [{ alimento: pollo, gramos: 120, estado: "crudo" }]);
  cerca(C.totalesDia([r.valor], "2026-12-15").kcal, s.plato.kcal);
});

test("registrar una comida válida", () => {
  const r = C.registrarComida({ fecha: "2026-12-15", foodId: "pollo", gramos: 120, estado: "crudo" }, { alimentos, id: "abc" });
  assert.equal(r.ok, true);
  assert.deepEqual(r.valor, { id: "abc", fecha: "2026-12-15", foodId: "pollo", gramos: 120, estado: "crudo",
    alimento: { nombre: "Pechuga de pollo cocida", kcal: 165, prot: 31, carb: 0, grasa: 3.6, factorCocido: 0.75 } });
});

test("registrar rechaza gramos, alimento o fecha inválidos", () => {
  const base = { fecha: "2026-12-15", foodId: "pollo", gramos: 120, estado: "cocido" };
  for (const [cambio, msg] of [[{ gramos: 0 }, "Ingresa gramos válidos"], [{ gramos: 5001 }, "Ingresa gramos válidos"],
    [{ gramos: null }, "Ingresa gramos válidos"], [{ foodId: "nada" }, "Elige un alimento"], [{ fecha: "15/12" }, "Fecha no válida"]]) {
    const r = C.registrarComida(Object.assign({}, base, cambio), { alimentos, id: "x" });
    assert.equal(r.ok, false); assert.deepEqual(r.errores, [msg]); assert.equal(r.valor, null);
  }
});

test("crudo sin factor se acepta con advertencia, como cocido", () => {
  const r = C.registrarComida({ fecha: "2026-12-15", foodId: "arrozintegral", gramos: 80, estado: "crudo" }, { alimentos, id: "x" });
  assert.equal(r.ok, true); assert.equal(r.valor.estado, "cocido"); assert.equal(r.advertencias.length, 1);
});

test("validar alimento", () => {
  assert.equal(C.validarAlimento({ nombre: "Quesillo", kcal: 100, prot: 13 }).ok, true);
  assert.deepEqual(C.validarAlimento({ nombre: " ", kcal: null, prot: -1, factorCocido: 4 }).errores,
    ["Falta el nombre", "Indica las kcal por 100 g", "Indica la proteína por 100 g", "El factor debe estar entre 0 y 3"]);
  const v = C.validarAlimento({ nombre: " Pavo ", kcal: 135, prot: 30, carb: null, factorCocido: 0.75, porcion: null }).valor;
  assert.deepEqual(v, { nombre: "Pavo", kcal: 135, prot: 30, carb: 0, grasa: 0, factorCocido: 0.75 });
});

test("el core no toca el entorno (DOM, almacenamiento, reloj)", () => {
  const src = fs.readFileSync(path.join(__dirname, "..", "core.js"), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
  for (const prohibido of ["document", "localStorage", "window", "new Date", "Date.now", "process.env", "crypto"])
    assert.ok(!src.includes(prohibido), `core.js usa ${prohibido}`);
});

/* ---------- Fase 2: registros congelados ---------- */

// La cuenta que hacía la app antes de la Fase 2: siempre con el catálogo actual.
function totalesViejos(log, cat, fecha) {
  const t = { kcal: 0, prot: 0, carb: 0, grasa: 0 };
  log.filter(r => r.fecha === fecha).forEach(r => {
    const a = cat.find(x => x.id === r.foodId); if (!a) return;
    const n = C.nutrientes(a, r.gramos, r.estado); t.kcal += n.kcal; t.prot += n.prot; t.carb += n.carb; t.grasa += n.grasa;
  });
  return t;
}
const logViejo = [
  { id: "1", fecha: "2026-12-10", foodId: "pollo", gramos: 150, estado: "crudo" },
  { id: "2", fecha: "2026-12-10", foodId: "arrozintegral", gramos: 120, estado: "cocido" },
  { id: "3", fecha: "2026-12-11", foodId: "pollo", gramos: 100, estado: "cocido" },
  { id: "4", fecha: "2026-12-11", foodId: "huerfano", gramos: 80, estado: "cocido" }
];

test("replay: congelar no mueve ningún total respecto de lo que la app mostraba", () => {
  const { registros, migrados, huerfanos } = C.congelarRegistros(logViejo, alimentos);
  assert.equal(migrados, 3); assert.equal(huerfanos, 1);
  for (const fecha of ["2026-12-10", "2026-12-11"]) {
    const a = totalesViejos(logViejo, alimentos, fecha), b = C.totalesDia(registros, fecha);
    for (const k of ["kcal", "prot", "carb", "grasa"]) cerca(b[k], a[k]);
  }
});

test("congelar es idempotente y no modifica la entrada", () => {
  const copia = JSON.parse(JSON.stringify(logViejo));
  const una = C.congelarRegistros(logViejo, alimentos).registros;
  const dos = C.congelarRegistros(una, alimentos);
  assert.deepEqual(dos.registros, una); assert.equal(dos.migrados, 0);
  assert.deepEqual(logViejo, copia);
});

test("editar un alimento después no cambia lo ya registrado", () => {
  const r = C.registrarComida({ fecha: "2026-12-15", foodId: "pollo", gramos: 120, estado: "crudo" }, { alimentos, id: "x" }).valor;
  const catNuevo = [Object.assign({}, pollo, { kcal: 999, prot: 1 }), arroz];
  const log = C.congelarRegistros([r], catNuevo).registros;
  cerca(C.totalesDia(log, "2026-12-15").kcal, 148.5);
  const r2 = C.registrarComida({ fecha: "2026-12-16", foodId: "pollo", gramos: 100, estado: "cocido" }, { alimentos: catNuevo, id: "y" }).valor;
  cerca(C.totalesDia([r2], "2026-12-16").kcal, 999);
});

test("editar un registro de a uno guarda qué campos corrigió la persona", () => {
  const r = C.registrarComida({ fecha: "2026-12-15", foodId: "pollo", gramos: 120, estado: "crudo" }, { alimentos, id: "x" }).valor;
  const e = C.editarRegistro(r, { gramos: 160, kcal: 165, prot: 30 });
  assert.equal(e.ok, true);
  assert.deepEqual(e.valor.corregidos, ["gramos", "prot"]);
  cerca(C.nutrientesRegistro(e.valor).prot, 160 * 0.75 * 0.30);
  assert.equal(r.gramos, 120); assert.equal(r.alimento.prot, 31);
  const e2 = C.editarRegistro(e.valor, { fecha: "2026-12-14" });
  assert.deepEqual(e2.valor.corregidos, ["gramos", "prot", "fecha"]);
});

test("editar un registro rechaza valores inválidos y avisa crudo sin factor", () => {
  const r = C.registrarComida({ fecha: "2026-12-15", foodId: "arrozintegral", gramos: 100, estado: "cocido" }, { alimentos, id: "x" }).valor;
  assert.deepEqual(C.editarRegistro(r, { gramos: -1, kcal: "x" }).errores, ["Ingresa gramos válidos", "Valor no válido: kcal"]);
  const e = C.editarRegistro(r, { estado: "crudo" });
  assert.equal(e.ok, true); assert.equal(e.valor.estado, "cocido"); assert.equal(e.advertencias.length, 1);
});

/* ---------- Menús ---------- */

test("un menú guarda alimento, gramos y estado, sin nutrientes", () => {
  const r = C.validarMenu({ id: "m1", nombre: "  Almuerzo pollo ", items: [{ foodId: "pollo", gramos: 120, estado: "crudo", id: "x" }, { foodId: "arrozintegral", gramos: "150" }] }, { alimentos, menus: [] });
  assert.equal(r.ok, true);
  assert.deepEqual(r.valor, { id: "m1", nombre: "Almuerzo pollo", items: [{ foodId: "pollo", gramos: 120, estado: "crudo" }, { foodId: "arrozintegral", gramos: 150, estado: "cocido" }] });
});

test("un menú necesita nombre y al menos un alimento que exista", () => {
  assert.deepEqual(C.validarMenu({ nombre: "", items: [] }, { alimentos }).errores, ["Ponle nombre al menú", "El plato está vacío"]);
  const r = C.validarMenu({ nombre: "X", items: [{ foodId: "pollo", gramos: 100 }, { foodId: "borrado", gramos: 50 }] }, { alimentos });
  assert.equal(r.ok, true); assert.equal(r.valor.items.length, 1); assert.equal(r.advertencias.length, 1);
});

test("un menú con el mismo nombre avisa que reemplaza", () => {
  const r = C.validarMenu({ id: "nuevo", nombre: "almuerzo", items: [{ foodId: "pollo", gramos: 100 }] }, { alimentos, menus: [{ id: "viejo", nombre: "Almuerzo" }] });
  assert.equal(r.ok, true); assert.deepEqual(r.advertencias, ["Ya había un menú con ese nombre; se reemplazó"]);
});

/* ---------- Contrato de tipos ---------- */

test("index.d.ts declara exactamente lo que exporta core.js", () => {
  const dts = fs.readFileSync(path.join(__dirname, "..", "index.d.ts"), "utf8");
  const declarados = [...dts.matchAll(/^export (?:function|const) (\w+)/gm)].map(m => m[1]).sort();
  assert.deepEqual(declarados, Object.keys(C).sort());
});

/* ---------- Catálogo inicial ---------- */

test("el catálogo inicial tiene ids únicos y valores válidos", () => {
  const cat = C.alimentosIniciales();
  assert.equal(new Set(cat.map(a => a.id)).size, cat.length);
  for (const a of cat) assert.equal(C.validarAlimento(a).ok, true, a.id);
  assert.equal(cat.find(a => a.id === "pollo").porcion, 120);
});

test("el catálogo y el perfil iniciales se entregan como copias", () => {
  C.alimentosIniciales()[0].kcal = -1; C.perfilInicial().metaKcal = 0;
  assert.notEqual(C.alimentosIniciales()[0].kcal, -1);
  assert.equal(C.perfilInicial().metaKcal, 2000);
});

/* ---------- Respaldo ---------- */

// Lo que hacía la web al importar antes de que la lectura pasara al core.
function importarViejo(texto, estado) {
  const d = JSON.parse(texto);
  if (!d || typeof d !== "object" || !Array.isArray(d.foods) || !Array.isArray(d.log)) throw new Error("formato");
  const s = Object.assign({}, estado);
  s.profile = Object.assign({}, C.perfilInicial(), d.profile || {});
  s.foods = d.foods; s.log = C.congelarRegistros(d.log, d.foods).registros; s.weights = Array.isArray(d.weights) ? d.weights : [];
  if (Array.isArray(d.menus)) s.menus = d.menus;
  return s;
}
const estadoPrevio = { profile: C.perfilInicial(), foods: alimentos, log: [], weights: [], menus: [{ id: "m0", nombre: "Previo", items: [] }] };

test("replay: leer un respaldo deja el mismo estado que la importación vieja de la web", () => {
  const casos = [
    { version: 2, profile: { peso: 72 }, foods: alimentos, log: logViejo, weights: [{ id: "w", fecha: "2026-12-07", kg: 73.7 }], menus: [] },
    { foods: alimentos, log: logViejo },                       // respaldo antiguo: sin perfil, peso ni menús
    C.armarRespaldo({ profile: C.perfilInicial(), foods: alimentos, log: C.congelarRegistros(logViejo, alimentos).registros, weights: [], menus: estadoPrevio.menus }, "2026-12-16T00:00:00Z")
  ];
  for (const caso of casos) {
    const texto = JSON.stringify(caso);
    const r = C.leerRespaldo(texto);
    assert.equal(r.ok, true);
    const nuevo = Object.assign({}, estadoPrevio, r.valor, { menus: r.valor.menus || estadoPrevio.menus });
    assert.deepEqual(nuevo, importarViejo(texto, estadoPrevio));
  }
});

test("un respaldo sin alimentos o registro, o que no es JSON, no se lee", () => {
  for (const malo of ["{", "null", "[]", JSON.stringify({ foods: [] }), JSON.stringify({ log: [] })])
    assert.deepEqual(C.leerRespaldo(malo).errores, ["Archivo no válido"]);
});

test("un respaldo informa los registros huérfanos", () => {
  const r = C.leerRespaldo({ foods: alimentos, log: logViejo });
  assert.equal(r.advertencias.length, 1);
});

/* ---------- Peso ---------- */

// La cuenta que hacía la web antes de pasar al core (renderWeights / wAdd).
function webViejaAgregar(weights, fecha, kg, id) {
  if (!kg || kg < 30 || kg > 250) return null;
  const w = weights.filter(x => x.fecha !== fecha || x.nota);
  w.push({ id, fecha, kg });
  return w;
}
function webViejaProgreso(weights, start, target) {
  const ws = [...weights].sort((a, b) => b.fecha.localeCompare(a.fecha));
  const last = ws[0];
  if (!last) return null;
  const bajado = start - last.kg, falta = last.kg - target;
  return { last, bajado, falta, pct: Math.max(0, Math.min(100, bajado / (start - target) * 100)), ws };
}

test("replay: registrarPeso y progresoPeso dan lo mismo que la web vieja", () => {
  const casos = [
    [[], "2026-12-14", 73.2],
    [[{ id: "ib", fecha: "2026-12-07", kg: 73.7, nota: "InBody" }], "2026-12-07", 73.5], // el del InBody se mantiene
    [[{ id: "a", fecha: "2026-12-14", kg: 73.2 }], "2026-12-14", 72.9],                     // mismo día: reemplaza
    [[{ id: "a", fecha: "2026-12-14", kg: 73.2 }, { id: "b", fecha: "2026-12-21", kg: 72.4 }], "2026-12-10", 74.1],
    [[], "2026-12-14", 66.5],                                                                // pasado de la meta
    [[], "2026-12-14", 29], [[], "2026-12-14", 251], [[], "2026-12-14", 0]                   // inválidos
  ];
  for (const [pesos, fecha, kg] of casos) {
    const vieja = webViejaAgregar(pesos, fecha, kg, "nuevo");
    const r = C.registrarPeso(pesos, { fecha, kg }, { id: "nuevo" });
    assert.equal(r.ok, vieja !== null, `${fecha} ${kg}`);
    if (!vieja) { assert.deepEqual(r.errores, ["Ingresa un peso válido"]); continue; }
    assert.deepEqual(r.valor, vieja);
    const pv = webViejaProgreso(vieja, 73.7, 68), pn = C.progresoPeso(r.valor, 73.7, 68);
    assert.deepEqual({ actual: pn.actual, bajado: pn.bajado, falta: pn.falta, pct: pn.pct, ordenados: pn.ordenados },
      { actual: pv.last, bajado: pv.bajado, falta: pv.falta, pct: pv.pct, ordenados: pv.ws });
  }
  assert.equal(C.progresoPeso([], 73.7, 68), null);
});

test("registrarPeso no toca la lista que recibe y rechaza una fecha mala", () => {
  const pesos = [{ id: "a", fecha: "2026-12-14", kg: 73.2 }];
  C.registrarPeso(pesos, { fecha: "2026-12-14", kg: 72 }, { id: "b" });
  assert.deepEqual(pesos, [{ id: "a", fecha: "2026-12-14", kg: 73.2 }]);
  assert.deepEqual(C.registrarPeso([], { fecha: "14/12", kg: 72 }, { id: "b" }).errores, ["Fecha no válida"]);
});

test("el peso del InBody se siembra una sola vez, igual que la web vieja", () => {
  const perfil = C.perfilInicial();
  const s = C.sembrarPesoInBody([], perfil);
  assert.deepEqual(s.weights, [{ id: "inbody-2026-12-07", fecha: "2026-12-07", kg: 73.7, nota: "InBody" }]);
  assert.equal(s.profile.weightsSeeded, true);
  assert.equal(perfil.weightsSeeded, undefined);
  // Si ya había un peso ese día no se duplica; si ya se sembró (y se borró) no vuelve.
  assert.equal(C.sembrarPesoInBody([{ id: "x", fecha: "2026-12-07", kg: 74 }], perfil).weights.length, 1);
  assert.equal(C.sembrarPesoInBody([], s.profile), null);
});

test("el plan de la nutricionista sale como copia", () => {
  const p = C.planNutricionista();
  assert.equal(p.inbody.peso, 73.7);
  assert.deepEqual(p.comidas.map(c => c.opciones.length), [17, 11, 4, 4, 6]);
  p.comidas[0].opciones.length = 0;
  assert.equal(C.planNutricionista().comidas[0].opciones.length, 17);
});

test("horaRedondeada: la media hora más cercana, sin pasar al día siguiente", () => {
  assert.equal(C.horaRedondeada(8, 0), "08:00");
  assert.equal(C.horaRedondeada(8, 14), "08:00");
  assert.equal(C.horaRedondeada(8, 15), "08:30");
  assert.equal(C.horaRedondeada(8, 44), "08:30");
  assert.equal(C.horaRedondeada(8, 45), "09:00");
  assert.equal(C.horaRedondeada(0, 5), "00:00");
  assert.equal(C.horaRedondeada(23, 50), "23:30");
});

test("registrarComida guarda hora y plato si vienen, y los valida", () => {
  const base = { fecha: "2026-12-25", foodId: "pollo", gramos: 120 };
  const sin = C.registrarComida(base, { alimentos, id: "a" });
  assert.ok(sin.ok);
  assert.equal("hora" in sin.valor, false);
  assert.equal("plato" in sin.valor, false);
  const con = C.registrarComida({ ...base, hora: "09:30", plato: { id: "p1", nombre: " Bowl " } }, { alimentos, id: "b" });
  assert.equal(con.valor.hora, "09:30");
  assert.deepEqual(con.valor.plato, { id: "p1", nombre: "Bowl" });
  assert.equal(C.registrarComida({ ...base, hora: "9:30" }, { alimentos, id: "c" }).ok, false);
  assert.equal(C.registrarComida({ ...base, plato: { id: "p", nombre: "" } }, { alimentos, id: "d" }).ok, false);
});

test("leerHora: lo escrito se redondea igual que la hora por defecto", () => {
  assert.equal(C.leerHora("16:15"), "16:30");
  assert.equal(C.leerHora("16:14"), "16:00");
  assert.equal(C.leerHora("16:44"), "16:30");
  assert.equal(C.leerHora("16:45"), "17:00");
  for (const t of ["16.15", "16,15", "16h15", "16 15", "1615", " 16:15 "]) assert.equal(C.leerHora(t), "16:30", t);
  assert.equal(C.leerHora("915"), "09:30");
  assert.equal(C.leerHora("9"), "09:00");
  assert.equal(C.leerHora("9:"), "09:00");
  assert.equal(C.leerHora("23:50"), "23:30");
  for (const t of ["", "24:00", "12:60", "abc", "12345", "-1", null]) assert.equal(C.leerHora(t), null, String(t));
});

test("agruparDia: bloques por hora, platos juntos y lo viejo sin hora primero", () => {
  const r = (id, extra) => ({ id, fecha: "2026-12-25", foodId: "pollo", gramos: 100, estado: "cocido", ...extra });
  const log = [
    r("1", { hora: "09:30" }),
    r("2", { hora: "08:00", plato: { id: "p", nombre: "Bowl" } }),
    r("3"),
    r("4", { hora: "08:00", plato: { id: "p", nombre: "Bowl" } }),
    r("5", { hora: "08:00" }),
    { ...r("6", { hora: "08:00" }), fecha: "2026-12-24" }
  ];
  const b = C.agruparDia(log, "2026-12-25");
  assert.deepEqual(b.map(x => x.hora), [null, "08:00", "09:30"]);
  assert.deepEqual(b[1].items.map(it => it.tipo), ["plato", "alimento"]);
  assert.deepEqual(b[1].items[0].registros.map(x => x.id), ["2", "4"]);
  assert.equal(b[0].items[0].registro.id, "3");
});

test("los platos de la pauta usan alimentos del catálogo inicial y pasan validarMenu", () => {
  const alimentos = C.alimentosIniciales();
  const platos = C.platosPauta();
  assert.equal(platos.length, 11);
  assert.equal(new Set(platos.map(p => p.id)).size, platos.length);
  assert.equal(new Set(platos.map(p => p.nombre.toLowerCase())).size, platos.length);
  const opciones = Object.fromEntries(C.planNutricionista().comidas.map(c => [c.titulo.split(" ")[0], c.opciones]));
  for (const p of platos) {
    const r = C.validarMenu(p, { alimentos, menus: [] });
    assert.ok(r.ok, p.nombre);
    assert.deepEqual(r.advertencias, [], p.nombre);
    assert.deepEqual(r.valor, p, p.nombre);
    // El número del nombre es una opción que existe en la pauta de ese tiempo de comida.
    const [, tiempo, n] = p.nombre.match(/^(\S+) (\d+) · /);
    assert.ok(opciones[tiempo][n - 1], p.nombre);
  }
  // La carne va en peso cocido: los 240 g crudos de la pauta son 180 g cocidos.
  assert.ok(platos.every(p => p.items.every(it => it.estado === "cocido")));
  const almuerzo = platos.find(p => p.id === "pauta-almuerzo-1");
  assert.deepEqual(almuerzo.items.find(it => it.foodId === "pollo"), { foodId: "pollo", gramos: 180, estado: "cocido" });
});

test("los platos guardados en crudo pasan a peso cocido con el mismo aporte", () => {
  const alimentos = C.alimentosIniciales();
  const porId = id => alimentos.find(a => a.id === id);
  const viejo = { id: "pauta-almuerzo-1", nombre: "Almuerzo 1", items: [
    { foodId: "pollo", gramos: 240, estado: "crudo" }, { foodId: "arrozintegral", gramos: 100, estado: "crudo" },
    { foodId: "noexiste", gramos: 50, estado: "crudo" }, { foodId: "brocoli", gramos: 240, estado: "cocido" }] };
  const otro = { id: "m2", nombre: "Mi plato", items: [{ foodId: "arroz", gramos: 200, estado: "cocido" }] };
  const r = C.menusEnCocido([viejo, otro], alimentos);
  assert.deepEqual(r[0].items, [
    { foodId: "pollo", gramos: 180, estado: "cocido" }, { foodId: "arrozintegral", gramos: 100, estado: "cocido" },
    { foodId: "noexiste", gramos: 50, estado: "cocido" }, { foodId: "brocoli", gramos: 240, estado: "cocido" }]);
  assert.equal(r[1], otro, "el que ya estaba en cocido queda igual");
  const kcal = items => items.filter(it => porId(it.foodId)).reduce((t, it) => t + C.nutrientes(porId(it.foodId), it.gramos, it.estado).kcal, 0);
  assert.equal(kcal(r[0].items), kcal(viejo.items));
  assert.equal(viejo.items[0].estado, "crudo", "no modifica la entrada");
  assert.equal(C.menusEnCocido(r, alimentos), null);
});

test("los platos de la pauta se siembran una sola vez y no pisan los menús propios", () => {
  const alimentos = C.alimentosIniciales();
  const perfil = C.perfilInicial();
  const mio = { id: "m1", nombre: "Desayuno 8 · pan integral, palta y 2 huevos", items: [{ foodId: "pan", gramos: 100, estado: "cocido" }] };
  const otro = { id: "m2", nombre: "Mi almuerzo", items: [{ foodId: "arroz", gramos: 200, estado: "cocido" }] };
  const sinLentejas = alimentos.filter(a => a.id !== "lentejas");
  const s = C.sembrarPlatosPauta([mio, otro], sinLentejas, perfil);
  assert.equal(s.profile.platosPautaSembrados, true);
  assert.equal(perfil.platosPautaSembrados, undefined);
  assert.deepEqual(s.menus.slice(0, 2), [mio, otro]);
  const ids = s.menus.map(m => m.id);
  assert.ok(!ids.includes("pauta-desayuno-8"), "mismo nombre que uno propio: se deja el propio");
  assert.ok(!ids.includes("pauta-almuerzo-2"), "usa un alimento que ya no está");
  assert.equal(s.menus.length, 2 + 9);
  // Ya sembrados (aunque después se borren), no vuelven.
  assert.equal(C.sembrarPlatosPauta([], alimentos, s.profile), null);
});

test("planes: parten con la pauta y el déficit, y el en uso sale del modo", () => {
  const p = C.sembrarPlanes(perfilPauta);
  assert.deepEqual(p.planes.map(x => [x.id, x.modo]), [["pauta", "pauta"], ["deficit", "calc"]]);
  assert.equal(p.planActivo, "pauta");
  assert.equal(C.sembrarPlanes(p), null);
  assert.equal(C.sembrarPlanes(Object.assign({}, perfilPauta, { modo: "calc" })).planActivo, "deficit");
  const d = C.metasPlan(p, p.planes[1]);
  cerca(d.kcal, (10 * 73.7 + 6.25 * 169 - 5 * 38 + 5) * 1.4 - 350);
  assert.equal(Math.round(d.carb), 211);
  // metasPlan no cambia el plan en uso
  assert.equal(C.metas(p).kcal, 2000);
});

test("cambiar de plan cuenta desde la fecha; los días anteriores mantienen sus metas", () => {
  let p = C.sembrarPlanes(perfilPauta);
  p = C.activarPlan(p, "deficit", "2026-12-28").valor;
  assert.equal(p.planActivo, "deficit");
  assert.equal(p.modo, "calc");
  assert.equal(C.metasDia(p, "2026-12-27").kcal, 2000);
  assert.ok(C.metasDia(p, "2026-12-28").kcal < 2000);
  // Volver a la pauta el mismo día no agrega otra entrada; la semana siguiente sí.
  const mismoDia = C.activarPlan(p, "pauta", "2026-12-28").valor;
  assert.equal(mismoDia.historialMetas.length, 1);
  const otra = C.activarPlan(p, "pauta", "2027-01-04").valor;
  assert.equal(otra.historialMetas.length, 2);
  assert.equal(C.metasDia(otra, "2026-12-27").kcal, 2000);
  assert.ok(C.metasDia(otra, "2026-12-30").kcal < 2000);
  assert.equal(C.metasDia(otra, "2027-01-04").kcal, 2000);
  assert.equal(C.activarPlan(p, "nada", "2027-01-04").ok, false);
});

test("guardar un plan: valida, no repite nombre, y editar el en uso no toca los días anteriores", () => {
  let p = C.sembrarPlanes(perfilPauta);
  const malo = C.guardarPlan(p, { nombre: "", modo: "pauta", metaKcal: 0 }, { id: "x", fecha: "2026-12-28" });
  assert.equal(malo.ok, false);
  assert.equal(C.guardarPlan(p, { nombre: "déficit calórico", modo: "calc", deficit: 300, actividad: 1.4, protGkg: 2 }, { id: "x", fecha: "2026-12-28" }).ok, false);
  const fuerte = C.guardarPlan(p, { nombre: "Corte", modo: "calc", deficit: "800", actividad: "1,4".replace(",", "."), protGkg: 2 }, { id: "c1", fecha: "2026-12-28" });
  assert.ok(fuerte.ok);
  assert.equal(fuerte.advertencias.length, 1, "informa, no impide");
  p = fuerte.valor;
  assert.equal(p.planActivo, "pauta");
  const ed = C.guardarPlan(p, { id: "pauta", nombre: "Pauta de la nutricionista", modo: "pauta", metaKcal: 1800, metaProt: 140, metaCarb: 200, metaGrasa: 60 }, { id: "y", fecha: "2026-12-28" }).valor;
  assert.equal(C.metasDia(ed, "2026-12-28").kcal, 1800);
  assert.equal(C.metasDia(ed, "2026-12-27").kcal, 2000);
  assert.equal(C.borrarPlan(ed, "pauta").ok, false, "no se borra el plan en uso");
  assert.deepEqual(C.borrarPlan(ed, "c1").valor.planes.map(x => x.id), ["pauta", "deficit"]);
});
