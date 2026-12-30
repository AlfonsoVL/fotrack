# Base de datos

Postgres en **Neon** (proyecto `lucky-feather-82892543`, rama `production`, base `neondb`, Frankfurt). Todo vive en el esquema `futrack`. Se administra con el MCP de Neon; desde el código se accede con `@neondatabase/serverless` por HTTP (`db()` en `api/_comun.js`).

## Migraciones

- `db/migraciones/NNN_nombre.sql`, numeradas y acumulativas (001-061 a 19 dic 2026). **No hay tabla de migraciones aplicadas**: se aplican a mano (MCP `run_sql_transaction`, una sentencia por elemento) y se anota en `CLAUDE.md`.
- Casi todas son idempotentes (`create table if not exists`, `add column if not exists`, `create or replace function`).
- Una función de Postgres que cambia se **redefine entera** en la migración nueva; la versión vigente de una función es la de la migración más alta que la contenga (`grep -l "function futrack.responder" db/migraciones/*.sql | tail -1`).
- `db/semilla/001_demo.sql` se genera con `node db/generar_semilla.mjs` a partir de `src/data/`.
- Para probar algo sin dejar datos: `do $$ … raise exception '%', resultado; end $$` (el error devuelve el JSON y la transacción se deshace).

## Tablas y relaciones

`→` indica clave ajena. Entre corchetes, la migración que crea la tabla; tras `+`, columnas añadidas después.

### Catálogo (datos del juego, los mismos para todos)

| Tabla | Columnas | Notas |
|---|---|---|
| `clubes` [001] | id (texto), nombre, siglas, color1, color2, patron, escudo_url + busqueda, pais, escudo_equipo, wikidata, color3, camiseta | Escudos reales de TheSportsDB en `escudo_url`. |
| `futbolistas` [001] | id (texto), nombre, alias[], posicion, pais, bandera, nacimiento, seleccion_pais, seleccion_partidos, dato, nivel, verificado + ataque, creacion, defensa, porteria, avatar (jsonb), wikidata, media | Solo los `verificado` salen en álbum y calendario. `media` puesta a mano → rareza. |
| `trayectorias` [001] | futbolista_id→futbolistas, orden, club_id→clubes, desde, hasta, cedido · PK (futbolista_id, orden) | La solución del reto. |
| `nombres_buscador` [001] | nombre, clave + fama | Nombres para el autocompletado (índice único `text_pattern_ops` sobre `clave`). `fama` = artículos en Wikipedia, nunca a mano. Altas de un lote con `alta_nombres(ids)` [111]. |
| `retos` [001] | id, fecha, nivel, futbolista_id→futbolistas + libre [121] · únicos (fecha, nivel) con y sin `libre` | Calendario: un futbolista por nivel y día (`programar_retos`). `libre` = el de quien no tiene club; se crea el mismo día, nunca antes. Vista `retos_calendario` = solo los del calendario. |
| `logros` [001] | id, nombre, descripcion, metrica, umbral, icono, secreta, orden + categoria, grado | Catálogo de medallas; espejo de `src/api/logros-catalogo.js`. |

### Jugador y reto diario

| Tabla | Columnas | Notas |
|---|---|---|
| `jugadores` [001] | id (uuid), token_hash, creado_at, visto_at | Sesión anónima. |
| `jugador_tokens` [045] | token_hash, jugador_id→jugadores | Más dispositivos para el mismo jugador (traspaso). |
| `traspasos`, `traspasos_fallos` [045] | codigo_hash, jugador_id, expira_at · at | Códigos de traspaso de 10 min y freno de intentos. |
| `partidas` [001] | id, jugador_id→jugadores, reto_id→retos, estado, creada_at, terminada_at + salio [122] · único (jugador_id, reto_id) | Una por jugador y reto. |
| `intentos` [001] | id, partida_id→partidas, nombre, acierto | Índice (partida_id, id). |
| `cromos` [001] | id, jugador_id→jugadores, futbolista_id→futbolistas, reto_id→retos, rareza, a_la_primera, creado_at + origen, calidad, fichado_at, sin_extra [122], fresco [142: fichado que cuenta como de la semana en que llega; sin sello ni estrellas] | `origen`: reto · sobre · fichaje · premio · consuelo · reciclaje. Índice único (jugador, reto, origen) solo para `reto`. |
| `jugador_logros` [001] | jugador_id, logro_id→logros, conseguido_at | |

### Equipo, club y ligas de cromos

