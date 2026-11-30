# Futrack

Juego web diario de fútbol, tipo Wordle: **adivina el futbolista por su trayectoria de clubes**. Público: España, pensado sobre todo para móvil. Lema: «¿Reconoces su camino?».

Repo: `github.com/AlfonsoVL/fotrack` (el producto se llama **Futrack**; el repo se creó como `fotrack`). Proyecto independiente de Cinegma: **no compartir carpetas, base de datos ni proyecto de Vercel con `retorcine`/Cinegma**.

## Modo de juego (fase 1)
Cada día hay un jugador por nivel, el mismo para todos. Se muestra su trayectoria (escudos de arriba = primer club, abajo = último). El jugador elige nombres en un buscador con autocompletado: **6 intentos** y cada fallo desbloquea una pista.

| Nivel | Qué se ve |
|---|---|
| Fácil | Escudo, nombre del club y años. |
| Normal | Escudo y años. |
| Difícil | Solo escudos, con la etiqueta «Cedido» en las cesiones. |
| Leyenda | Los escudos aparecen de uno en uno: cada fallo destapa el siguiente club (además de la pista). |

- Pistas, siempre en este orden: posición → nacionalidad → década de nacimiento → selección y partidos → iniciales. El candado no dice cuál viene.
- Solo se puede responder eligiendo un nombre de la lista (un error al teclear no gasta intento). Repetir jugador no cuenta.
- Al terminar: ficha completa (trayectoria con nombres y años), dato curioso (2-3 líneas, **verificado en fuentes antes de cargarlo**), cromo ganado y compartir sin spoilers (`FUTRACK #n · ⭐ Fácil 3/6` + 🟥🟥🟩⬜⬜⬜).
- Racha global = días seguidos con al menos un acierto (hoy sin jugar todavía no la corta). Racha por nivel = aciertos seguidos de ese nivel en días consecutivos.
- Medallas en `src/api/logros-catalogo.js` (nombres gamberros de fútbol; `metrica` + `umbral`; las secretas salen como «???»).
- Cromos: cada acierto guarda un cromo (`bronce` fácil, `plata` normal, `oro` difícil, `leyenda`; marca «a la primera»). Es la base del **álbum por clubes** y del **equipo de la semana** (fases siguientes, diseño en la guía visual).
- Reto nuevo a medianoche de Madrid. Número de reto: días desde el 1 dic 2026.

## Técnica (misma base que Cinegma)
- Vite, JavaScript con módulos ES y CSS propio, **sin dependencias**. Las hojas se enlazan en `index.html` (así la app también corre sin Vite para pruebas).
- `src/styles/tokens.css`: único sitio con valores (tema oscuro por defecto = guía visual «estadio de noche»; claro con `data-theme='light'`; colores por nivel y por rareza; `prefers-reduced-motion`). `base.css` y `components.css` solo usan tokens; `pantallas.css` compone cada pantalla.
- Tipografías: Barlow Condensed (interfaz, logo en cursiva 900) y Barlow (texto).
- `src/api/index.js`: interfaz común (`conectar`, `empezarReto(nivel)`, `responder(retoId, {id, texto})`, `misEstadisticas`, `estadosDeHoy`, `misLogros`, `misCromos`, `buscarJugadores`). Adaptadores:
  - `mock.js`: juego completo en el navegador con localStorage (prefijo `futrack.`), datos en `src/data/`. Se usa sin configurar o con `?mock=1`; `?simular=error|sin_reto|limite|lento` fuerza estados.
  - `servidor.js`: llama a `/api/juego/<accion>` (Vercel Functions + Neon). Se activa con `VITE_API=1`. Con el servidor configurado **nunca se cae en la demo**: sin red → aviso; fallo de sesión → error con «Reintentar».
- `buscar.js`: contrato del autocompletado (mín. 2 caracteres, caché, AbortController, pausa ante 429; los 300 ms de espera están en `BuscadorJugador`). Las sugerencias solo traen el nombre.
- Escudos: `components/Escudo.js` pinta escudos **genéricos** (forma + colores + siglas, de `src/data/clubes.js`). Si el servidor manda `escudo.url`, se usa la imagen real. Sin fotos de jugadores (silueta).
- Rutas por hash: `#/`, `#/reto/<facil|normal|dificil|leyenda>`, `#/estadisticas`, `#/medallas`.
- PWA: `public/manifest.webmanifest`, iconos en `public/icons/` (balón con halo verde, generados con PIL), `public/sw.js` solo guarda la interfaz; `/api/` siempre va a la red. Al cambiar iconos, subir `?v=N` en `index.html`, manifiesto y `sw.js`.
- Vercel: funciones en `fra1` (Frankfurt), junto a la base de datos.

## Seguridad y anti-spoiler (reglas fijas)
- En producción **ningún dato que permita resolver el reto llega al navegador antes de tiempo**: el servidor manda solo los tramos y pistas visibles para el nivel y el número de fallos, y la ficha completa solo con la partida terminada. Los datos de `src/data/jugadores-demo.js` son solo para la demo.
- Secretos (`DATABASE_URL`…) solo en el servidor y en Vercel como variables *sensitive*; nunca con prefijo `VITE_`, nunca en el repo.
- Endpoints de `/api`: solo mismo origen y `cache-control: private`.

## Base de datos: Neon (pendiente de conectar)
- Organización `org-crimson-band-09590410`, proyecto `lucky-feather-82892543`, rama `production`, región Frankfurt. Servicios: Postgres + Auth (Better Auth, para la sesión anónima de cada jugador).
- Alta pendiente en local: `npm i -g neon@latest` → `neon init -y --org-id org-crimson-band-09590410 --project-id lucky-feather-82892543 --branch production --services postgres,auth` → `neon deploy` (deja las variables en `.env.local`). En el entorno de Claude no hay red para instalar paquetes: estos comandos los ejecuta el usuario.

## Datos (plan)
- Trayectorias, posición, nacionalidad, nacimiento y partidos internacionales: Wikidata (consultas SPARQL), limpiando cantera, filiales y selecciones; cesiones marcadas.
- Escudos: TheSportsDB (desde el servidor).
- Jugadores elegidos a mano por nivel (conocidos en España para Fácil; retirados para Leyenda). Datos curiosos verificados en fuentes.
- Precios de traspaso: no hay fuente abierta fiable; si se hace ese modo, curación manual.

## Por hacer
1. Conectar Neon (comandos de arriba) y escribir `/api/juego/*` con el mismo contrato que `mock.js`; sesión anónima con Neon Auth.
2. Esquema: `jugadores`, `clubes`, `trayectorias`, `retos` (fecha, nivel, jugador), `partidas`, `intentos`, `cromos`, `logros`, `jugador_logros`.
3. Importador desde Wikidata y calendario de retos (espaciar clubes y épocas; no repetir jugador).
4. Álbum de cromos por club y equipo de la semana con ligas de amigos (diseños en la guía visual).
