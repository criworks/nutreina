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

test("solo useDia escribe el registro, y lo hace por Core.registrarComida", () => {
  const src = path.join(import.meta.dirname, "..", "src");
  const archivos = fs.readdirSync(src, { recursive: true, encoding: "utf8" }).filter(f => /\.tsx?$/.test(f));
  const escriben = archivos.filter(f => /guardarLog\(/.test(fs.readFileSync(path.join(src, f), "utf8")));
  assert.deepEqual(escriben.map(f => path.basename(f)).sort(), ["almacen.ts", "useDia.ts"]);
  const useDia = fs.readFileSync(path.join(src, "features", "registro", "useDia.ts"), "utf8");
  assert.match(useDia, /Core\.registrarComida\(/);
});

test("la app usa los tokens: ningún color suelto en src/", () => {
  const src = path.join(import.meta.dirname, "..", "src");
  for (const f of fs.readdirSync(src, { recursive: true, encoding: "utf8" }).filter(f => /\.tsx?$/.test(f)))
    assert.deepEqual(fs.readFileSync(path.join(src, f), "utf8").match(/#[0-9a-fA-F]{3,8}\b|rgba?\(/g) ?? [], [], f);
});