| Tabla | Columnas | Notas |
|---|---|---|
| `entrenadores` [004] | jugador_id→jugadores (PK), nombre, club, colores, patron, habilidades + estadio, estadio_nombre, escudo_img, avatar | Un entrenador (club) por jugador, para todas sus ligas. |
| `equipos_semana` [003] | jugador_id, semana (lunes) · PK; formacion, alineacion + tactica, capitan, suplentes, cesped, roles, entrenamiento, lanzador, plan_b, marcaje, por_liga | Decisiones de la semana. `por_liga` = {de, ligas: {id: once y táctica}, usadas, amistoso}: el equipo de cada liga; las columnas son las de la liga `de`. Sin fila = alineación automática. |
| `alineaciones_favoritas` [022] | jugador_id (PK), datos | desde el 20 dic `datos` = {lista: [hasta 5 favoritas con id y nombre]}; las filas viejas (una favorita suelta) se leen como la primera |
| `ligas` [003] | id, codigo, nombre, creador→jugadores + estado, temporada, inicio, total, palmares, escudo_img | `estado`: inscripcion · jugando · terminada. |
| `liga_miembros` [003] | liga_id→ligas, jugador_id→jugadores · PK; equipo, unido_at + ventaja | Índice por jugador. |
| `jornadas` [003] | liga_id→ligas, semana · PK; **datos (jsonb grande)**, jugada_at | Jornada simulada completa: partidos con alineaciones, hechos, estadísticas, crónica. |
| `copas` [046] | liga_id, temporada · PK; **datos (jsonb grande)** | Cuadro y partidos de la copa. |
| `amistosos` [119] | id · PK; semana, de, para (null = IA), estado (pendiente · aceptado · rechazado · retirado), tactica_de, tactica_para (solo para ese partido), rival (el de la IA), **datos (jsonb grande)** | Amistoso del viernes de cada míster. Se escribe con `amistoso_retar`, `amistoso_responder`, `amistoso_retirar` y `amistoso_tactica` (bloqueo por semana). |
| `cronicas` [085] | clave (ref del partido) · PK; titular, texto, modelo, tokens, intentos, pedida_at | Crónica escrita de cada partido; `texto` null = escribiéndose o fallida. |
| `charlas` [021] | liga_id, jugador_id, semana · PK; opcion, efecto, reaccion | Charla tras cada partido. |
| `quinielas` [031] | liga_id, jugador_id, semana · PK; signo, mios, suyos, local_id [120: partido elegido por quien descansa] | |
| `inocentes` [100] | jugador_id · PK; personaje, abierto_at | Sobre de broma del 28 dic; no cuentan en el juego. |
| `premios` [031] | jugador_id, tipo, clave · PK; datos, sobre_abierto, sobre_cromo_id | `tipo`: duelo · quiniela · rescate · regalo · copa. |
| `jugadores_semana` [027] | jugador_id, semana · PK; futbolista_id, datos, sobre_abierto… | |
| `fichajes_ofertas` [016] | id, jugador_id, futbolista_id · único | Cromos marcados como «Lo ofrezco». |
| `fichajes_propuestas` [016] | id, de, para (→jugadores), liga_id, pide, da (→futbolistas), pide_mas, da_mas [142: el resto en un varios por uno], estado | Índices por `de` y por `para`. |
| `cromos_cedidos` [142] | jugador_id, futbolista_id, cedido_at | Lo que cambió: sigue pegado en el álbum y, si lo recupera, no llega como nuevo. |
| `fichajes_protegidos` · `fichajes_interes` · `fichajes_busco` [142] | «No se cambia» · «Me interesa» · «Busco» por tipo, sin nombres | Caducan al leerlos (7 días el interés). |
| `reciclajes` [039] | id, jugador_id, entregados, futbolista_id, rareza, cromo_id | Registro. |
| `imagenes` [040] | clave (hash), jugador_id, tipo, datos (base64) | Escudos subidos; inmutables por clave. |

### Modo carrera

| Tabla | Columnas | Notas |
|---|---|---|
| `carrera_clubes` [047] | id, codigo, nombre, colores, patron, escudo_img, capitan→jugadores, estado, temporada + inicio, **plan, rivales, palmares, amistosos (jsonb)** | Un club de amigos. La categoría no es columna: sale del palmarés. |
| `carrera_futbolistas` [047] | club_id→carrera_clubes, jugador_id→jugadores · PK; nombre, posicion, pie, avatar, mejoras, gastados + secundaria, estilo, energia, entrenamiento, entreno, pais, especiales, reparto, visto_at | Un futbolista por persona (`jugador_id` único). `visto_at` se escribe durante el directo. |
| `carrera_jornadas` [048] | club_id, temporada, numero · PK; fecha, **datos (jsonb grande)** | Incluye `pendiente` (fichas y momentos) mientras se juega. |
| `carrera_decisiones` [049] | club_id, temporada, numero, jugador_id · PK; datos | Momentos clave y órdenes. Temporada 0 = amistosos. |

### Avisos al móvil

