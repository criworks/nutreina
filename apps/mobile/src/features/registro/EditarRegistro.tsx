// Corregir un registro ya anotado, de a uno (Fase 2). Cambia solo este registro:
// el alimento del catálogo queda igual. Core.editarRegistro valida y anota en
// "corregidos" qué campos cambió la persona.
import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import type { CambiosRegistro, Estado, Registro, Resultado } from "@nutreina/core";
import type { Colores } from "../../tema";
import { correrFecha } from "../../datos/entorno";
import { numero } from "../../lib/formato";
import { fechaCorta } from "../../lib/fechas";
import type { E } from "./estilos";

const MACROS = [["kcal", "kcal"], ["prot", "Proteína g"], ["carb", "Carbos g"], ["grasa", "Grasa g"]] as const;
const txt = (n: number | undefined) => (n == null ? "" : String(n).replace(".", ","));

export function EditarRegistro(p: {
  registro: Registro & { alimento: NonNullable<Registro["alimento"]> };
  onGuardar: (cambios: CambiosRegistro) => Promise<Resultado<Registro>>;
  onCerrar: (aviso?: { texto: string; tipo: "ok" | "warn" }) => void;
  e: E; c: Colores;
}) {
  const { registro: r, e, c } = p;
  const [gramos, setGramos] = useState(txt(r.gramos));
  const [fecha, setFecha] = useState(r.fecha);
  const [estado, setEstado] = useState<Estado>(r.estado);
  const [valores, setValores] = useState(() => Object.fromEntries(MACROS.map(([k]) => [k, txt(r.alimento[k])])) as Record<(typeof MACROS)[number][0], string>);
  const [verValores, setVerValores] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function guardar() {
    const cambios: CambiosRegistro = {
      gramos: numero(gramos), fecha,
      kcal: numero(valores.kcal), prot: numero(valores.prot), carb: numero(valores.carb), grasa: numero(valores.grasa)
    };
    if (r.alimento.factorCocido) cambios.estado = estado;
    const res = await p.onGuardar(cambios);
    if (!res.ok || !res.valor) { setError(res.errores[0] ?? "No se pudo guardar"); return; }
    const movido = res.valor.fecha !== r.fecha;
    p.onCerrar({
      texto: res.advertencias[0] ?? (movido ? `Guardado y movido al ${fechaCorta(res.valor.fecha)}` : "Guardado"),
      tipo: res.advertencias.length ? "warn" : "ok"
    });
  }

  return (
    <View style={e.editor}>
      <View style={e.fila}>
        <View style={e.mitad}>
          <Text style={e.etiqueta}>Gramos</Text>
          <TextInput style={e.campo} value={gramos} onChangeText={setGramos} keyboardType="decimal-pad" />
        </View>
        <View style={e.mitad}>
          <Text style={e.etiqueta}>Fecha</Text>
          <View style={[e.segmento, e.centrado]}>
            <Pressable onPress={() => setFecha(correrFecha(fecha, -1))} style={e.flecha} accessibilityLabel="Día anterior">
              <Text style={e.texto}>‹</Text>
            </Pressable>
            <Text style={[e.texto, e.fechaEditor]}>{fechaCorta(fecha)}</Text>
            <Pressable onPress={() => setFecha(correrFecha(fecha, 1))} style={e.flecha} accessibilityLabel="Día siguiente">
              <Text style={e.texto}>›</Text>
            </Pressable>
          </View>
        </View>
      </View>

      {r.alimento.factorCocido ? (
        <>
          <Text style={e.etiqueta}>Estado</Text>
          <View style={[e.segmento, e.espacioAbajo]}>
            {(["cocido", "crudo"] as const).map(v => (
              <Pressable key={v} onPress={() => setEstado(v)} style={[e.segBoton, estado === v && e.segOn]}>
                <Text style={[e.texto, estado === v && e.segOnTexto]}>{v === "cocido" ? "Cocido" : "Crudo"}</Text>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}

      <Pressable onPress={() => setVerValores(v => !v)} style={e.espacioAbajo}>
        <Text style={e.secundario}>{verValores ? "▾" : "▸"} Valores del alimento en este registro (por 100 g)</Text>
      </Pressable>
      {verValores && (
        <>
          <View style={e.rejilla}>
            {MACROS.map(([k, etiqueta]) => (
              <View key={k} style={e.celda}>
                <Text style={e.etiqueta}>{etiqueta}</Text>
                <TextInput
                  style={e.campo} value={valores[k]} keyboardType="decimal-pad"
                  onChangeText={v => setValores(x => ({ ...x, [k]: v }))}
                />
              </View>
            ))}
          </View>
          <Text style={[e.secundario, e.espacioAbajo]}>Solo cambia este registro. El alimento en tu base queda igual.</Text>
        </>
      )}

      {error && <Text style={[e.aviso, e.espacioAbajo, { color: c.warn }]}>{error}</Text>}
      <View style={e.fila}>
        <Pressable onPress={() => p.onCerrar()} style={({ pressed }) => [e.secundarioBoton, e.mitad, pressed && e.presionado]}>
          <Text style={e.texto}>Cancelar</Text>
        </Pressable>
        <Pressable onPress={guardar} style={({ pressed }) => [e.primario, e.mitad, pressed && e.presionado]}>
          <Text style={e.primarioTexto}>Guardar</Text>
        </Pressable>
      </View>
    </View>
  );
}
