# App móvil (Expo)

Expo + React Native + TypeScript estricto. Usa `@nutreina/core` (las mismas cuentas
que la web) y `@nutreina/tokens` (los mismos colores). Los datos quedan solo en el
teléfono, con las mismas claves `nt_*` que la web.

Tiene tres pestañas, en el orden del diseño: **Nut**, con **Datos** adentro (importar el
respaldo JSON de la web y exportar uno desde el teléfono); **Plan**, que abre como menú
con **Alimentos** (crear, editar y borrar los alimentos que se anotan desde Hoy),
**Platos** (armarlos con esos alimentos), **Registrar comida** (buscar un alimento, armar el plato, menús) y **Plan de la
nutricionista** (InBody, peso y pauta); y **Hoy**, la que abre la app, con el día anotado.

## Probarla en tu teléfono (sin compilar nada)

Necesitas Node 22 en tu computador y la app **Expo Go** en el teléfono
(Play Store o App Store). El computador y el teléfono tienen que estar en la misma red Wi-Fi.

1. En el computador, en la carpeta del repo:
   ```bash
   git checkout main && git pull
   npm install
   cd apps/mobile
   npx expo start
   ```
2. Aparece un código QR en la terminal.
   - Android: abre Expo Go y toca "Scan QR code".
   - iPhone: escanéalo con la cámara.
3. La app se abre en Expo Go. Si cambias de red o no conecta, prueba `npx expo start --tunnel`.

Lo que anotes ahí queda guardado dentro de Expo Go, separado de tu `nutricion.html`.
Para llevar tu historial: en la web, Datos → Exportar JSON; pasa el archivo al teléfono;
en la app, Nut → Datos → Importar respaldo. Para volver, Nut → Datos → Exportar respaldo en la app e
Importar en la web.

## Instalarla como app propia (Android, APK)

Cuando quieras tenerla con su ícono, sin Expo Go. Usa los servidores de Expo (gratis,
necesitas una cuenta en expo.dev); no hace falta Android Studio.

1. `cd apps/mobile`
2. `npx eas-cli@latest login`
3. `npx eas-cli@latest build -p android --profile preview`
   (la primera vez pregunta si crear el proyecto y la llave de firma: responde que sí).
4. Al terminar te da un enlace: ábrelo en el teléfono, descarga el `.apk` e instálalo
   (Android te pide permitir instalar desde esa fuente).

En iPhone, instalar fuera de Expo Go exige una cuenta de Apple Developer (pagada).

## Para desarrollar

- `npm test` (en la raíz o acá): typecheck estricto + pruebas sin teléfono.
- Código por funcionalidad en `src/features/<feature>/`, con su `index.ts` como única
  superficie; las rutas viven en `src/app/` (Expo Router) y solo importan de ahí.
- Colores y medidas solo desde `src/tema` / `@nutreina/tokens`: una prueba falla si
  aparece un color suelto en `src/`.
- Toda comida se anota por `Core.registrarComida()` dentro de `useDia`; una prueba
  falla si otro archivo escribe el registro.
- `npx expo install <paquete>` en vez de `npm install` para dependencias nativas.
