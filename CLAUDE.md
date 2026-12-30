# App de nutrición

Registro de comidas y macros para una persona, armado con el método por capas
(core puro → hechos → pantalla). Todo vive en el navegador (localStorage, claves
`nt_*`); no hay servidor, así que las fases de API, base de datos y sesión no aplican.

## Estructura

Monorepo con npm workspaces y **un solo lockfile, el de la raíz** (los de los
paquetes van al gitignore). Node fijado en `.nvmrc`. Antes de nada: `npm install`
en la raíz, que enlaza `@nutreina/core` dentro de las apps.

- `packages/core/` (`@nutreina/core`): el dominio. `core.js` sin DOM, sin
  localStorage, sin leer el reloj; lo que depende del entorno (fecha, id,
  alimentos) entra como argumento. El catálogo inicial (`alimentosIniciales()`,
  `perfilInicial()`) también vive acá, para que web y móvil partan iguales. Corre igual en el navegador (`window.NTCore`),
  en Node y en la app móvil (`require`). Tipos del contrato en `index.d.ts`: una
  prueba falla si no coinciden con lo que exporta `core.js`. Pruebas en `test/`.
- `apps/web/` (`@nutreina/web`): `index.html` (pantallas y almacenamiento; carga
  `core.js`, no repite sus cuentas), `build.js` y `cli.js` (probar el core sin
  pantalla: `node apps/web/cli.js pollo 120 crudo`). **No guarda copia del core**:
  una prueba falla si aparece `apps/web/core.js`.
- `packages/tokens/` (`@nutreina/tokens`): colores, medidas y tipografía. Paleta
  cruda + capa semántica (`bg`, `card`, `accent`, `prot`, `carb`, `fat`, `warn`...),
  en claro y oscuro. Las pantallas usan solo la capa semántica.
- `apps/web/tokens.css` **se genera** con `npm run tokens:css` y nunca se edita a
  mano: una prueba falla si quedó desincronizado. Otra falla si el `<style>` de
  `index.html` escribe un color suelto en vez de usar una variable.
- `apps/mobile/` (`@nutreina/mobile`): la app Expo. Ver "App móvil" abajo y su README.
- `npm test` en la raíz corre las pruebas de todos los paquetes (en la móvil: typecheck
  estricto + pruebas con `node --test`).

Se publica como artifact de claude.ai con tres archivos: `apps/web/index.html` como
`index.html`, `apps/web/tokens.css` como `tokens.css` y `packages/core/core.js`
como `core.js`.

## Fase 0 — Problema y postura

**Momento crítico:** el registro suelto de una comida, en dos momentos:
- **Antes de comer**, para armar el plato: ver qué aporta una porción frente a lo que queda del día.
- **Después de comer**, para anotar lo que se comió.

Si registrar (o simular el plato) falla, la app no sirve: totales, plan y peso salen de esos registros.

**Postura:** la app informa y no impide. Nunca bloquea un registro ni reta por pasarse
de la meta. La pauta de la nutricionista manda sobre cualquier cálculo de la app.

## Fase 1 — Core

- Toda comida se anota por `registrarComida()`. Ninguna pantalla empuja a `state.log` por otro camino.
- Armar el plato (`simularPlato`) y registrar usan la misma función `nutrientes()`.
- Las validaciones devuelven `{ ok, errores, advertencias, valor }`. Aceptar con
  advertencia es válido (ej. "crudo" en un alimento sin factor se anota como cocido).
- Una prueba falla si `core.js` usa `document`, `window`, `localStorage`, el reloj o `crypto`.

## Armar el plato

- En Hoy, "+ Al plato" junta alimentos en un borrador (`nt_plato`) que sobrevive a
  cerrar la app. Se ve el total del plato y lo que quedaría del día; "Anotar plato"
  registra todo junto por `registrarComida()`. "Agregar al día" sigue siendo el
  camino de un toque.
- Lo que queda o lo que sobra se informa en color, nunca bloquea.

## Menús

- Un menú es **un plato guardado para repetirlo** (no un día completo). Se guarda
  desde el plato en armado y se carga de vuelta al plato, donde se ajusta antes de anotar.
