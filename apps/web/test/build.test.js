const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

test("el build de un solo archivo incluye el core y no lo pide por separado", () => {
  const out = execFileSync(process.execPath, [path.join(__dirname, "..", "build.js")]).toString().trim();
  const html = fs.readFileSync(out, "utf8");
  assert.ok(!html.includes('src="core.js"'));
  // El core que va adentro es el del paquete compartido, entero, no una copia.
  assert.ok(html.includes(fs.readFileSync(require.resolve("@nutreina/core"), "utf8")));
});

test("la web no guarda su propia copia del core", () => {
  // Una copia en apps/web se desincronizaría en silencio del paquete.
  assert.ok(!fs.existsSync(path.join(__dirname, "..", "core.js")), "apps/web/core.js no debe existir: el core vive en packages/core");
});
