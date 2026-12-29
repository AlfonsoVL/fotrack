# Rendimiento: revisión del 19 dic 2026

Motivo: el plan gratuito de Neon (5 GB de salida al mes) iba por el 80 % en 20 días con muy pocos usuarios. Se revisó todo el código (servidor y cliente). Este documento recoge **qué se cambió**, **qué queda** y **cómo razonar** sobre el coste.

> Las cifras de «viajes por petición» de este documento salen de leer el código, no de medir. Ningún cambio de servidor se ha probado contra Neon desde el entorno de desarrollo (no hay acceso): se comprobaron con la demo (mismo `servicio.js` sobre el almacén en memoria) y con pruebas de la lógica de caché. Verificar en un preview antes de darlos por buenos.

## Cómo pensar el coste

1. **Cada `db().query` es una petición HTTP a Neon.** Cuesta latencia siempre y bytes de salida según lo que devuelva.
2. **Lo que cuelga de una acción sondeada se multiplica**: `directo` cada 5 s, `carrera_directo` cada 3,3 s, `liga` (solo los marcadores) cada 5 s en directo, `carrera` cada 5 s, y `avisos` en cada cambio de pantalla.
3. **Los JSON grandes** (`jornadas.datos`, `copas.datos`, `carrera_jornadas.datos`, jsonb de `carrera_clubes`) crecen cada semana.
4. **Las funciones arrancan en frío a menudo** con pocos usuarios: lo guardado en memoria se pierde y se vuelve a bajar una vez.

## Hecho en esta revisión

### Bytes de salida de Neon

| Cambio | Dónde |
|---|---|
| Las filas grandes solo viajan si han cambiado (versión `xmin`): jornadas, copa, jornadas de carrera y jsonb del club de carrera. | `grandes()` en `api/_futrack.js` |
| El catálogo se revalida con una huella y solo se baja si cambia. | `catalogo()`, `FIRMA_CATALOGO` |
| `ponerAlDia` ya no pide el catálogo si no hay nada que simular (importa en arranques en frío). | `servicio.js`, `catalogoDe` |
| Las imágenes subidas se guardan en la memoria de la función. | `api/imagen/[clave].js` |

### Viajes a la base

| Cambio | Dónde |
|---|---|
| La sesión (token → jugador) se recuerda 30 min en la memoria de la función: un viaje y una escritura menos en casi todas las peticiones. | `jugador()` en `api/_comun.js` |
| Los entrenadores de los miembros de una liga, en una consulta en vez de una por miembro (era un N+1 en cada lectura de liga). | `almacen.entrenadores`, `miembrosDe` |
| `premiosAlDia` no vuelve a insertar los premios que el jugador ya tiene (antes, un `insert … on conflict do nothing` por premio en cada `avisos`). | `servicio.js` |

### Peticiones desde el navegador

| Cambio | Dónde |
|---|---|
| `avisos` se reutiliza 20 s y comparte la petición en curso (el inicio y Mis ligas la pedían dos veces). Las escrituras y el evento `futrack:avisos` la descartan. | `src/api/index.js`, `LECTURAS` en `servidor.js` |
| Los sondeos no preguntan con la pestaña oculta (`document.hidden`): directo, liga en directo, directo y pestaña Jornada del modo carrera. | `DirectoScreen`, `LigasScreen`, `CarreraScreen` |
| El sondeo del directo de carrera ya no se solapa con red lenta. | `CarreraScreen.js`, `pidiendoDirecto` |
| Corregido: abrir un enlace compartido `/p/…` guardaba esa página como portada sin conexión. | `public/sw.js` |

(Hasta el 24 dic, ver «Directo más fluido».) Efecto secundario a tener en cuenta: con la pestaña oculta el directo no avanza ni suena el narrador; al volver, se pone al minuto que toca. Y quien tiene el directo de carrera en segundo plano deja de contar como «conectado» (antes podía recibir un momento extra sin estar mirando).

### Segunda tanda (20 dic)

`node tools/medir_transferencia.mjs` contra una rama de pruebas de Neon (nunca producción) dice qué consultas pesan con la función caliente. Con eso:
- `firmadas` en `api/_futrack.js`: listas que se piden en casi cada petición (cromos, entrenadores, miembros, charlas, retos del duelo y la plantilla de carrera) solo viajan si su huella ha cambiado. La huella es filas + suma de `xmin`, o el md5 de la lista cuando la tabla tiene columnas que cambian a menudo y no se leen (`visto_at` de la carrera).
- Sondeo del directo: 8 s en la liga (antes 4); en carrera 6 s del 20 al 21 dic y de nuevo 3 s desde que Neon pasó a pago por uso.
- Resultado en caliente, mismas 90 llamadas de 7 jugadores reales: de 1,94 MB a 0,14 MB.

