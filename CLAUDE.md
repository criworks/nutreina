# App de nutrición

Registro de comidas y macros para una persona, armado con el método por capas
(core puro → hechos → pantalla). Todo vive en el navegador (localStorage, claves
`nt_*`); no hay servidor, así que las fases de API, base de datos y sesión no aplican.

## Estructura

- `core.js`: el dominio. Sin DOM, sin localStorage, sin leer el reloj; lo que depende
  del entorno (fecha, id, alimentos) entra como argumento. Corre igual en el
  navegador (`window.NTCore`) y en Node (`require`).
- `index.html`: pantallas y almacenamiento. Importa el core; no repite sus cuentas.
- `test/`: pruebas del core con `node --test` (`npm test`). Sin dependencias.
- `cli.js`: probar el core sin pantalla: `node cli.js pollo 120 crudo`.

Se publica como artifact de claude.ai con dos archivos (`index.html` y `core.js`).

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

## Fase 2 — Hechos que se guardan (decidido, falta implementar)

- Un registro guarda **los nutrientes congelados** del momento en que se anotó.
- Editar un alimento afecta **solo los registros que vienen**. Lo registrado no se toca.
- Un registro pasado se puede editar **de a uno**, a mano.
- Borrar un alimento no borra sus registros.

## Pendientes (esperan su turno)

- Menús prehechos, definidos a partir de lo que ya se registra suelto.
- Editar un registro individual.
- Calculadora de queso, gráfico semanal de peso, pulido.
