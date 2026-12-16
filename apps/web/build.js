#!/usr/bin/env node
// Arma dist/nutricion.html: un solo archivo con core.js dentro, para abrir la app
// sin servidor (por ejemplo, copiado al teléfono), con core.js y tokens.css
// adentro. index.html, el core (@nutreina/core) y los tokens (tokens.css, que a su
// vez se genera desde @nutreina/tokens) siguen siendo la fuente; este archivo se
// genera, nunca se edita a mano.
const fs = require("node:fs");
const path = require("node:path");

const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
const core = fs.readFileSync(require.resolve("@nutreina/core"), "utf8");
const tag = '<script src="core.js"></script>';
if (html.split(tag).length !== 2) throw new Error(`index.html debe cargar core.js exactamente una vez con ${tag}`);
if (core.includes("</script")) throw new Error("core.js no puede contener </script");
const tokens = fs.readFileSync(path.join(__dirname, "tokens.css"), "utf8");
const link = '<link rel="stylesheet" href="tokens.css">';
if (html.split(link).length !== 2) throw new Error(`index.html debe cargar tokens.css exactamente una vez con ${link}`);
if (tokens.includes("</style")) throw new Error("tokens.css no puede contener </style");

fs.mkdirSync(path.join(__dirname, "dist"), { recursive: true });
const out = path.join(__dirname, "dist", "nutricion.html");
fs.writeFileSync(out, html.replace(tag, () => `<script>\n${core}</script>`).replace(link, () => `<style>\n${tokens}</style>`));
console.log(out);
