# Estructura del repositorio

```
fotrack/
├─ index.html              Página única. Enlaza las cinco hojas de estilo y src/main.js.
├─ vite.config.js          Con VITE_API=1 cambia src/api/mock.js por sin-demo.js (la demo no viaja).
├─ vercel.json             Región, cabeceras de caché, reescrituras /r y /p, opciones de api/partido.js.
├─ package.json            Vite (dev) · @neondatabase/serverless, sharp y @anthropic-ai/sdk (servidor).
├─ CLAUDE.md               Diario del producto: reglas, decisiones, cifras. Leerlo antes de tocar un modo.
├─ docs/ai/                Esta documentación.
├─ .github/workflows/avisos.yml   Reloj de los avisos al móvil.
│
├─ src/                    ── NAVEGADOR (y lógica compartida) ──
│  ├─ main.js              Arranque, enrutador por hash, avisos de la barra, service worker, versión nueva.
│  ├─ api/                 Frontera con los datos
│  │  ├─ index.js          Interfaz común; elige adaptador en conectar().
│  │  ├─ servidor.js       Adaptador real: fetch a /api/juego/<accion>.
│  │  ├─ mock.js           Demo completa en localStorage (reto + almacén para servicio.js).
│  │  ├─ sin-demo.js       Sustituto vacío de mock.js en producción.
│  │  ├─ buscar.js         Autocompletado: caché, cancelación, pausa ante 429.
│  │  ├─ errores.js · constantes.js · logros-catalogo.js
│  ├─ screens/             Una pantalla por ruta (ver cliente.md)
│  ├─ components/          Piezas reutilizables (devuelven nodos DOM)
│  ├─ lib/                 Utilidades del navegador
│  │  ├─ dom.js            h(), render(), append(), clear()
│  │  ├─ storage.js        localStorage con prefijo «futrack.» y try/catch
│  │  ├─ icons.js          Iconos de línea (Lucide) en SVG
│  │  ├─ format.js · share.js · imagen.js (preparar escudos) · juegoLimpio.js
│  │  ├─ sonidos.js · narrador.js   Web Audio: silbato, gol, voz del narrador
│  │  └─ instalar.js · ampliarEscudo.js
│  ├─ logica/              LÓGICA PURA COMPARTIDA con el servidor (ver logica.md)
│  │  └─ servicio.js       Orquestador: acciones sobre un almacén
│  ├─ data/                Datos estáticos: demo (jugadores-demo, clubes), medias a mano, nombres del
│  │                       buscador, novedades, medidas de piezas ilustradas
│  └─ styles/
│     ├─ tokens.css        ÚNICO sitio con valores (colores, tamaños, temas claro y oscuro)
│     ├─ base.css · components.css · pantallas.css
│     └─ modos.css         Fases 2-3: álbum, equipo, ligas, directo, carrera (≈4.000 líneas)
│
├─ api/                    ── SERVIDOR (Vercel Functions; ver servidor.md) ──
│  ├─ _comun.js            Conexión, sesión, respuestas y errores
│  ├─ _futrack.js          Almacén de Neon + cachés + instancia del servicio
│  ├─ _cronica.js          Crónica de cada partido con Claude Haiku (AI Gateway de Neon)
│  ├─ _push.js · _wikidata.js · _fuentes/
│  ├─ juego/[accion].js    Todas las acciones del juego
│  ├─ jugadores/buscar.js · imagen/[clave].js · partido.js · r.js
│  ├─ cron/avisos.js
│  └─ admin/escudos.js · importar.js · nombres.js
│
├─ db/                     ── BASE DE DATOS (ver base-de-datos.md) ──
│  ├─ migraciones/         001…061, se aplican a mano en Neon
│  ├─ semilla/001_demo.sql · generar_semilla.mjs
│  ├─ importar/            Lotes de futbolistas y sus verificaciones en fuentes (.md)
│  └─ aspecto/             Aspecto de futbolistas y equipaciones → genera la migración 010
│
├─ public/                 Estáticos servidos tal cual (≈12 MB)
│  ├─ sw.js · manifest.webmanifest · icons/ · og/ · logo-futrack.*
│  ├─ cromos/              Marcos, siluetas, fondo, campo, pizarra, sobre
│  ├─ jugadores/           Piezas del retrato (caras, pelos, barbas, camisetas)
│  ├─ avatares/            Sprite SVG de reserva y paletas
│  ├─ logros/ · sellos/ · especiales/ · iconos/ · copa/ · sorteo/ · escudos-carrera/
│  └─ narrador/            Voz del narrador (mp3)
│
└─ tools/                  Scripts fuera de la app
   ├─ *.py                 Preparación de ilustraciones (recortes, quitar croma). Ejecutar con python3 -I.
   ├─ partido_*.mjs, plan_b_*.mjs, simular_*.mjs, revisar_*.mjs, narrador_marcador.mjs
   │                       Simulaciones y comprobaciones del motor (node, sin base de datos)
   ├─ medias_sql.mjs · equilibrar_calendario.py   Generadores de migraciones
   └─ prompts_*.json       Prompts con los que el usuario genera las ilustraciones
```

## Dónde tocar según lo que cambie

| Quiero… | Archivos |
|---|---|
| Cambiar una regla del reto diario | Migración nueva (`responder`, `_estado`…) **y** `src/api/mock.js` / `src/logica/equipo.js` para la demo; textos en `components/ComoFuncionaRetos.js`. |
| Cambiar el motor del partido | `src/logica/liga.js` (+ `acciones.js`, `cronica.js`, `narracion.js`), con fecha de entrada en vigor si altera resultados; comprobar con `tools/partido_invariantes.mjs`; regla en `components/ReglasLiga.js`. |
| Añadir una acción de servidor | `servicio.js` + tabla `SERVICIO` de `api/juego/[accion].js` + `src/api/servidor.js`, `mock.js`, `index.js`. |
| Guardar un dato nuevo | Migración + método en `api/_futrack.js` **y** en el almacén de `src/api/mock.js`. |
| Añadir una pantalla | `src/screens/X.js` + rama en `enrutar()` de `src/main.js` + estilos en `modos.css`. |
| Añadir futbolistas | Ver `CLAUDE.md` › Datos e Importador: media, aspecto, equipación, escudos, nombres del buscador, habilidad especial, equilibrio por posición y calendario. |
| Añadir una ilustración | Script de `tools/` → `public/<carpeta>/` → subir `VERSION` en `public/sw.js` si se rehace un archivo con el mismo nombre. |
| Añadir un aviso al móvil | `TIPOS_AVISO` (`src/logica/avisosTipos.js`) + `avisosPush` en `servicio.js`. |
| Anunciar una función grande | Entrada en `src/data/novedades.js`. |
