# Futrack

Juego web diario de fútbol, tipo Wordle: **adivina el futbolista por su trayectoria de clubes**. Público: España, pensado sobre todo para móvil. Lema: «¿Reconoces su camino?».

Repo: `github.com/AlfonsoVL/fotrack` (el producto se llama **Futrack**; el repo se creó como `fotrack`). Proyecto independiente de Cinegma: **no compartir carpetas, base de datos ni proyecto de Vercel con `retorcine`/Cinegma**.

## Modo de juego (fase 1)
Cada día hay un jugador por nivel, el mismo para todos, pero **cada jugador solo puede jugar un nivel al día**: el inicio pide confirmación y, al abrir un nivel (`empezar_reto`), los demás quedan cerrados hasta mañana (error `ya_elegido`; en el servidor con bloqueo por jugador). Así no se pueden mirar las cuatro trayectorias y quedarse con la más fácil. En la demo, `?simular=todos` salta la regla (solo para pruebas). Se muestra su trayectoria (escudos de arriba = primer club, abajo = último). El jugador elige nombres en un buscador con autocompletado: **6 intentos** y cada fallo desbloquea una pista.

| Nivel | Qué se ve |
|---|---|
| Fácil | Escudo, nombre del club y años. |
| Normal | Escudo y años. |
| Difícil | Solo escudos, con la etiqueta «Cedido» en las cesiones. |
| Leyenda | Leyendas ya retiradas. Los escudos aparecen de uno en uno: cada fallo destapa el siguiente club (además de la pista). Premio: cromo leyenda, el mejor (prestigio máximo en `atributos.js` + rareza +6). |

- Pistas, siempre en este orden: posición → nacionalidad → década de nacimiento → selección y partidos → iniciales. El candado no dice cuál viene.
- Solo se puede responder eligiendo un nombre de la lista: tocar una sugerencia lo completa en la caja y el botón «Probar» (o Intro) envía el intento (un error al teclear o un toque sin querer no gastan intento). Repetir jugador no cuenta. En móvil la lista se cierra al tocar fuera (no con `blur`), la caja sube al abrir el teclado y la lista se abre hacia arriba si abajo no cabe. Ojo: `.anim-fade` usa `backwards` (con `both` dejaba una capa propia y el pie tapaba la lista).
- Al terminar: ficha completa (trayectoria con nombres y años), dato curioso (2-3 líneas, **verificado en fuentes antes de cargarlo**), cromo ganado y compartir sin spoilers (`FUTRACK #n · ⭐ Fácil 3/6` + 🟥🟥🟩⬜⬜⬜).
- Racha global = días seguidos con al menos un acierto (hoy sin jugar todavía no la corta). Racha por nivel = aciertos seguidos de ese nivel en días consecutivos.
- Medallas en `src/api/logros-catalogo.js` (con un reto al día, «Hat-trick» = 3 Leyendas y «Póker» = un acierto en cada nivel; migración 005) (nombres gamberros de fútbol; `metrica` + `umbral`; las secretas salen como «???»).
- Cromos: cada acierto guarda un cromo (`bronce` fácil, `plata` normal, `oro` difícil, `leyenda`) con **calidad** en estrellas según los intentos (1 intento = 3★, 2-3 = 2★, 4-6 = 1★; `calidadCromo` en `atributos.js`). Tras acertar sale «¡Nuevo cromo!» y después el **sobre de regalo**: un cromo al azar (bronce 55 %, plata 30 %, oro 12 %, leyenda 3 %; 1★) de un futbolista de un reto ya pasado o que el jugador ya ha terminado (nunca de uno por jugar). En la base, `cromos.origen` = `reto` | `sobre` (único por jugador, reto y origen).

