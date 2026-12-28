# Servidor

Vercel Functions en `api/` (Node, módulos ES, región `fra1`). Dependencias: `@neondatabase/serverless` y `sharp` (solo en `api/partido.js`). Los archivos que empiezan por `_` son módulos compartidos, no funciones.

## Funciones

| Ruta | Archivo | Qué hace |
|---|---|---|
| `POST /api/juego/<accion>` | `api/juego/[accion].js` | **Todas** las acciones del juego. |
| `GET /api/jugadores/buscar?q=` | `api/jugadores/buscar.js` | Autocompletado (`buscar_jugadores`). Solo nombres. |
| `GET /api/imagen/<clave>` | `api/imagen/[clave].js` | Escudos subidos. Inmutables por clave; caché del navegador de un año y memoria de la función. |
| `GET /p/<liga>/<jornada>/<local>/<visitante>[/imagen.jpg]` | `api/partido.js` | Página e imagen (JPEG con `sharp`) para compartir un partido. La leen rastreadores: excepción a «mismo origen». Nunca enseña el marcador. |
| `GET /r/<nivel>/<número>/<resultado>` | `api/r.js` | Página para compartir un resultado del reto. No toca la base. |
| `GET /api/cron/avisos` | `api/cron/avisos.js` | Manda los avisos al móvil que tocan. Lo llama GitHub Actions. |
| `POST /api/kofi` | `api/kofi.js` | Aviso de cada pago de Ko-fi. Excepción a «mismo origen»: se reconoce por `KOFI_TOKEN`. |
| `GET /api/admin/escudos · importar · nombres` | `api/admin/*.js` | Carga de datos (TheSportsDB, Wikidata). Piden `?clave=<ADMIN_CLAVE>`. |

Módulos compartidos: `_comun.js` (conexión, sesión, respuestas, errores), `_futrack.js` (almacén de Neon + instancia del servicio), `_push.js` (Web Push sin dependencias), `_apoyo.js` (gasto del mes en Neon y donaciones), `_wikidata.js` (importador), `_fuentes/` (tipografía para `sharp`).

## `api/_comun.js`

- `db()`: cliente `neon(DATABASE_URL)` por HTTP, uno por instancia. `db().query(sql, params)` devuelve las filas.
- `llamar(funcion, params)`: `select futrack.<funcion>($1…) as r` → el jsonb.
- `jugador(req, res)`: lee o crea la cookie `ft_sesion` y devuelve el id con `futrack.sesion(token)` (recordado 30 min en memoria).
- `mismoOrigen(req)`: `sec-fetch-site` u `origin`. Frena a otras webs, no a scripts.
- `enviar(res, estado, cuerpo)`: JSON con `Cache-Control: private, no-store`.
- `error(res, e)`: traduce errores a `{ error, tipo }`. Los `ErrorServicio` del servicio traen `tipo` y `estado`; los `raise exception` de Postgres se reconocen por el texto (`'No hay reto'` → `sin_reto`…). Lo no reconocido se registra y sale como `Error del servidor`.

## `api/juego/[accion].js`

1. Solo `POST` y mismo origen.
2. `traspaso_canjear` se atiende **antes** de resolver la sesión (para no crear un jugador huérfano).
3. `jugador(req, res)` → id.
4. Acciones del reto (`sesion`, `empezar`, `responder`, `estadisticas`, `hoy`, `logros`, `cromos`) → funciones de Postgres. `conAvatar` añade el retrato del futbolista solo con la partida terminada.
5. El resto, por la tabla `SERVICIO` (`nombre_de_accion → método del servicio`): `servicio[metodo](jugador, cuerpo)`.

**Para añadir una acción**: método en el objeto que devuelve `crearServicio` + entrada en `SERVICIO` + función en `src/api/servidor.js`, `src/api/mock.js` y `src/api/index.js`.

## El servicio (`src/logica/servicio.js`)

`crearServicio(almacen, { reloj })` devuelve un objeto con ~60 acciones. Estructura del archivo (≈3.100 líneas):