- Guarda alimento, gramos y estado, **no nutrientes**: al cargarlo se calcula con los
  valores actuales del alimento, como cualquier comida de hoy. Clave `nt_menus`,
  incluida en el respaldo.

## Fase 2 — Hechos que se guardan

- Un registro guarda una **copia congelada del alimento** (`alimento`: nombre, valores
  por 100 g y factor) al momento de anotarse. Los totales se derivan de esa copia,
  nunca del catálogo actual. Gramos y estado se guardan; los nutrientes se derivan.
- Editar o borrar un alimento afecta **solo lo que se anote después**. Lo registrado no se toca.
- Un registro pasado se corrige **de a uno** (botón Editar en Hoy) con `editarRegistro()`, que guarda en
  `corregidos` los nombres de los campos que cambió la persona.
- Los registros anteriores a esta fase se congelan una vez al cargar (y al importar
  un respaldo) con `congelarRegistros()`, usando el catálogo de ese momento, que es
  lo que la app mostraba. La prueba de replay compara contra la cuenta vieja.

## Fase 6 — Capas compartidas

- Paso 1 (hecho): el core es un paquete propio que usan la web y, después, la app
  móvil. Comprobación: `dist/nutricion.html` salió idéntico byte a byte antes y
  después de mover el core.
- Paso 2 (hecho): tokens de diseño en `packages/tokens`. Comprobación: los estilos
  computados de los 622 elementos de la web, en claro, oscuro y con tema forzado,
  salieron idénticos antes y después (y cambiar un token sí los mueve).
- Un fix visual va al token o al componente compartido; si aplica a una sola
  pantalla, se arregla ahí pero con un token que ya existe.

## App móvil

Expo (SDK 58) + React Native + TypeScript estricto + Expo Router, en `apps/mobile`.
Datos solo en el teléfono (AsyncStorage, **mismas claves `nt_*` y misma forma que la
web**, para que el respaldo JSON se importe tal cual), sin API, base de datos ni
login, salvo que la persona decida otra cosa.

- Código por funcionalidad en `src/features/<feature>/` con `index.ts` como superficie;
  rutas en `src/app/`. Colores y medidas solo desde los tokens (una prueba falla si
  aparece un color suelto). La fecha y los ids se resuelven en `src/datos/entorno.ts`
  y entran al core como argumento.
- Los datos viven en `src/datos/store.ts`, compartido por todas las pantallas y **único
  lugar que escribe** en el teléfono (una prueba falla si otro archivo lo hace). Las
  comidas entran por `Core.registrarComida()`; sin reintentos: si guardar falla, se
  revierte y se informa.
- Respaldo: `Core.armarRespaldo()` / `Core.leerRespaldo()` arman y leen el mismo JSON
  en la web y en el teléfono (Nut → Datos: importar con el selector de archivos,
  exportar con el menú de compartir). Una prueba de replay compara la lectura con la
  importación vieja de la web.
- Revisión: la persona en su teléfono con Expo Go (`npx expo start`); app instalable
  con `eas build --profile preview` (APK). Guía en `apps/mobile/README.md`.
- Armar el plato: ahora es Plan → Platos (ver "Alimentos y platos"). El borrador `nt_plato`
  (mismo que la web, no va al respaldo) ya no tiene pantalla propia en la móvil: si quedó algo,
  "Nuevo plato" parte con eso y lo vacía al guardar.
- Editar (hecho): en Hoy se navega entre días (‹ fecha ›) y cada registro tiene
  "Editar", que corrige de a uno por `Core.editarRegistro()` (gramos, fecha, estado y
  valores por 100 g de ese registro) y marca "editado".
- Menús = platos (clave `nt_menus`): se crean, editan y borran en Plan → Platos.
- Platos de la pauta (2026-12-25, pedido por la persona): las opciones de la pauta que se arman
  con el catálogo inicial (`Core.platosPauta()`, 9 desayunos y 2 almuerzos; supuestos de gramos en
  `core.js`) entran una sola vez a los menús con `Core.sembrarPlatosPauta()` (marca
  `platosPautaSembrados`), en la web y en el teléfono, sin pisar un menú propio del mismo nombre.