## Álbum, equipo de la semana y ligas (fase 2)
- Lógica común y pura en `src/logica/`: `atributos.js` (Ataque, Creación, Defensa, Portería y media; fórmula PROVISIONAL por posición, partidos con la selección y clubes grandes; se pueden fijar a mano en `futbolistas.ataque…porteria`; la rareza suma +0/+2/+4/+6 y la calidad +0/+1/+3), `album.js`, `equipo.js`, `liga.js` y `servicio.js` (acciones sobre un «almacén»: localStorage en `mock.js`, Neon en `api/_futrack.js`).
- **Álbum** (`#/album`, `#/album/<club>`, `#/album/repetidos`): una página por club con un hueco por cada futbolista del juego que jugó allí sin cesión; el cromo se pega en todas sus páginas. Los huecos vacíos solo dicen posición y época. Club completo: escudo dorado con corona. Repetidos: «Ofrecer a mi liga» aún no hace nada (intercambio pendiente).
- **Equipo de la semana** (`#/equipo`): 7 jugadores (formaciones 2-3-1, 3-2-1, 2-2-2) con los cromos conseguidos de lunes a domingo; los huecos los cubre un canterano (media 60). Fuera de posición: −10 de media y −1 de química. Química: cada jugador aporta solo su vínculo más fuerte (compañeros de verdad +4, misma selección +2, mismo club en otra época +1). Puntuación = media + química. Se cierra el domingo a las 20:00 (Madrid); sin alineación guardada se usa la automática.
- **Ligas** (`#/ligas`, `#/liga/<id>`, invitación `#/unirse/<CODIGO>`): código de 6 caracteres, hasta 20 equipos, nombre de equipo libre. **Temporadas** (migración 007): la liga nace «en inscripción» y el creador pulsa «Empezar temporada» (`empezar_temporada`, mínimo 2 equipos; empieza esta semana o, si ya cerró, la siguiente). Dura a ida y vuelta: 2·(n−1) jornadas con n par, 2·n con n impar. Al jugarse la última, campeón al `palmares` y estado `terminada` hasta que el creador empiece otra. Quien se une con la temporada en juego entra con el balance del último en ese momento (`liga_miembros.ventaja`: pts, pj, g, e, p, gf, gc; asterisco en la tabla) y juega desde la jornada siguiente. Cada domingo al cierre hay jornada (todos contra todos en rotación; con número impar uno descansa). Las jornadas se simulan al consultar la liga y se guardan (`jornadas`); el resultado es determinista (semilla liga|semana|equipos). Crónica con los goles y MVP. Al navegador no llegan los ids de los demás jugadores.
- Demo: al crear una liga se añaden tres rivales inventados con cromos aleatorios; `?simular=domingo` adelanta el reloj al domingo 21:00 para ver la semana cerrada y la jornada.
- Barra inferior: Inicio · Reto (el nivel elegido hoy; si no hay, el inicio para elegirlo) · Álbum · Mi equipo · Ligas (oculta durante un reto).
- Reto nuevo a medianoche de Madrid. Número de reto: días desde el 30 nov 2026 + 1.

## Modo mánager (fase 3)
Para que dos jugadores con los mismos cromos no tengan el mismo equipo. Lógica pura en `src/logica/manager.js`; acciones en `servicio.js` (`entrenador`, `guardarEntrenador`, `mejorarHabilidad`).
- **Mi club** (`#/club`, pestaña en Mi equipo): nombre del míster y del club, escudo propio (2 colores de `COLORES_CLUB` + patrón; siglas con `siglasDe`). Tabla `futrack.entrenadores` (jugador, nombre, club, colores, patron, habilidades). Al crear o unirse a una liga, el nombre del equipo se rellena con el del club; en las jornadas se pinta su escudo.
- **Habilidades** (0-5, fijas: no se recolocan): vestuario (suaviza la mala forma), coordinación (química ×(1 + 0,15·n)), ataque (+5 % ocasiones por nivel), defensa (−5 % al rival), contraataque (+6 % contra presión o posesión) y cantera (+2 de media a los canteranos). **1 punto por cada 7 días seguidos con algún acierto** (`puntosDeRacha`, sobre las fechas de los cromos de reto). Disponibles = ganados − gastados.
- **Decisiones de la semana** (en `equipos_semana`: `tactica`, `capitan`): táctica tipo piedra-papel-tijera (presión > posesión > autobús > contraataque > presión; las opuestas se anulan; ganar el cruce ×1,3 ocasiones, perderlo ×0,8; presión acelera el partido y el autobús lo frena) y capitán (su media cuenta doble). En el equipo se ve el rival del domingo de cada liga y la táctica que usó en su última jornada (nunca la de esta semana).
- **Forma de la semana**: −4 a +4 por cromo, distinta para cada entrenador y semana (`formaDe(jugador, futbolista, lunes, vestuario)`), se suma a la media.
- Simulación (`liga.js`): λ de goles según puntuación × `factorOcasiones` (táctica + habilidades); la crónica cuenta quién ganó la pizarra. Las jornadas guardan `tacticas` y el escudo de cada equipo.
- Demo: los rivales inventados tienen habilidades y una táctica por semana fijas por semilla.

