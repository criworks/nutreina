const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const t = require("../tokens.js");
const { css, destino } = require("../gen-css.js");

test("apps/web/tokens.css es exactamente lo que generan los tokens (no se edita a mano)", () => {
  assert.equal(fs.readFileSync(destino, "utf8"), css(),
    "tokens.css está desincronizado: corre npm run tokens:css y commitea el resultado");
});

test("claro y oscuro definen los mismos colores semánticos", () => {
  assert.deepEqual(Object.keys(t.color.dark).sort(), Object.keys(t.color.light).sort());
});

test("los colores son hex de 6 dígitos (los leen CSS y React Native)", () => {
  for (const tema of Object.values(t.color))
    for (const [k, v] of Object.entries(tema)) assert.match(v, /^#[0-9a-f]{6}$/, k);
});

test("index.d.ts nombra los mismos colores semánticos que tokens.js", () => {
  const dts = fs.readFileSync(path.join(__dirname, "..", "index.d.ts"), "utf8");
  const nombres = dts.match(/type ColorSemantico = ([^;]+);/)[1].match(/"(\w+)"/g).map(s => s.slice(1, -1)).sort();
  assert.deepEqual(nombres, Object.keys(t.color.light).sort());
});

test("la capa móvil tiene las mismas claves en claro y oscuro, en hex, y nombra lo que dice index.d.ts", () => {
  const claves = Object.keys(t.colorMovil.light).sort();
  assert.deepEqual(Object.keys(t.colorMovil.dark).sort(), claves);
  for (const tema of Object.values(t.colorMovil))
    for (const [k, v] of Object.entries(tema)) assert.match(v, /^#[0-9a-f]{6}$/, k);
  const dts = fs.readFileSync(path.join(__dirname, "..", "index.d.ts"), "utf8");
  const extra = dts.match(/type ColorMovil = ColorSemantico \| ([^;]+);/)[1].match(/"(\w+)"/g).map(s => s.slice(1, -1));
  assert.deepEqual([...Object.keys(t.color.light), ...extra].sort(), claves);
});
