#!/usr/bin/env node
// Genera apps/web/tokens.css desde tokens.js. Ese archivo nunca se edita a mano:
// la prueba de este paquete falla si no coincide con lo que genera este script.
// Uso: npm run tokens:css (en la raíz).
const fs = require("node:fs");
const path = require("node:path");
const t = require("./tokens.js");

const kebab = s => s.replace(/[A-Z]/g, c => "-" + c.toLowerCase());
const vars = c => Object.entries(c).map(([k, v]) => `--${kebab(k)}:${v};`).join("");

function css() {
  const medidas = `--radius:${t.radius.card}px;--radius-control:${t.radius.control}px;--radius-pill:${t.radius.pill}px;--control-h:${t.size.control}px;`;
  return `/* GENERADO por packages/tokens/gen-css.js desde packages/tokens/tokens.js. No editar a mano: npm run tokens:css */
:root{${vars(t.color.light)}${medidas}}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){${vars(t.color.dark)}}}
:root[data-theme="dark"]{${vars(t.color.dark)}}
`;
}

const destino = path.join(__dirname, "..", "..", "apps", "web", "tokens.css");
if (require.main === module) { fs.writeFileSync(destino, css()); console.log(destino); }
module.exports = { css, destino };
