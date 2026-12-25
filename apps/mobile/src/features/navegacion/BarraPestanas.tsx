// Barra de abajo como en el diseño de Figma: los íconos de Nut, Plan y Hoy a la izquierda,
// sin texto, y el activo dentro de una píldora blanca. Va encima del contenido, sobre un
// degradado del color de fondo, para que la lista se desvanezca al pasar por debajo.
// A la derecha va el botón de acción de la pantalla (el redondo de Hoy), si tiene uno.
import { useMemo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import type { BottomTabBarProps } from "expo-router/build/layouts/Tabs";
import { radius, size, space } from "@nutreina/tokens";
import { useTema, type Colores } from "../../tema";
import { IconoPestana } from "./iconos";
import { useAccionActual } from "./accion";

const ICONOS: Record<string, "nut" | "plan" | "hoy"> = { nut: "nut", plan: "plan", index: "hoy" };

/** Lo que tapa la barra abajo: las pantallas lo dejan libre al final de su contenido. */
export function useEspacioBarra() {
  return size.tabBar + useSafeAreaInsets().bottom;
}

export function BarraPestanas({ state, descriptors, navigateToTab }: BottomTabBarProps) {
  const { c } = useTema();
  const e = useMemo(() => estilos(c), [c]);
  const abajo = useSafeAreaInsets().bottom;
  const accion = useAccionActual();
  return (
    <View style={[e.barra, { paddingBottom: space.bar + abajo }]} pointerEvents="box-none">
      <Degradado color={c.bg} id="fondoBarra" />
      <View style={e.grupo}>
        {state.routes.map((r, i) => {
          const activa = state.index === i;
          const icono = ICONOS[r.name];
          if (!icono) return null;
          return (
            <Pressable key={r.key} onPress={() => navigateToTab(r.key)}
              style={({ pressed }) => [e.boton, activa && e.activa, pressed && e.presionado]}
              accessibilityRole="tab" accessibilityState={{ selected: activa }}
              accessibilityLabel={descriptors[r.key]?.options.title ?? r.name}>
              <IconoPestana nombre={icono} color={activa ? c.ink : c.icon} tamano={size.iconLarge} />
            </Pressable>
          );
        })}
      </View>
      <View style={e.espacio} pointerEvents="none" />
      {accion}
    </View>
  );
}

// Del diseño: transparente arriba, casi opaco al 20 % y opaco desde el 70 %. Lo usan la
// barra de abajo y el pie de las hojas; cada uno con su id, porque el SVG los comparte.
export function Degradado({ color, id }: { color: string; id: string }) {
  return (
    <Svg style={StyleSheet.absoluteFill} pointerEvents="none" preserveAspectRatio="none">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity={0} />
          <Stop offset="0.2" stopColor={color} stopOpacity={0.95} />
          <Stop offset="0.7" stopColor={color} stopOpacity={1} />
          <Stop offset="1" stopColor={color} stopOpacity={1} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

function estilos(c: Colores) {
  return StyleSheet.create({
    barra: {
      position: "absolute", left: 0, right: 0, bottom: 0,
      paddingTop: space.bar, paddingHorizontal: space.bar, flexDirection: "row", alignItems: "center"
    },
    grupo: { flexDirection: "row", alignItems: "center", gap: space.md },
    espacio: { flex: 1 },
    boton: { width: size.fab, height: size.fab, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
    activa: { backgroundColor: c.card },
    presionado: { opacity: 0.6 }
  });
}
