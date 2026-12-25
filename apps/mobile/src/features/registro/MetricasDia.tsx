// Card de métricas de Hoy (diseño de Figma "R1 Registro Hoy"): calorías arriba con su
// anillo y los macros abajo en columnas con barra fina. Por ahora es solo estructura:
// los colores siguen siendo los de siempre hasta que llegue el design system.
// La app informa, no impide: pasarse se pinta en warn (salvo proteína) y nunca bloquea.
import { useMemo } from "react";
import { Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import type { Metas, Totales } from "@nutreina/core";
import { size } from "@nutreina/tokens";
import type { Colores } from "../../tema";
import { fmt } from "../../lib/formato";
import { estilosMetricas } from "./estilos";

type M = ReturnType<typeof estilosMetricas>;

const porcentaje = (valor: number, meta: number) => (meta > 0 ? Math.max(0, Math.min(1, valor / meta)) : 0);

export function MetricasDia({ metas, totales, c }: { metas: Metas; totales: Totales; c: Colores }) {
  const m = useMemo(() => estilosMetricas(c), [c]);
  // Se resta lo que se muestra (redondeado), para que cifra + "Faltan" sumen la meta.
  const resta = Math.round(metas.kcal) - Math.round(totales.kcal);
  const pasado = resta < 0;
  const macros = [
    { nombre: "Proteína", letra: "P", valor: totales.prot, meta: metas.prot, color: c.prot, sinExceso: true },
    ...(metas.pauta && metas.carb != null ? [{ nombre: "Carbohidratos", letra: "C", valor: totales.carb, meta: metas.carb, color: c.carb, sinExceso: false }] : []),
    ...(metas.pauta && metas.grasa != null ? [{ nombre: "Grasa", letra: "G", valor: totales.grasa, meta: metas.grasa, color: c.fat, sinExceso: false }] : [])
  ];

  return (
    <View style={m.tarjeta}>
      <View style={m.cabecera}>
        <View style={m.calorias}>
          <Text style={m.etiqueta}>Calorías</Text>
          <Text style={m.cifra} accessibilityLabel={`${fmt(totales.kcal)} de ${fmt(metas.kcal)} kilocalorías`}>
            <Text style={m.cifraGrande}>{fmt(totales.kcal)}</Text>
            <Text style={m.meta}>/{fmt(metas.kcal)} kcal</Text>
          </Text>
          <Text style={[m.etiqueta, { color: pasado ? c.warn : c.accent }]}>
            {pasado ? `Te pasaste por ${fmt(-resta)}` : `Faltan ${fmt(resta)}`}
          </Text>
        </View>
        <Anillo pct={porcentaje(totales.kcal, metas.kcal)} color={pasado ? c.warn : c.accent} pista={c.track} />
      </View>

      <View style={m.macros}>
        {macros.map(x => {
          const pasadoMacro = x.valor > x.meta && !x.sinExceso;
          return (
            // Como en el diseño: "Carbohidratos" toma su ancho natural y las otras dos se reparten el resto.
            <View key={x.letra} style={[m.macro, x.letra === "C" && m.macroNatural]}>
              <View style={m.macroTexto}>
                <View style={m.fila}>
                  <Text style={m.etiqueta} numberOfLines={1}>{x.nombre}</Text>
                  <Letra letra={x.letra} m={m} />
                </View>
                <Text style={m.cifra} accessibilityLabel={`${x.nombre}: ${fmt(x.valor)} de ${fmt(x.meta)} gramos`}>
                  <Text style={m.dato}>{fmt(x.valor)}</Text>
                  <Text style={m.meta}>/{fmt(x.meta)} g</Text>
                </Text>
              </View>
              <View style={m.pista}>
                <View style={[m.relleno, { width: `${porcentaje(x.valor, x.meta) * 100}%`, backgroundColor: pasadoMacro ? c.warn : x.color }]} />
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

// Chip con la inicial del macro (P, C, G). Lo reusará la lista de comidas del mismo diseño.
export function Letra({ letra, m }: { letra: string; m: M }) {
  return (
    <View style={m.chip}>
      <Text style={m.chipTexto}>{letra}</Text>
    </View>
  );
}

// Anillo de progreso: una pista completa y encima el arco del avance, que parte arriba
// y avanza en el sentido del reloj. Solo react-native-svg, sin librería de gráficos.
function Anillo({ pct, color, pista }: { pct: number; color: string; pista: string }) {
  const lado = size.ring;
  const trazo = size.ringStroke;
  const r = (lado - trazo) / 2;
  const vuelta = 2 * Math.PI * r;
  return (
    <Svg width={lado} height={lado} viewBox={`0 0 ${lado} ${lado}`} accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100) }}>
      <Circle cx={lado / 2} cy={lado / 2} r={r} stroke={pista} strokeWidth={trazo} fill="none" />
      {pct > 0 && (
        <Circle
          cx={lado / 2} cy={lado / 2} r={r} stroke={color} strokeWidth={trazo} fill="none"
          strokeDasharray={`${vuelta} ${vuelta}`} strokeDashoffset={vuelta * (1 - pct)}
          transform={`rotate(-90 ${lado / 2} ${lado / 2})`}
        />
      )}
    </Svg>
  );
}
