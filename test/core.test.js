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
  assert.equal(m.carb, null);
});

test("120 g de pollo crudo son 90 g cocidos", () => {
  const n = C.nutrientes(pollo, 120, "crudo");
  cerca(n.g, 90); cerca(n.kcal, 148.5); cerca(n.prot, 27.9);
});

test("sin factor, crudo se calcula como cocido", () => {
  cerca(C.nutrientes(arroz, 100, "crudo").kcal, 123);
});

test("totales del día suman solo esa fecha e ignoran alimentos que ya no existen", () => {
  const log = [
    { fecha: "2026-12-15", foodId: "pollo", gramos: 120, estado: "crudo" },
    { fecha: "2026-12-15", foodId: "arrozintegral", gramos: 100, estado: "cocido" },
    { fecha: "2026-12-15", foodId: "borrado", gramos: 100, estado: "cocido" },
    { fecha: "2026-12-14", foodId: "pollo", gramos: 500, estado: "cocido" }
  ];
  const t = C.totalesDia(log, alimentos, "2026-12-15");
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
  cerca(C.totalesDia([r.valor], alimentos, "2026-12-15").kcal, s.plato.kcal);
});

test("registrar una comida válida", () => {
  const r = C.registrarComida({ fecha: "2026-12-15", foodId: "pollo", gramos: 120, estado: "crudo" }, { alimentos, id: "abc" });
  assert.equal(r.ok, true);
  assert.deepEqual(r.valor, { id: "abc", fecha: "2026-12-15", foodId: "pollo", gramos: 120, estado: "crudo" });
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