### Directo más fluido (24 dic)

Con 500 GB de transferencia incluidos, los partidos en vivo dejan de estar limitados por ella. Lo que hay que vigilar ahora es la **CPU de las funciones de Vercel**; en Neon, preguntar más durante un partido no añade horas encendidas, porque la base ya está despierta. `src/lib/sondeo.js` (`conLimite`, `esperaSondeo`, `alVolver`):
- **Directo de liga y copa**: 5 s (antes 8) y una pregunta justo tras cada inicio y cada final. Antes, un partido escalonado podía empezar hasta 8 s (2 minutos de juego) sin datos, porque lo que aún no ha empezado no se manda.
- **Marcadores en vivo de Jornadas**: 5 s (antes 20, unos 6 minutos de partido de retraso) con `liga {id, soloDirecto: true}`, que devuelve solo `{ soloDirecto, directo }`; al acabar la jornada, la misma llamada devuelve la liga entera.
- **Directo de carrera**: la pregunta sale al cambiar cada minuto de partido (3,3 s): mismas peticiones, pero la jugada llega 0,1-0,2 s después del cambio en vez de entre 0 y 3 s. Los relojes corren en el móvil.
- **Jornada de carrera**: 5 s (antes 15).
- **Segundo plano**: los dos directos siguen preguntando para que el narrador no se calle (si el móvil deja vivir la página); en carrera, con `oculta: true`, que no cuenta como conectado. Las pestañas de marcadores no preguntan ocultas. Al volver o al recuperar la red, la liga y los directos preguntan al momento.
- **Red mala**: límite de 7 s por petición y reintento a los 2 s (antes, 8 s o colgado sin límite).

## Pendiente, por prioridad

Nada de esto se ha tocado. Están ordenados por lo que ahorran frente al riesgo.

### Servidor

