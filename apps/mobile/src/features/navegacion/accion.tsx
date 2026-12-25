// El botón de acción de una pantalla (el redondo de Hoy) se dibuja dentro de la barra de
// abajo, en su misma fila. Si lo dibujara la pantalla, quedaría debajo de la barra: en
// Android la barra se pinta encima de la escena y su degradado lo tapa.
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { useFocusEffect } from "expo-router";

const Poner = createContext<(n: ReactNode) => void>(() => {});
const Actual = createContext<ReactNode>(null);

export function ProveedorAccion({ children }: { children: ReactNode }) {
  const [accion, setAccion] = useState<ReactNode>(null);
  return (
    <Poner.Provider value={setAccion}>
      <Actual.Provider value={accion}>{children}</Actual.Provider>
    </Poner.Provider>
  );
}

/** Lo que la barra muestra a la derecha. */
export const useAccionActual = () => useContext(Actual);

/** Pone `nodo` en la barra mientras la pantalla está a la vista, y lo saca al salir.
 * `nodo` debe cambiar solo cuando cambia lo que muestra (useMemo). */
export function useAccionBarra(nodo: ReactNode) {
  const poner = useContext(Poner);
  useFocusEffect(useCallback(() => {
    poner(nodo);
    return () => poner(null);
  }, [poner, nodo]));
}