## Avatares de los cromos
- SVG por capas en `public/avatares/sprite.svg` (símbolos `av-…`, viewBox 0 0 200 240) y `paletas.json`. Se inserta una vez en el DOM (`cargarSprite()` en `components/Avatar.js`) y cada avatar es un `<svg>` con `<use href="#av-…">` y variables CSS (`--piel`, `--pelo`, `--barba`, `--ojos`, `--camiseta-1/2`, `--camiseta-detalle`).
- `src/logica/avatar.js`: `avatarDe(futbolista, club)` elige piezas y colores (camiseta con colores y patrón del club; piel, pelo, peinado y barba desde `futbolista.avatar` o, si falta, deterministas por id). Portero lleva guantes. `clubPrincipal(f)` = club con más años (sin cesiones), para la ficha final. `AVATAR_CANTERANO` para huecos del equipo.
- Aspecto de cada futbolista: columna `futrack.futbolistas.avatar` (jsonb: piel 0-5, colorPelo, pelo, barba, cinta) y `ASPECTO` en `src/data/jugadores-demo.js`. Son caricaturas genéricas, nunca retratos.
- El avatar del final de partida solo se añade con la partida terminada (`conAvatar` en `api/_futrack.js`).

## Técnica (misma base que Cinegma)
- Vite, JavaScript con módulos ES y CSS propio, **sin dependencias**. Las hojas se enlazan en `index.html` (así la app también corre sin Vite para pruebas).
- `src/styles/tokens.css`: único sitio con valores (tema oscuro por defecto = guía visual «estadio de noche»; claro con `data-theme='light'`; colores por nivel y por rareza; `prefers-reduced-motion`). `base.css` y `components.css` solo usan tokens; `pantallas.css` compone cada pantalla.
- Tipografías: Barlow Condensed (interfaz) y Barlow (texto). Logo: imagen del usuario `public/logo-futrack.png` / `.webp` (fondo transparente, 760×358).
- Fidelidad al diseño (tablero de 12 pantallas y guía visual): engranaje de ajustes (tema claro/oscuro y reiniciar demo) en el inicio, fondo de estadio de noche en `--fondo-app`, pistas como fichas ✓ + candados con sus valores debajo, pantalla propia de fallo («¡Ups!» + pista nueva + Continuar), Difícil en columna centrada, Leyenda con escudo grande y «Trayectoria (n/?)», autocompletado debajo del buscador, victoria y derrota como los diseños 8 y 9, medallas solo con escudo y nombre.
- `src/api/index.js`: interfaz común (`conectar`, `empezarReto(nivel)`, `responder(retoId, {id, texto})`, `misEstadisticas`, `estadosDeHoy`, `misLogros`, `misCromos`, `buscarJugadores`). Adaptadores:
  - `mock.js`: juego completo en el navegador con localStorage (prefijo `futrack.`), datos en `src/data/`. Se usa sin configurar o con `?mock=1`; `?simular=error|sin_reto|limite|lento` fuerza estados.
  - `servidor.js`: llama a `/api/juego/<accion>` (Vercel Functions + Neon). Se activa con `VITE_API=1` (puesto en Vercel). Con el servidor configurado **nunca se cae en la demo**: sin red → aviso; fallo de sesión → error con «Reintentar».
- `buscar.js`: contrato del autocompletado (mín. 2 caracteres, caché, AbortController, pausa ante 429; los 300 ms de espera están en `BuscadorJugador`). Las sugerencias solo traen el nombre.
- Escudos: reales de TheSportsDB (`clubes.escudo_url`, tamaño `/small`), cargados con `GET /api/admin/escudos?clave=<ADMIN_CLAVE>` (busca por `clubes.busqueda` y desempata por `clubes.pais`; guarda en `escudo_equipo` el equipo elegido para revisarlo; `&rehacer=<id>` lo repite). Si no hay o no carga, `components/Escudo.js` pinta el genérico (forma + colores + siglas). La demo usa siempre los genéricos. Sin fotos de jugadores (silueta).
- Buscador: `src/data/nombres-extra.js` (~550 futbolistas conocidos) + los del juego, cargados en `futrack.nombres_buscador`. Al añadir futbolistas al juego, añadir también su nombre ahí.
- Rutas por hash: `#/`, `#/reto`, `#/reto/<facil|normal|dificil|leyenda>`, `#/estadisticas`, `#/medallas`, `#/album…`, `#/equipo`, `#/club`, `#/ligas`, `#/liga/<id>`, `#/unirse/<CODIGO>`.
- PWA: `public/manifest.webmanifest`, iconos en `public/icons/` (balón con halo verde, generados con PIL), `public/sw.js` solo guarda la interfaz; `/api/` siempre va a la red. Al cambiar iconos, subir `?v=N` en `index.html`, manifiesto y `sw.js`.
- Vercel: funciones en `fra1` (Frankfurt), junto a la base de datos.

