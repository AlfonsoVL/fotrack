# Arquitectura

## Piezas

```
┌──────────────────────── Navegador (PWA, móvil) ────────────────────────┐
│ index.html + src/main.js (enrutador por hash)                          │
│   └─ src/screens/*  →  src/components/*  →  src/lib/dom.js (h, render) │
│   └─ src/api/index.js  ── elige adaptador ──┐                          │
│        ├─ servidor.js  (fetch POST /api/juego/<accion>)   producción   │
│        └─ mock.js      (localStorage + src/logica/servicio.js)  demo   │
│ public/sw.js: guarda la interfaz; /api/ siempre va a la red            │
└───────────────────────────────┬────────────────────────────────────────┘
                                │ HTTPS, mismo origen, cookie ft_sesion
┌───────────────────────────────▼──────── Vercel Functions (fra1) ───────┐
│ api/juego/[accion].js   una función para todas las acciones del juego  │
│   ├─ reto diario → llamar('empezar_reto' | 'responder' | …)  ──────────┼──┐
│   └─ lo demás    → servicio.<accion>(jugador, cuerpo)                  │  │
│        servicio = crearServicio(almacen)   (src/logica/servicio.js)    │  │
│        almacen  = api/_futrack.js          (SQL + cachés en memoria)   │  │
│ api/jugadores/buscar.js · api/imagen/[clave].js · api/partido.js       │  │
│ api/r.js · api/cron/avisos.js · api/admin/*                            │  │
└───────────────────────────────┬────────────────────────────────────────┘  │
                                │ @neondatabase/serverless (HTTP)           │
┌───────────────────────────────▼──────── Neon · Postgres (Frankfurt) ───┐  │
│ esquema futrack: tablas + funciones que devuelven jsonb listo  ◄───────┼──┘
└────────────────────────────────────────────────────────────────────────┘

Fuera: GitHub Actions (.github/workflows/avisos.yml) llama a /api/cron/avisos.
       TheSportsDB (escudos) y Wikidata (importador), solo desde api/admin/*.
```

## Dos motores de juego

| | Reto diario (fase 1) | Álbum, equipo, ligas, copa, carrera (fases 2-3) |
|---|---|---|
| Dónde está la lógica | Funciones de Postgres (`db/migraciones/`) | JavaScript en `src/logica/` |
| Quién decide qué se ve | `futrack._estado(partida)` | `servicio.js` (vistas: `copaVisible`, `partidoHasta`, `refMiembro`…) |
| Demo en el navegador | `src/api/mock.js` reimplementa el reto con `src/data/` | El mismo `servicio.js` con el almacén de `mock.js` |
| Contrato | `mock.js` y las funciones SQL devuelven el mismo JSON | Un solo código para los dos |

Consecuencia práctica: **un cambio en el reto diario se hace dos veces** (migración SQL + `mock.js`/`logica/equipo.js` para la demo); un cambio en ligas o carrera, una sola vez en `src/logica/`.

## Camino de una petición (producción)

Ejemplo: abrir una liga (`#/liga/7`).

1. `LigaScreen` llama a `api.liga({ id })` → `src/api/index.js` → `servidor.js` → `POST /api/juego/liga`.
2. `api/juego/[accion].js`: comprueba método y mismo origen, lee el cuerpo, resuelve la sesión (`jugador(req, res)` → `futrack.sesion(token)`, recordada 30 min en la memoria de la función) y despacha por la tabla `SERVICIO` a `servicio.liga(jugador, cuerpo)`.
3. `servicio.liga` (en `src/logica/servicio.js`): lee la liga y llama a `ponerAlDia(liga)`, que simula y guarda las jornadas cuyo cierre ya pasó y aún no existen (y las rondas de copa), y devuelve `{ liga, jornadas, directo, copa }`.
4. Con eso arma la vista: clasificación, calendario, duelo, copa, moral… quitando lo que aún no se puede ver (la jornada en directo va aparte y recortada al minuto en curso) y sustituyendo los ids de otros jugadores por referencias opacas (`refMiembro`).
5. `enviar(res, 200, vista)` con `Cache-Control: private, no-store`.

