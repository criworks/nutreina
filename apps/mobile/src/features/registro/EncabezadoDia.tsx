// Encabezado de Hoy (diseño de Figma): el día a la izquierda ("Hoy, Dom 20 dic" o
// "Sáb 19 dic") y a la derecha las flechas para cambiar de día. En otro día aparece
// además "Volver a hoy". Solo estructura: los colores siguen siendo los de siempre.
import { useMemo } from "react";
import { Pressable, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { size, space } from "@nutreina/tokens";
import type { Colores } from "../../tema";
import { fechaTitulo } from "../../lib/fechas";
import { estilosEncabezado } from "./estilos";

// Trazos de las flechas tal como vienen del diseño (caja de 18 × 18).
const FLECHA_ATRAS = "M11.847 14.028C12.0056 14.1866 12.0946 14.4015 12.0946 14.6257C12.0946 14.8499 12.0056 15.0648 11.847 15.2234C11.6885 15.3819 11.4736 15.4709 11.2494 15.4709C11.0252 15.4709 10.8102 15.3819 10.6517 15.2234L5.02673 9.59836C4.94807 9.51997 4.88566 9.42683 4.84307 9.32427C4.80049 9.22171 4.77856 9.11175 4.77856 9.0007C4.77856 8.88965 4.80049 8.77969 4.84307 8.67713C4.88566 8.57458 4.94807 8.48143 5.02673 8.40304L10.6517 2.77804C10.8102 2.61954 11.0252 2.53049 11.2494 2.53049C11.4736 2.53049 11.6885 2.61954 11.847 2.77804C12.0056 2.93655 12.0946 3.15154 12.0946 3.3757C12.0946 3.59987 12.0056 3.81485 11.847 3.97336L6.8204 9L11.847 14.028Z";
const FLECHA_ADELANTE = "M12.9719 9.59695L7.34692 15.222C7.18841 15.3805 6.97343 15.4695 6.74927 15.4695C6.5251 15.4695 6.31012 15.3805 6.15161 15.222C5.9931 15.0634 5.90405 14.8485 5.90405 14.6243C5.90405 14.4001 5.9931 14.1851 6.15161 14.0266L11.1797 9L6.15302 3.97195C6.07453 3.89347 6.01227 3.80029 5.9698 3.69775C5.92732 3.5952 5.90546 3.48529 5.90546 3.3743C5.90546 3.2633 5.92732 3.15339 5.9698 3.05085C6.01227 2.9483 6.07453 2.85513 6.15302 2.77664C6.2315 2.69816 6.32468 2.6359 6.42722 2.59342C6.52977 2.55095 6.63968 2.52908 6.75067 2.52908C6.86167 2.52908 6.97158 2.55095 7.07412 2.59342C7.17667 2.6359 7.26984 2.69816 7.34833 2.77664L12.9733 8.40164C13.0519 8.48012 13.1142 8.57334 13.1567 8.67595C13.1991 8.77856 13.2209 8.88854 13.2208 8.99959C13.2207 9.11064 13.1986 9.22057 13.1559 9.32308C13.1132 9.42559 13.0507 9.51866 12.9719 9.59695Z";

// El botón dibuja 34 × 34 como en el diseño; hitSlop lleva el área táctil a ~46.
const AREA_EXTRA = { top: space.sm, bottom: space.sm, left: space.sm, right: space.sm };

export function EncabezadoDia(p: {
  fecha: string; esHoy: boolean; c: Colores;
  onAnterior: () => void; onSiguiente: () => void; onHoy: () => void;
}) {
  const m = useMemo(() => estilosEncabezado(p.c), [p.c]);
  return (
    <View style={m.encabezado}>
      <Text style={m.dia} numberOfLines={1} accessibilityRole="header">
        {p.esHoy ? `Hoy, ${fechaTitulo(p.fecha)}` : fechaTitulo(p.fecha)}
      </Text>
      <View style={m.acciones}>
        {!p.esHoy && (
          <Pressable onPress={p.onHoy} style={({ pressed }) => [m.pildora, pressed && m.presionado]} hitSlop={AREA_EXTRA} accessibilityRole="button">
            <Text style={m.pildoraTexto}>Volver a hoy</Text>
          </Pressable>
        )}
        <BotonFlecha d={FLECHA_ATRAS} etiqueta="Día anterior" onPress={p.onAnterior} color={p.c.muted} m={m} />
        <BotonFlecha d={FLECHA_ADELANTE} etiqueta="Día siguiente" onPress={p.onSiguiente} color={p.c.muted} m={m} />
      </View>
    </View>
  );
}

function BotonFlecha(p: { d: string; etiqueta: string; onPress: () => void; color: string; m: ReturnType<typeof estilosEncabezado> }) {
  return (
    <Pressable onPress={p.onPress} style={({ pressed }) => [p.m.icono, pressed && p.m.presionado]} hitSlop={AREA_EXTRA}
      accessibilityRole="button" accessibilityLabel={p.etiqueta}>
      <Svg width={size.icon} height={size.icon} viewBox="0 0 18 18">
        <Path d={p.d} fill={p.color} />
      </Svg>
    </Pressable>
  );
}
