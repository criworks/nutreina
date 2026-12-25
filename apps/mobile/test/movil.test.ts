// Pruebas de la app móvil que corren sin teléfono (node --test, con los tipos quitados).
// Lo visual lo revisa la persona en su teléfono: ninguna prueba mira cómo se ve.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fmt, numero } from "../src/lib/formato.ts";
import { hoyISO } from "../src/datos/entorno.ts";

test("números en formato chileno, como la web", () => {
  assert.equal(fmt(1852), "1.852");
  assert.equal(fmt(27.9, 1), "27,9");
  assert.equal(fmt(-3.04, 1), "-3,0");
  assert.equal(fmt(-0.01, 1), "0,0");
  assert.equal(fmt(NaN), "—");
  assert.equal(numero("120,5"), 120.5);
  assert.ok(Number.isNaN(numero(" ")));
});

test("hoy es la fecha local, no la UTC", () => {
  // 23:30 del 15 en Chile (UTC-3) ya es 16 en UTC.
  const d = new Date(2026, 11, 15, 23, 30);
  assert.equal(hoyISO(d), "2026-12-15");
});

test("solo el store escribe en el teléfono, y las comidas entran por Core.registrarComida", () => {
  const src = path.join(import.meta.dirname, "..", "src");
  const archivos = fs.readdirSync(src, { recursive: true, encoding: "utf8" }).filter(f => /\.tsx?$/.test(f));
  // Escribe quien usa AsyncStorage o importa guardar() del almacén.
  const escriben = archivos.filter(f => {
    const t = fs.readFileSync(path.join(src, f), "utf8");
    return /AsyncStorage\.(setItem|multiSet|removeItem|clear)/.test(t) || /import\s*\{[^}]*\bguardar\b[^}]*\}\s*from\s*"[^"]*almacen"/.test(t);
  });
  assert.deepEqual(escriben.map(f => path.basename(f)).sort(), ["almacen.ts", "store.ts"]);
  const store = fs.readFileSync(path.join(src, "datos", "store.ts"), "utf8");
  assert.match(store, /Core\.registrarComida\(/);
  assert.match(store, /Core\.armarRespaldo\(/);
  assert.match(store, /Core\.editarRegistro\(/);
  assert.match(store, /Core\.validarMenu\(/);
  assert.match(store, /Core\.registrarPeso\(/);
  assert.match(store, /Core\.validarAlimento\(/);
});

test("el respaldo se lee con el core, no con un parser propio", () => {
  const src = path.join(import.meta.dirname, "..", "src");
  const archivos = fs.readdirSync(src, { recursive: true, encoding: "utf8" }).filter(f => /\.tsx?$/.test(f));
  const parsean = archivos.filter(f => /JSON\.parse\(/.test(fs.readFileSync(path.join(src, f), "utf8")));
  assert.deepEqual(parsean.map(f => path.basename(f)), ["almacen.ts"]);
});

test("la app usa los tokens: ningún color suelto en src/", () => {
  const src = path.join(import.meta.dirname, "..", "src");
  for (const f of fs.readdirSync(src, { recursive: true, encoding: "utf8" }).filter(f => /\.tsx?$/.test(f)))
    assert.deepEqual(fs.readFileSync(path.join(src, f), "utf8").match(/#[0-9a-fA-F]{3,8}\b|rgba?\(/g) ?? [], [], f);
});

test("correr la fecha cruza meses y años", async () => {
  const { correrFecha } = await import("../src/datos/entorno.ts");
  assert.equal(correrFecha("2026-12-31", 1), "2027-01-01");
  assert.equal(correrFecha("2026-03-01", -1), "2026-02-28");
});

test("título del día como en el diseño", async () => {
  const { fechaTitulo } = await import("../src/lib/fechas.ts");
  assert.equal(fechaTitulo("2026-12-20"), "Dom 20 dic");
  assert.equal(fechaTitulo("2026-12-19"), "Sáb 19 dic");
});