1. **Memo por petición en el almacén.** Dentro de una misma petición se repiten lecturas idénticas (`entrenador`, `miembros`, `ligasDe`, `cromos`, `equipoGuardado`, `charlas`, `quinielasDe`, `jornadas`, `copa`) porque cada ayudante del servicio las pide por su cuenta. Propuesta: `AsyncLocalStorage.run(new Map(), …)` en `api/juego/[accion].js` y que las lecturas de `api/_futrack.js` guarden ahí su promesa; cualquier escritura vacía el mapa; devolver copias (los llamantes mutan arrays: `ponerAlDia` hace `sort` y `push`). Sin datos rancios entre peticiones ni entre instancias. Es el cambio con más efecto que queda; estimación por lectura de código: `equipo` de ~100 viajes a ~25, `avisos` de ~45 a ~18.
2. **`turnosSemana` dentro de un bucle** (`servicio.js`, `calendarioTemporada`): por cada semana futura sin caché lee todas las ligas en juego y sus miembros. Leer una vez (ligas en juego + miembros) con caducidad de 60 s y calcular cada semana en memoria; invalidar al unirse, quitar equipo o empezar temporada.
3. **`equipo` repite trabajo**: `ponerAlDia` por liga en `rivalesDe` y otra vez en el vestuario; `quinielasDe` dentro del bucle; `entrenadorDe(rival)` baja todos los cromos del rival solo para saber su estadio (basta `almacen.entrenador`). Con el memo del punto 1 casi todo desaparece.
4. **Pitido de las 20:00**: todos los que entran a la vez ejecutan `ponerAlDia` completo en paralelo y solo un `guardarJornada` gana. Un mapa de promesas en curso por liga dentro de la instancia lo reduce; la previa (`previaJornada`) se puede guardar por `liga|semana` hasta las 20:00 (las alineaciones ya están cerradas).
5. **Cromos**: `almacen.cromos(jugador)` baja todos los cromos en `avisos`, `equipo`, álbum y, al simular, los de cada miembro. Se pueden pasar por `grandes()` (clave `id`, versión `xmin`).
6. **`puntosDeLiga` y `metricasDeLiga`** recorren todo el histórico en cada `avisos` y `equipo`; memorizar por `jugador|liga|n.º de jornadas terminadas`.
7. **`carrera_directo`**: `carreraDecisiones` se lee dos veces y `jugarClub` vuelve a simular el partido en cada sondeo de cada conectado; caché de 2-3 s por `club|jornada|minuto|decisiones`.
8. Hecho el 24 dic: `liga` con `soloDirecto` durante el directo.
9. **Índices** (hoy las tablas son pequeñas; es cómputo de Neon, no salida): `cromos(jugador_id)` (el único índice que empieza por jugador es parcial, `where origen = 'reto'`), `quinielas(jugador_id)`, y `pg_trgm` sobre `nombres_buscador.clave` para el `like '% …%'` del buscador.
10. **`visto_at` de `jugadores`** se actualiza en cada llamada a `sesion`; con la memoria de sesión ya es cada 30 min por instancia. Si se toca la función, actualizar solo si tiene más de una hora.
11. **Posibles carreras** (confianza media-baja, sin comprobar): `decidirExtras` (dos sondeos a la vez en el 45' pueden decidir conjuntos distintos de momentos extra y reescribir la jornada entera) y `guardarCopa` (sobrescribe la copa entera). Si se confirman: escribir solo si sigue sin `extras` / sin partidos en la ronda.

### Cliente

1. **Caché corta y deduplicación de lecturas** en `servidor.js` para más acciones (`hoy`, `entrenador`, `estadisticas`, `album`, `carrera`, `ligas`): cada cambio de ruta remonta la pantalla y lo vuelve a pedir todo. El inicio pide el álbum entero solo para dos números.
2. **Los directos rehacen todo el DOM** en cada sondeo y cada minuto (`DirectoScreen`, `CarreraScreen`). Comparar una firma de la respuesta y no repintar si no cambia.
3. **Un solo bundle**: `import()` dinámico para `CarreraScreen`, `DirectoScreen`, `LigasScreen` y `EquipoScreen` en `enrutar()` (ya es `async`). `EquipoScreen` importa `eficaciaMarcaje` de `logica/liga.js` (el motor entero): comprobar en el build si Rollup lo poda o moverla a un módulo pequeño.
4. **Cabeceras de caché para `public/`**: solo `/icons` y `/og` las tienen. **Cuidado**: el service worker guarda para siempre lo primero que recibe; con `max-age` largo o `stale-while-revalidate`, tras rehacer un archivo con el mismo nombre podría quedarse guardada la copia vieja aunque se suba `VERSION`. Antes de añadirlas, hacer que el SW pida esos archivos con `cache: 'reload'` al guardarlos, o poner nombres con versión.
5. **Service worker**: los `/assets/` de despliegues anteriores se acumulan hasta que se sube `VERSION`, y subirla borra también imágenes y audios. Separar en dos cachés (assets, que se limpian solos; medios, con su versión).
6. **Narrador**: `precargarNarrador()` baja y decodifica todas las frases (≈2 MB) con el primer toque en un directo; precargar solo inicio, gol y final.
7. **Imágenes**: `loading="lazy"` en `Retrato.js` y `PlacaEspecial.js` (Álbum › Mis cromos pide las capas de todos los cromos); las máscaras PNG de `public/jugadores/` (≈2,4 MB) podrían ser WebP sin pérdida.
8. **Fugas pequeñas**: `BuscadorJugador.js` añade un `visualViewport.addEventListener('resize')` en cada repintado del reto y no lo quita.

## Cómo medir

- **Panel de Neon** › Monitoring: «Network transfer» por día. Es la única medida fiable del problema original.
- **Vercel** › Logs/Observability: duración de `api/juego/[accion]` por acción (la duración sigue al número de viajes).
- Para contar viajes de una acción sin base de datos: envolver el almacén de la demo con un contador (`src/api/mock.js` usa el mismo `servicio.js`) y llamar a la acción desde Node, como hace la prueba de humo descrita en [convenciones.md](convenciones.md).

## Reglas para no volver atrás

- Lectura nueva de un JSON grande que se consulte a menudo → por `grandes()`.
- Nada de `select *` ni de traer columnas jsonb que no se usan en acciones sondeadas.
- Sondeo nuevo → `setTimeout` encadenado (no `setInterval` sobre una función `async`), que se pare con `contenedor.isConnected` y no pregunte con `document.hidden` (salvo los directos, por el narrador).
- Dato que haga falta en la barra o en el inicio → dentro de `avisos`, no en una petición más.
- Antes de añadir una lectura dentro de un bucle por liga o por miembro, mirar si ya está leída más arriba en la misma acción.