## Seguridad y anti-spoiler (reglas fijas)
- En producción **ningún dato que permita resolver el reto llega al navegador antes de tiempo**: el servidor manda solo los tramos y pistas visibles para el nivel y el número de fallos, y la ficha completa solo con la partida terminada. Los datos de `src/data/jugadores-demo.js` son solo para la demo.
- Secretos (`DATABASE_URL`…) solo en el servidor y en Vercel como variables *sensitive*; nunca con prefijo `VITE_`, nunca en el repo.
- Endpoints de `/api`: solo mismo origen y `cache-control: private`.

## Base de datos: Neon
- Organización `org-crimson-band-09590410`, proyecto `lucky-feather-82892543`, rama `production` (`br-bold-morning-bgqfj12t`), base `neondb`, región Frankfurt. Se administra con el **MCP de Neon** (no hay CLI en el entorno de Claude). Neon Auth está activado (esquema `neon_auth`) pero aún no se usa.
- Todo vive en el esquema `futrack`. Migraciones en `db/migraciones/` (aplicar con `run_sql_transaction`, una sentencia por elemento). Semilla en `db/semilla/`, generada con `node db/generar_semilla.mjs > db/semilla/001_demo.sql` a partir de `src/data/` y `src/api/logros-catalogo.js`.
- Tablas: `clubes`, `futbolistas` (con `nivel`, `verificado` y atributos opcionales), `trayectorias` (orden, club, desde, hasta, cedido), `nombres_buscador`, `retos` (fecha, nivel, futbolista), `jugadores` (solo el hash del token de sesión), `partidas`, `intentos`, `cromos`, `logros`, `jugador_logros`, `equipos_semana` (jugador, semana = lunes, formación, alineación, táctica, capitán), `entrenadores`, `ligas` (código, nombre, creador), `liga_miembros` (equipo), `jornadas` (liga, semana, datos).
- API en Postgres (devuelven jsonb listo para pintar, mismo contrato que `mock.js`): `sesion(token)`, `empezar_reto(jugador, nivel)`, `responder(jugador, reto, texto)`, `mis_estadisticas`, `estados_hoy`, `mis_logros`, `mis_cromos`, `buscar_jugadores(q)`. `_estado(partida)` decide qué se ve: tramos según nivel (Leyenda: 1 + fallos), pistas = fallos, ficha y cromo solo con la partida terminada. Medallas: `_metricas` + `_evaluar_logros` al terminar cada partida.
- Calendario: `programar_retos(desde, dias, rehacer)` (migración 009) solo usa verificados y va por vueltas: en cada vuelta salen todos los del nivel una vez y nadie repite antes de n/2 días. Dentro de la vuelta elige el que menos se parece a los días anteriores (país: nunca tres días seguidos; club en común con los tres días anteriores; posición, inicial y década de ayer; país o club del mismo día en otro nivel), con cuotas para que el país mayoritario (España en Fácil) y los de Madrid/Barça no se queden para el final, y un azar estable por md5 para que no salga un ritmo fijo (España/extranjero alternos adelantaría la pista). `rehacer = true` vuelve a elegir los días que nadie ha jugado; los niveles sin verificados se dejan igual. Cargado del 30 nov 2026 al 29 mar 2027. El 1 dic se rehízo Fácil desde el 2 dic con los 54 verificados; Normal, Difícil y Leyenda siguen rotando los de la demo hasta que se verifiquen sus lotes (entonces: `select futrack.programar_retos('<mañana>', <días>, true)`). Número de reto = días desde el 30 nov 2026 + 1.
- Para probar sin dejar datos: un bloque `do $$ … raise exception '%', resultado; end $$` (el error devuelve el JSON y la transacción se deshace).

