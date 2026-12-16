#!/usr/bin/env node
// Prueba rápida del core sin pantalla: node cli.js <alimento> <gramos> [crudo|cocido]
// Usa los alimentos por defecto de index.html.
const fs = require("node:fs");
const path = require("node:path");
const C = require("@nutreina/core");

const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
const bloque = html.match(/const DEFAULT_FOODS = (\[[\s\S]*?\n\])/)[1];
const alimentos = Function(`return ${bloque}`)().map(([id, nombre, kcal, prot, carb, grasa, factorCocido]) =>
  Object.assign({ id, nombre, kcal, prot, carb, grasa }, factorCocido ? { factorCocido } : {}));

const [busca, gramos, estado = "cocido"] = process.argv.slice(2);
if (!busca) { console.log(alimentos.map(a => a.id).join("  ")); process.exit(0); }
const a = alimentos.find(x => x.id === busca) || alimentos.find(x => x.nombre.toLowerCase().includes(busca.toLowerCase()));
const r = C.registrarComida({ fecha: "2000-01-01", foodId: a && a.id, gramos: Number(gramos), estado }, { alimentos, id: "cli" });
if (!r.ok) { console.error(r.errores.join("\n")); process.exit(1); }
const n = C.nutrientes(a, r.valor.gramos, r.valor.estado);
r.advertencias.forEach(w => console.log("⚠ " + w));
console.log(`${a.nombre}: ${r.valor.gramos} g ${r.valor.estado}` + (r.valor.estado === "crudo" ? ` → ${n.g.toFixed(0)} g cocido` : ""));
console.log(`${n.kcal.toFixed(0)} kcal · P ${n.prot.toFixed(1)} · C ${n.carb.toFixed(1)} · G ${n.grasa.toFixed(1)}`);