| Líneas (aprox.) | Contenido |
|---|---|
| 1-90 | Importaciones, `refMiembro`, `ErrorServicio`, arranque y envoltorio del catálogo (cuelga las habilidades especiales). |
| 90-500 | Ayudantes del entrenador y del equipo: `entrenadorDe`, `puntosDeLiga`, `premiosAlDia`, `crecidoDe`, `miembrosDe`, `descansoAnterior`, `turnosSemana`, `plantillaDe`, `jugadasDe`, `equipoDe`, `decisionesLiga`, `ajustarOnce`. |
| 500-1000 | Modo carrera por dentro: `jugarClub`, `ponerAlDiaCarrera`, `decisionesCarrera`, `vistaLigaCarrera`, `vistaCarrera`, amistosos. |
| 1000-1300 | Liga: `rivalesDe`, `calendarioTemporada`, `moralEnLiga`, `fichaPartido`, sanciones y **`ponerAlDia`**. |
| 1300-1790 | Copa (`sortearCopa`, `rondasCopa`, `directoCopa`, `vistaCopa`), previa (`previaDe`, `previaJornada`), jugador de la semana, `partidoHasta`. |
| 1790-3100 | **Las acciones públicas**: `album`, `equipo`, `guardarEquipo`, `fichajes`, `avisos`, `premios`, `directo`, `ligas`, `carrera…`, `push…`, `avisosPush`, `liga`. |

### Piezas clave

- **`ponerAlDia(liga)`** — lee las jornadas guardadas; por cada semana de la temporada ya cerrada y sin jornada, monta las fichas (`equipoDe` → `fichaPartido`), las simula (`simularPartido`), las guarda (`guardarJornada`, `on conflict do nothing`) y, si era la última, cierra la temporada (palmarés). También sortea y juega la copa. Devuelve `{ liga, jornadas, directo, copa }`: la jornada cuyo directo no ha terminado va **aparte** en `directo` y no cuenta para nada todavía.
- **`equipoDe(jugador, lunes, corte, ligaId)`** — el once real de un jugador esa semana: plantilla de la semana (cromos + veteranos permitidos), alineación guardada o automática, decisiones de esa liga, forma, habilidades.
- **`miembrosDe(ligaId)`** — miembros con el nombre y escudo de su club, avatar del míster y estadio.
- **`caras(jugador, {nombres})`** — retrato (piezas y colores) de los futbolistas de un partido, por nombre, máx. 60; los que no están en el catálogo reciben uno por defecto. Lo pide `components/Caras.js`.
- **`cronica(jugador, {ref, soloLeer?})`** — crónica escrita de un partido terminado (`api/_cronica.js`): la guardada o, la primera vez, la escribe el modelo y la guarda. `partidoDeCronica` comprueba permiso y que haya acabado, y añade el contexto (`contextoCronica`). La ref `j|liga|lunes` da la portada de la jornada («La Gaceta», aún sin pantalla). Con `soloLeer` devuelve `{vista, porEscribir}` o lo guardado sin llamar al modelo; `t|liga|lunes` da los titulares ya escritos de la jornada.
- **`partidoHasta(partido, minuto)`** — recorta un partido al minuto en curso (directo). Junto con `copaVisible` y `tiempoPartido`, es la barrera anti-spoiler de los partidos.
- **`refMiembro(liga, jugador)`** — referencia opaca; el navegador nunca ve ids de otros jugadores.
- **`…AlDia`** (`premiosAlDia`, `jugadoresSemanaAlDia`, `propuestasAlDia`, `ponerAlDiaCarrera`) — concesiones perezosas e idempotentes: se calculan al consultarlas.
- **`avisos(jugador)`** — lo que necesita la barra y el inicio (fichajes, puntos del míster, directo, previa, copa, premios, jugador de la semana, carrera). **Se llama en cada cambio de pantalla**: es la acción más frecuente y toca casi todo.

### Acciones sondeadas (las que más cuestan)

| Acción | Quién | Cada |
|---|---|---|
| `avisos` | `main.js` tras cada ruta | cada navegación |
| `directo` | `DirectoScreen` | 5 s mientras hay partido, y tras cada inicio y final |
| `directos` | `JornadaDirectoScreen` | 5 s mientras hay partido |
| `carrera_directo` | `CarreraScreen` (directo) | 3,3 s, al cambiar de minuto (`oculta: true` en segundo plano) |
| `liga` | `LigasScreen` en directo | 5 s, con `soloDirecto: true` (solo marcadores) |
| `carrera` | `CarreraScreen` (pestaña Jornada en juego) | 5 s |