- Plan (hecho): pantalla Plan → Plan de la nutricionista, con el InBody, el registro de peso y la pauta con sus opciones de
  comida. El InBody y la pauta son **datos de la nutricionista en el core**
  (`Core.planNutricionista()`), no cálculos; una prueba falla si la pestaña Plan de la web
  dice otra cosa. El peso entra por `Core.registrarPeso()` (un peso a mano por día; el del
  InBody se mantiene) y el avance sale de `Core.progresoPeso()`, los mismos que usa la web
  (prueba de replay contra la cuenta vieja). El peso del InBody se siembra una sola vez
  con `Core.sembrarPesoInBody()` (marca `weightsSeeded`), así borrarlo no lo hace volver.
- Rediseño desde Figma (en curso, de a una pieza): la card de métricas de Hoy (`MetricasDia`)
  y el encabezado (`EncabezadoDia`, con "Volver a hoy" en otro día) ya siguen el diseño. Gráficos sin
  librería: barras con `View` y el anillo con `react-native-svg` (viene en Expo Go).
- Base de estilos de la móvil (2026-12-25, aprobada por la persona): `colorMovil` en
  `packages/tokens` con los colores del Figma **solo en claro**; el oscuro sigue igual que la
  web hasta que la persona lo diseñe. La web no cambia (usa `color`, y `tokens.css` sale igual).
  Tipografía Inter (`@expo-google-fonts/inter` + `expo-font`), siempre por `fuente.*` del tema,
  nunca `fontWeight` suelto. Footer propio (`BarraPestanas`: íconos sin texto, píldora en la
  activa, degradado del fondo) con el botón redondo en la misma fila (lo pone la pantalla con
  `useAccionBarra()` y lo dibuja la barra: si lo dibujara la pantalla, en Android quedaría debajo); cada pantalla deja abajo
  el espacio de `useEspacioBarra()`.
- Navegación (2026-12-25, pedida por la persona): pestañas Nut, Plan y Hoy (en ese orden;
  la app abre en Hoy). Plan y Nut abren como menú (`ListaOpciones`): Plan → Alimentos,
  Platos y Plan de la nutricionista (Registrar comida se fusionó en Alimentos y Platos y se
  quitó, 2026-12-25, pedido por la persona); Nut → Datos. Hoy queda para ver el día; se va a anotar desde ahí con el
  botón redondo del diseño, eligiendo entre alimentos y platos ya creados.
- Lista del día (diseño de Figma): por hora y con platos agrupados (`ListaDia`, sale de
  `Core.agruparDia()`). Cada registro nuevo guarda `hora` ("HH:MM", la media hora más
  cercana al anotar, `Core.horaRedondeada()` desde `entorno.ts`) y, si vino de un plato,
  `plato: { id, nombre }`. Ambos son opcionales: los registros viejos no tienen hora y se
  muestran primero con "—", sin inventarles una. Tocar un alimento muestra Editar/Quitar.
- Anotar desde Hoy (diseño de Figma): botón redondo con "Alimentos" y "Platos". Cada uno
  abre una hoja desde abajo con la lista; se marcan uno o varios y "Agregar (n)" los anota
  juntos, en una sola escritura (`anotarAlimentos()` / `anotarMenus()` en el store, todo por
  `registrarComida()`). Los alimentos pasan antes por "Confirmar gramos y hora" (pedido por la persona,
  2026-12-25): cada uno parte de su `porcion` (o 100 g), en bloques como los de "Editar plato"
  (nombre arriba, gramos abajo), y los valores se recalculan con `Core.nutrientes()`. Cada uno lleva también **su hora** (pedido por la persona, 2026-12-30): parte de la de
  ahora redondeada y la que se escribe se redondea igual con `Core.leerHora()` (16:15 → 16:30,
  16:14 → 16:00; acepta "1615" o "16.15"; nunca pasa de 23:30). Los platos pasan por "Confirmar
  hora", con el mismo tratamiento: una hora por plato, y sus gramos guardados tal cual. No pide
  crudo/cocido: eso ya viene en el alimento (la persona anota "crudo" y "cocido" por separado). Esos gramos valen solo
  para el registro: **el alimento guardado y su porción habitual no se tocan**. Un menú entra
  tal cual con su nombre como plato, a la hora confirmada.
