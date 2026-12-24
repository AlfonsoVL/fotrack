# Convenciones y recetas

## Reglas que no se rompen

1. **Anti-spoiler.** Al navegador no llega nada que permita resolver el reto antes de terminar la partida, ni el resultado de un partido antes de su minuto, ni los ids de otros jugadores, ni las decisiones de la semana de un rival (táctica, plan B, césped, marcaje). Los datos de `src/data/jugadores-demo.js` y `src/logica/especialistas.js` no deben entrar en el bundle de producción.
2. **Secretos solo en el servidor.** Nunca con prefijo `VITE_`, nunca en el repositorio.
3. **`/api` solo mismo origen y `private`.** Las excepciones (`/r/`, `/p/`) validan con listas cerradas.
4. **Sin dependencias en el navegador.** En el servidor, solo `@neondatabase/serverless`, `sharp` y `@anthropic-ai/sdk` (crónicas).
5. **Proyecto aparte de Cinegma/`retorcine`**: no compartir carpetas, base de datos ni proyecto de Vercel.
6. **El motor es determinista** y las jornadas jugadas no se recalculan. Un cambio que altere resultados entra con fecha (`…_DESDE`).
7. **Datos curiosos y habilidades especiales, verificados en fuentes** antes de cargarlos (`db/importar/verificacion_*.md`).

## Estilo del código

- **Todo en español**: nombres de funciones, variables, archivos, comentarios, commits y textos. Segunda persona y sin tecnicismos en lo que lee el jugador.
- Módulos ES, `const` por defecto, funciones pequeñas con nombre de verbo (`equipoDe`, `ponerAlDia`, `vistaCopa`), sufijos habituales: `…De` (obtener algo de alguien), `…Limpio` (sanear una entrada), `…AlDia` (calcular y guardar lo pendiente), `vista…` (lo que se manda al navegador).
- Las **constantes de equilibrio** van en mayúsculas, exportadas, junto a la lógica que las usa, con un comentario que dice de dónde sale la cifra. Las pantallas de reglas las leen de ahí en vez de repetir números.
- Los comentarios explican **por qué** (a menudo con fecha y «a petición del usuario»). Mantener ese hábito: es la memoria del proyecto.
- Líneas largas y archivos grandes son normales aquí (`servicio.js`, `CarreraScreen.js`, `modos.css`). Para leerlos, buscar por nombre de función en vez de recorrerlos.
- CSS: dorados y verdes claros de texto con su token (`--c-oro`, `--c-oro-2`, `--c-acento-3`…), nunca fijos salvo sobre fondos siempre oscuros; mirar cada pantalla también con `data-theme='light'`.
- CSS: valores solo en `tokens.css`; lo nuevo, al final de `modos.css` en un bloque comentado.

## Recetas

### Añadir una acción de servidor

1. Método en el objeto que devuelve `crearServicio` (`src/logica/servicio.js`): `async miAccion(jugador, { campo }) { … }`. Sanear entradas; errores con `throw new ErrorServicio('Texto para el jugador', 'tipo', estado)`.
2. Entrada en `SERVICIO` de `api/juego/[accion].js` (`mi_accion: 'miAccion'`).
3. `src/api/servidor.js` (`export const miAccion = (d) => llamar('mi_accion', d)`; si solo lee y se pide a menudo, añadirla a `LECTURAS`), `src/api/mock.js` (`conEspera(servicio.miAccion)`) y `src/api/index.js`.

### Guardar un dato nuevo

1. Migración `db/migraciones/NNN_nombre.sql` (idempotente). Aplicarla en Neon (rama de pruebas primero si es grande) y anotarlo en `CLAUDE.md`.
2. Método en `almacen` de `api/_futrack.js` (SQL con parámetros; columnas en camelCase con `as "…"`; fechas con los ayudantes `fecha()` e `instante()`).
3. **El mismo método en el almacén de `src/api/mock.js`** (localStorage `demo.*`), o llamarlo desde el servicio como opcional (`almacen.metodo?.()`).
4. Si es un JSON grande que se leerá a menudo: por `grandes()`.

### Cambiar una regla del partido

1. `src/logica/liga.js` (y `acciones.js`/`cronica.js`/`narracion.js` si hay texto nuevo).
2. Si lo nuevo es opcional, que **no consuma azar cuando no se usa** (partidos idénticos sin ello).
3. `node tools/partido_invariantes.mjs` y una simulación de calibración (miles de partidos; reparto 1X2, goles, tarjetas). Dejar el script en `tools/` si va a hacer falta otra vez.
4. Regla en `src/components/ReglasLiga.js`; si es una función grande, entrada en `src/data/novedades.js`.
5. Cifras y decisión en `CLAUDE.md`.

### Cambiar una regla del reto diario

Migración con la función de Postgres redefinida entera (`responder`, `_estado`…) **y** el equivalente de la demo (`src/api/mock.js`, constantes en `src/logica/equipo.js` y `atributos.js`). Textos en `components/ComoFuncionaRetos.js`.

### Añadir una pantalla

`src/screens/XScreen.js` con el patrón de [cliente.md](cliente.md) + rama en `enrutar()` (`src/main.js`) + estilos al final de `modos.css`. Título grande en cursiva con subrayado verde, como el resto.

### Añadir ilustraciones

Script de `tools/preparar_*.py` (siempre con `python3 -I`) → `public/<carpeta>/`. Si la carpeta es nueva, añadirla a `esInterfaz` en `public/sw.js`. Si se rehace un archivo con el mismo nombre, subir `VERSION`.

## Probar sin base de datos

No hay tests automáticos ni acceso a Neon desde el entorno de desarrollo. Lo que sí se puede:

- **La demo es el banco de pruebas del servicio**: `src/api/mock.js` ejecuta el mismo `servicio.js`. Desde Node basta simular `window.localStorage` y `window.location`, importar `mock.js` y llamar a las acciones (crear liga, empezar temporada, poner `location.search = '?simular=domingo'` y pedir `liga`, `avisos`, `directo`…). Cubre toda la lógica de ligas, copa y carrera; **no** cubre el SQL de `api/_futrack.js` ni las funciones de Postgres.
- **En el navegador**: `npm run dev` arranca en demo; `?simular=domingo|directo|previa|todos|error|sin_reto|limite|lento` fuerza estados.
- **El motor**: scripts de `tools/*.mjs`. Los dos generales: `node tools/temporada_completa.mjs` (temporada entera de liga con copa y de carrera con el servicio real, reloj y azar fijos; imprime una huella: si coincide con la de `main` —`git worktree add /tmp/main main` y pasarle esa ruta—, el cambio no ha alterado ningún resultado) y `node tools/equilibrio_motores.mjs` (reparto 1X2, goles, tarjetas, diferencias de nivel y tabla de tácticas en 7 contra 7; 300 temporadas de 11 contra 11).
- **El SQL**: solo en Neon (MCP), con el truco del `do $$ … raise exception … $$` para no dejar datos, o en un preview de Vercel.

## Git y despliegue

- `main` despliega producción. Trabajo en ramas; PR hacia `main`.
- Commits en español, en imperativo o descriptivos («Modo carrera: pestaña Jornada con todos los partidos»).
- No subir `.env*`, `dist/`, `node_modules/`.

## Documentación

- `CLAUDE.md`: qué se decidió, cuándo, por qué y con qué cifras. Se actualiza con cada cambio de producto.
- `docs/ai/`: cómo está montado. Se actualiza cuando cambia la estructura (carpeta nueva, tabla nueva, patrón nuevo, caché nueva), no con cada ajuste.