Cualquier lectura que cuelgue de estas acciones se multiplica. Ver [rendimiento.md](rendimiento.md).

## El almacén (`api/_futrack.js`)

Objeto `almacen` con ~80 métodos; cada uno es una o dos consultas. Es la **única** frontera entre el servicio y Neon, y su contrato es el mismo que el del almacén de la demo (`src/api/mock.js`, línea ~556, sobre localStorage). **Un método nuevo se añade en los dos.** Algunos son opcionales en la demo y el servicio los llama con `almacen.metodo?.()`.

Familias: catálogo y cromos · entrenador y equipo de la semana · ligas, miembros, jornadas, charlas, quinielas · copa · fichajes · reciclaje · premios y jugador de la semana · imágenes · modo carrera · avisos al móvil.

### Cachés en la memoria de la función

Una instancia de función vive de minutos a horas y atiende muchas peticiones; lo que se guarda en variables de módulo sobrevive entre ellas (y se pierde al arrancar otra instancia). Hay varias instancias a la vez: **nada de lo guardado puede darse por cierto sin comprobarlo**, salvo lo inmutable.

| Qué | Dónde | Cómo se mantiene al día |
|---|---|---|
| Catálogo (futbolistas, trayectorias, clubes) | `catalogo()` en `_futrack.js` | 5 min; después se compara una huella (`FIRMA_CATALOGO`: filas y suma de `xmin`) y solo se vuelve a bajar si cambia. |
| JSON grandes: jornadas, copa, jornadas de carrera, jsonb del club de carrera | `grandes(grupo, consulta)` | Cada fila con su versión (`xmin`). La consulta recibe las versiones conocidas y devuelve `null` en vez del JSON para las que no han cambiado. Siempre refleja la base; solo ahorra bytes. Guarda texto y hace `JSON.parse` por llamada (objetos nuevos cada vez: se pueden mutar). |
| Imágenes subidas | `MEMORIA` en `api/imagen/[clave].js` | Inmutables por clave. |
| Sesión (token → jugador) | `SESIONES` en `api/_comun.js` | Un token siempre es del mismo jugador; se vuelve a preguntar cada 30 min (así `visto_at` sigue al día). |
| `descansoAnterior`, `turnosSemana`, `jugadasDe` | Mapas en `servicio.js` | Caducidad corta (60 s a 5 min) o clave que incluye la semana. |

`xmin` es la columna de sistema de Postgres con la transacción que escribió la fila: cambia en cada `update`, así que sirve de número de versión sin añadir columnas.

## Avisos al móvil (Web Push)

- El jugador elige tipos en Ajustes (`TIPOS_AVISO` en `src/logica/avisosTipos.js`); la suscripción se guarda en `push_suscripciones`.
- `servicio.avisosPush()` calcula los avisos que tocan **ahora** (ventanas horarias de Madrid), cada uno con una clave única; `api/cron/avisos.js` los marca en `push_enviados` antes de mandarlos (nunca dos veces) y como mucho hace una pasada cada 4 min.
- `api/_push.js` cifra (aes128gcm, RFC 8291) y firma (VAPID ES256) con `node:crypto`. La clave privada está en `futrack.push_claves`.
- El reloj es `.github/workflows/avisos.yml`: cada 10 min de 15 a 20 UTC y, los domingos, cada 2 min durante la jornada.

## Seguridad (resumen)

- Secretos solo en el servidor; nunca con prefijo `VITE_`.
- `/api`: mismo origen y `private`. Excepciones deliberadas: `/api/kofi` (token de verificación) y `/r/` y `/p/` (rastreadores), que validan con listas cerradas y no exponen nada del reto ni marcadores.
- `api/admin/*`: clave en la URL (`ADMIN_CLAVE`).
- Entradas saneadas en el servicio (`limpio`, `…Limpio`, `validarImagen`); SQL siempre con parámetros.
- Pendiente (ver `CLAUDE.md` › Por hacer): límite de peticiones para el buscador y un rol de base de datos con permisos mínimos.
