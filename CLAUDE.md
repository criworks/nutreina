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
  alimentos) entra como argumento. Corre igual en el navegador (`window.NTCore`),
  en Node y en la app móvil (`require`). Tipos del contrato en `index.d.ts`: una
  prueba falla si no coinciden con lo que exporta `core.js`. Pruebas en `test/`.
- `apps/web/` (`@nutreina/web`): `index.html` (pantallas y almacenamiento; carga
  `core.js`, no repite sus cuentas), `build.js` y `cli.js` (probar el core sin
  pantalla: `node apps/web/cli.js pollo 120 crudo`). **No guarda copia del core**:
  una prueba falla si aparece `apps/web/core.js`.
- `npm test` en la raíz corre las pruebas de todos los paquetes.

Se publica como artifact de claude.ai con dos archivos: `apps/web/index.html` como
`index.html` y `packages/core/core.js` como `core.js`.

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
- Siguiente: tokens de diseño en `packages/tokens`.

## App móvil (en camino)

Expo + React Native + TypeScript estricto, en `apps/mobile`. Datos solo en el
teléfono (sin API, base de datos ni login), salvo que la persona decida otra cosa.
Orden: tokens → esqueleto con una sola pantalla (registrar una comida) → importar
el respaldo JSON → el resto, una funcionalidad por PR. La versión web de un solo
archivo sigue funcionando mientras tanto.

## Fases 7–8 — Revisión y entrega

- Se usa en el teléfono como **un solo archivo HTML** pasado por Bluetooth:
  `npm run build` genera `apps/web/dist/nutricion.html` (core.js adentro). Ese archivo se
  genera, nunca se edita a mano.
- También se publica como artifact de claude.ai (`index.html` + `core.js`). Cada
  copia guarda sus datos por separado en su navegador: el respaldo JSON (Datos →
  Exportar / Importar) es la forma de moverlos.
- Antes de publicar un cambio que convierte datos, la persona exporta un respaldo.
- La revisión visual la hace la persona en su teléfono. Fases 0–2 revisadas ahí el 2026-12-15.

## Pendientes (esperan su turno)

- Gráfico semanal de peso, pulido. (La calculadora de queso se descartó: es de una app de recetas.)