El almacén (`api/_futrack.js`) hace las consultas. Cada `db().query(...)` es **una petición HTTP a Neon**: no hay conexión persistente ni transacciones multi-sentencia desde JavaScript (lo atómico se hace en funciones de Postgres: `fichaje_ejecutar`, `reciclar`, `abrir_premio`…).

## El tiempo: nada corre en segundo plano

- No hay procesos que jueguen las jornadas. **Todo se calcula cuando alguien lo pide** y se guarda: `ponerAlDia` (ligas y copa), `ponerAlDiaCarrera` (liga del modo carrera), `premiosAlDia`, `jugadoresSemanaAlDia`, `propuestasAlDia`.
- Para que dé igual quién lo pida primero, **todo es determinista**: la simulación usa un azar con semilla (`liga|semana|equipos`…) y las escrituras son `insert … on conflict do nothing`.
- El «directo» es una ilusión de reloj: el partido ya está simulado y guardado desde las 20:00; el servidor solo entrega los hechos hasta el minuto que toca (`partidoHasta`) según la hora del servidor.
- La única tarea programada es el envío de avisos al móvil (GitHub Actions → `/api/cron/avisos`).
- El reloj del juego es **Europe/Madrid**. La semana va de lunes a domingo y se identifica por la fecha de su lunes (`YYYY-MM-DD`).

## Identidad y sesión

- Sesión anónima: cookie `ft_sesion` (HttpOnly, Secure, 2 años). En la base solo se guarda su hash (`jugadores.token_hash`, y `jugador_tokens` para varios dispositivos tras un traspaso de cuenta).
- No hay cuentas ni correo. El id del jugador (uuid) **nunca sale del servidor** para otros jugadores: se usan `refMiembro(liga, jugador)` (hash FNV opaco) y claves por liga.
- Al unirse a una liga se avisa si la cuenta es nueva o si ya hay un equipo con el mismo nombre (`equipo_repetido`), para no duplicar el equipo de quien perdió su sesión.

## Despliegue

- **Vercel**: build `vite build` → `dist/`; funciones en `api/` (región `fra1`, junto a Neon). `main` despliega producción; las demás ramas no despliegan solas (`git.deploymentEnabled` en `vercel.json`): el preview se pide cuando haga falta (usa la misma base salvo la rama `carrera`, con su rama de Neon).
- **Variables** (Vercel, *sensitive*): `DATABASE_URL`, `ADMIN_CLAVE`, `NEON_AI_GATEWAY_TOKEN` (y `NEON_AI_GATEWAY_BASE_URL`, sin secreto; crónicas); `VITE_API=1` activa el adaptador de servidor y saca la demo del bundle (`vite.config.js` cambia `mock.js` por `sin-demo.js`). Opcionales: `CRON_SECRET`, `VAPID_PRIVATE_KEY`.
- **Migraciones**: archivos numerados en `db/migraciones/`, aplicados a mano con el MCP de Neon (no hay herramienta de migraciones ni registro de las aplicadas; ver [base-de-datos.md](base-de-datos.md)).
- **Reescrituras** (`vercel.json`): `/r/...` → `api/r.js` (resultado compartido) y `/p/...` → `api/partido.js` (partido compartido, con imagen generada con `sharp`).

## Límites que condicionan el diseño

| Límite | Efecto |
|---|---|
| Neon gratuito: 5 GB de salida al mes, cómputo limitado | Lecturas de JSON grandes con versión (`grandes()`), catálogo con huella, nada de sondeos innecesarios. |
| Vercel Hobby: 12 funciones por despliegue (hay 9) | Todas las acciones del juego comparten `api/juego/[accion].js`. Los archivos que empiezan por `_` no cuentan. |
| Vercel: 60 s por función | El importador y los cargadores de `api/admin/` trabajan por tandas pequeñas. |
| Sin dependencias en el navegador | DOM a mano, sin librerías de estado ni de rutas. |