- Alimentos y platos (2026-12-25, pedido por la persona): Plan → **Alimentos** crea, edita y
  borra alimentos (`Core.validarAlimento()`; nombre repetido se avisa) y Plan → **Platos** arma
  platos con ellos (son los menús, `nt_menus`, por `Core.validarMenu()`; otro plato con el mismo
  nombre no se pisa, se avisa). Feature `src/features/catalogo/`. Como en la web, editar o borrar
  un alimento no toca lo anotado; en un plato, el alimento borrado queda como "ya no existe" y se
  quita al guardarlo. Hoy → Alimentos/Platos anota desde estas listas. Al armar un plato se ve
  lo que dejaría en el día de hoy (`Core.simularPlato()`, el momento "antes de comer" de la Fase 0).
  Los platos van **siempre en peso cocido** (pedido por la persona, 2026-12-25: "la carne debe ir
  cocida"): Editar plato no pide crudo/cocido, `Core.platosPauta()` trae la carne cocida (240 g de
  pollo crudo → 180 g) y `Core.menusEnCocido()` pasa lo guardado en crudo a su peso cocido con el
  factor del alimento (mismo aporte) al cargar y al importar. Lo anotado no se toca.
- Planes de metas (2026-12-25, pedido por la persona: "hacer semanas diferentes"): Plan → **Planes**
  lista planes con nombre; uno está en uso y pone las metas de Hoy. Parten dos (`Core.sembrarPlanes()`,
  una vez, desde el perfil): "Pauta de la nutricionista" (metas fijas, 2.000 kcal) y "Déficit calórico"
  (el cálculo del principio: Mifflin × 1,4 − 350, 1,8 g/kg de proteína).
  Hoy muestra **siempre** kcal, proteína, carbos y grasa, sea cual sea el plan (pedido por la persona,
  2026-12-30: el plan cambia solo las metas). En un plan con déficit, lo que queda después de la
  proteína se reparte entre carbos y grasa en la proporción de la pauta (235 g / 65 g): 1.902 kcal →
  P 133 · C 211 · G 58. La web todavía muestra carbos y grasa solo en modo pauta.
  Se crean, editan y borran (no el que está en uso), por `Core.validarPlan()` (déficit > 750 o menos de
  1.200 kcal se avisa, no se impide). El plan en uso se copia a los campos de siempre del perfil
  (`modo`, `metaKcal`..., `deficit`...), así `Core.metas()` y la web no cambian. Cambiar de plan o editar
  el que está en uso cuenta **desde hoy**: lo que valía antes queda en `profile.historialMetas` y
  `Core.metasDia(perfil, fecha)` da a cada día pasado sus metas de entonces. Todo va en `profile`, así
  que viaja en el respaldo. La tarjeta de la pauta (Plan de la nutricionista) sigue mostrando las metas
  de la nutricionista aunque esté en uso otro plan. La web todavía no tiene la pantalla de planes.
- Revisión en el teléfono real (Expo Go): Hoy, respaldo, plato y editar revisados por
  la persona el 2026-12-17, sin observaciones.
- Orden: Hoy/registrar (hecho) → respaldo JSON (hecho) → armar el plato (hecho) →
  editar (hecho) → menús (hecho) → Plan (hecho) → alimentos y platos (hecho) → perfil. Lo que la móvil todavía no
  tiene (perfil) se mantiene al importar y vuelve a salir al
  exportar, así que se puede ir y volver entre web y teléfono sin perder nada.

## Fases 7–8 — Revisión y entrega

- Se usa en el teléfono como **un solo archivo HTML** pasado por Bluetooth:
  `npm run build` genera `apps/web/dist/nutricion.html` (core.js y tokens.css adentro). Ese archivo se
  genera, nunca se edita a mano.
- También se publica como artifact de claude.ai (`index.html` + `tokens.css` + `core.js`). Cada
  copia guarda sus datos por separado en su navegador: el respaldo JSON (Datos →
  Exportar / Importar) es la forma de moverlos.
- Antes de publicar un cambio que convierte datos, la persona exporta un respaldo.
- La revisión visual la hace la persona en su teléfono. Fases 0–2 revisadas ahí el 2026-12-15.

## Pendientes (esperan su turno)

- Gráfico semanal de peso, pulido. (La calculadora de queso se descartó: es de una app de recetas.)