## Servidor (Vercel Functions)
- `api/_comun.js`: conexión con `@neondatabase/serverless` (HTTP), sesión anónima con cookie `ft_sesion` (HttpOnly, Secure, 2 años; en la base solo se guarda su hash), comprobación de mismo origen y traducción de errores de Postgres a `tipo`.
- `POST /api/juego/<accion>` (`api/juego/[accion].js`): `sesion`, `empezar` {nivel}, `responder` {retoId, texto}, `estadisticas`, `hoy`, `logros`, `cromos`; y con `api/_futrack.js` + `src/logica/servicio.js`: `album`, `pagina` {club}, `cromo` {futbolista}, `repetidos`, `equipo`, `candidatos` {formacion, alineacion, indice}, `guardar_equipo` {formacion, alineacion}, `ligas`, `crear_liga` {nombre, equipo}, `unirse_liga` {codigo, equipo}, `liga` {id}, `entrenador`, `guardar_entrenador` {nombre, club, colores, patron}, `mejorar_habilidad` {habilidad}; `guardar_equipo` admite también {tactica, capitan}. `GET /api/jugadores/buscar?q=`.
- Variables en Vercel (producción y preview): `ADMIN_CLAVE` (*sensitive*, para `/api/admin/*`), `DATABASE_URL` (*sensitive*, rol `neondb_owner`; pendiente: rol propio con permisos mínimos) y `VITE_API=1`.
- Con `VITE_API=1`, `vite.config.js` sustituye `src/api/mock.js` por `src/api/sin-demo.js`: los datos de la demo no viajan en el bundle de producción y `?mock=1` no hace nada.

## Importador de Wikidata
- `GET /api/admin/importar?clave=<ADMIN_CLAVE>&nivel=<nivel>&nombres=A|B|…` (hasta 5 por llamada; Vercel corta a los 60 s). Sin `guardar=1` es vista previa; `resumen=1` da una línea por futbolista; `rehacer=1` borra antes al futbolista si lo creó el importador, no está verificado ni tiene retos ni cromos; `qid=Q…` fuerza la entidad (con un solo nombre). El nombre del juego es el de la lista («Raúl»); el de Wikidata queda como alias.
- `api/_wikidata.js`: API `wbsearchentities` + `wbgetentities` (no SPARQL: tardaba ~50 s por jugador). Limpieza: fuera selecciones inferiores, filiales y canteras (por tipo, por nombre —B, Castilla, Mestalla, U19…— y por edad: etapas que empiezan antes de los 15 años; si siguen después de los 19 se dejan desde los 17), años imposibles fuera, la selección absoluta es la de más partidos (no suma Cataluña o Euskadi), cesiones por P1642, etapas seguidas en el mismo club juntas, a igual año primero el club dueño. Sin año de fin en la última etapa = en activo (año actual). Clubes: se casan con los existentes por qid o por nombre; los nuevos se crean con colores de P6364 y nombre corto.
- Cada futbolista se guarda en una transacción, con `verificado = false`. **Los no verificados no salen en el álbum ni en el calendario** (`api/_futrack.js` filtra por `verificado` o por tener retos; `programar_retos` solo usa verificados).
- Lote 1 (1 dic 2026): `db/importar/lote_1.json`, 200 futbolistas (50 por nivel). Después se fusionaron clubes duplicados con los originales (Flamengo, Betis, Parma, Sampdoria…), se limpiaron nombres («River Plate», «Colo-Colo», sin «F.C.») y se quitaron clubes huérfanos.
- Revisión del lote 1 en `db/importar/verificacion_lote_1.md` (cambios en la trayectoria, dato curioso y fuentes de cada uno). Fácil, hecho (54 verificados, 1 dic). Criterios: fuera clubes amateur tras la retirada, filiales y cantera; cesiones bien marcadas; etapas que se pisan corregidas; nombres de club de la época. Para renumerar una trayectoria tras borrar o mover etapas: `futrack._reordenar(id)` (migración 008). Pendiente: Normal, Difícil y Leyenda, y buscar escudos de los clubes nuevos (`/api/admin/escudos`).

## Datos (plan)
- Trayectorias, posición, nacionalidad, nacimiento y partidos internacionales: Wikidata (consultas SPARQL), limpiando cantera, filiales y selecciones; cesiones marcadas.
- Escudos: TheSportsDB (desde el servidor).
- Jugadores elegidos a mano por nivel (conocidos en España para Fácil; retirados para Leyenda). Datos curiosos verificados en fuentes.
- Precios de traspaso: no hay fuente abierta fiable; si se hace ese modo, curación manual.

## Por hacer
1. Verificar en fuentes los 16 futbolistas de ejemplo (años, cesiones, partidos internacionales, datos curiosos) y marcar `verificado`.
2. Verificar los lotes de Normal, Difícil y Leyenda y rehacer su calendario.
3. Límite de peticiones en el firewall de Vercel para `/api/jugadores/buscar` y rol de base de datos con permisos mínimos.
4. Revisar a mano los atributos de los cromos; intercambio de repetidos entre miembros de una liga; cuentas para no perder el álbum al cambiar de móvil (Neon Auth).