| Tabla | Columnas |
|---|---|
| `push_suscripciones` [056] | endpoint, jugador_id, p256dh, auth, ultimo_ok, fallos + tipos |
| `push_enviados` [056] | clave, enviado_at (cada aviso sale una vez; fila `reloj` = última pasada) |
| `gastos_neon` [101] | mes · PK, usd, usd_por_euro, consultado_at (turno de una hora), actualizado_at |
| `donaciones` [101] | id (message_id de Ko-fi) · PK, importe, moneda, euros, donada_at. Importe entero: la comisión se descuenta al leer. Sin datos de quien dona. |
| `push_claves` [056] | id, privada (clave VAPID generada dentro de Neon) |

### Diagrama de relaciones (resumen)

```
futbolistas ─< trayectorias >─ clubes
     │
     ├─< retos ─< partidas ─< intentos
     │      └────< cromos >── jugadores ──< jugador_tokens
     │                            │
     │        entrenadores (1:1) ─┤── equipos_semana (por semana)
     │                            │── alineaciones_favoritas (1:1)
     │                            │── premios · jugadores_semana · jugador_logros
     │                            │
     │              ligas ─< liga_miembros >─┘
     │                │─< jornadas (semana)      │─< charlas · quinielas (liga, jugador, semana)
     │                │─< copas (temporada)      └─< fichajes_propuestas
     │
     └─< fichajes_ofertas >─ jugadores

carrera_clubes ─< carrera_futbolistas >─ jugadores
       │─< carrera_jornadas (temporada, número)
       └─< carrera_decisiones (temporada, número, jugador)
```

## Funciones de Postgres

Devuelven `jsonb` listo para pintar, con el mismo contrato que `src/api/mock.js`.

| Función | Qué hace |
|---|---|
| `sesion(token)` | Devuelve el id del jugador (lo crea si no existe); reconoce `jugador_tokens`. Se llama en **cada** petición. |
| `empezar_reto(jugador, nivel)` · `responder(jugador, reto, texto, salio)` | El reto diario. Bloqueo por jugador para «un nivel al día». Al acertar o fallar crean cromos, sobres y consolación y evalúan logros. |
| `_estado(partida)` | **Decide qué se ve**: tramos según nivel y fallos, pistas, y la ficha completa solo con la partida terminada. |
| `estados_hoy` · `mis_estadisticas` · `mis_cromos` · `mis_logros` · `logros_vitrina(jugador, extra)` | Lecturas del jugador. |
| `_metricas` · `_evaluar_logros` | Métricas para medallas (con lista blanca de métricas `extra` que calcula el servidor en JS). |
| `buscar_jugadores(q)` | Autocompletado (mín. 3 letras; orden por prefijo y fama). |
| `_elegir_sobre` · `_elegir_consuelo` · `_bolsa_sobres` · `abrir_premio` · `abrir_sobre_semana` | Sobres y premios. |
| `fichaje_cerrar` [142] · `reciclar` | Cambios atómicos de cromos (`fichaje_ejecutar` ya no se usa). |
| `traspaso_crear` · `traspaso_canjear` | Llevar la cuenta a otro dispositivo. |
| `reto_libre(jugador)` [121] | null si juega el calendario de siempre; si le toca el reto libre, {motivo: `sin_club` o `espera` (menos de 7 días desde su primer cromo o desde que creó el club; migración 123), desde}. |
| `programar_retos(desde, dias, rehacer)` | Calendario de retos. **Ojo**: relanzarlo con `rehacer = true` deshace el equilibrado manual (ver `CLAUDE.md`). |
| `_rareza_jugador` · `_rareza_formula` · `_reto_de` · `_comparten_club` · `_escudo` · `_reordenar` · `normalizar` · `hoy_madrid` | Auxiliares. |

## Índices

Además de claves primarias y únicas: `carrera_futbolistas(club_id)`, `fichajes_propuestas(de)`, `fichajes_propuestas(para)`, `imagenes(jugador_id, creado_at)`, `intentos(partida_id, id)`, `jugador_tokens(jugador_id)`, `liga_miembros(jugador_id)`, `nombres_buscador(clave text_pattern_ops)`, `push_suscripciones(jugador_id)`, `reciclajes(jugador_id, creado_at)`, `cromos(jugador_id, reto_id, origen)` único parcial.

Las tablas son pequeñas (decenas de jugadores); los índices que faltan se listan en [rendimiento.md](rendimiento.md) solo si la revisión los considera necesarios.

## Dónde se guarda lo grande

Los JSON que pesan son `jornadas.datos`, `copas.datos`, `carrera_jornadas.datos` y, en `carrera_clubes`, `amistosos` (con sus partidos), `rivales`, `plan` y `palmares`. **Nunca leerlos con un `select datos` directo en código que se ejecute a menudo**: usar los métodos del almacén (`jornadas`, `copa`, `carreraJornadas`, `carreraClub`), que pasan por `grandes()` y solo bajan las filas que han cambiado.
