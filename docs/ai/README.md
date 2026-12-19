# Documentación para agentes

Mapa técnico de Futrack para quien llegue nuevo al código (persona o agente). Complementa a `CLAUDE.md`, que es el **diario del producto**: reglas del juego, decisiones tomadas con el usuario, cifras de equilibrio y fechas. Aquí está el **cómo está montado**.

| Documento | Para qué |
|---|---|
| [arquitectura.md](arquitectura.md) | Las piezas, cómo se hablan y el camino de una petición. Empieza por aquí. |
| [estructura.md](estructura.md) | Qué hay en cada carpeta y en cada archivo importante. |
| [cliente.md](cliente.md) | Navegador: enrutador, pantallas, componentes, adaptadores de API, almacenamiento, service worker. |
| [servidor.md](servidor.md) | Vercel Functions, sesión, acciones, el servicio y el almacén, cachés, avisos al móvil. |
| [logica.md](logica.md) | Los módulos de `src/logica/` (lógica pura compartida), sus dependencias y el reloj del juego. |
| [base-de-datos.md](base-de-datos.md) | Neon: tablas, relaciones, funciones de Postgres, índices y migraciones. |
| [rendimiento.md](rendimiento.md) | Revisión de rendimiento del 19 dic 2026: qué se arregló, qué queda y cómo medirlo. |
| [convenciones.md](convenciones.md) | Reglas que no se rompen y recetas para los cambios más comunes. |
| [pendiente.md](pendiente.md) | Lista de lo que falta por probar en la preview de la rama `bbdd` (temporal). |

## Lo imprescindible en diez líneas

1. **Un solo repositorio, tres sitios donde corre código**: el navegador (`src/`), las funciones de Vercel (`api/`) y Postgres (`db/migraciones/`, esquema `futrack`).
2. **`src/logica/` es lógica pura compartida**: la importa el navegador (pantallas y demo) y el servidor. No toca DOM, red ni base de datos.
3. **`src/logica/servicio.js` es el cerebro** del álbum, el equipo, las ligas, la copa y el modo carrera. Recibe un «almacén» (interfaz de persistencia) y devuelve acciones. Hay dos almacenes: `src/api/mock.js` (localStorage, demo) y `api/_futrack.js` (Neon, producción).
4. **El reto diario no pasa por el servicio**: vive en funciones de Postgres (`empezar_reto`, `responder`, `_estado`…), que deciden qué se puede ver.
5. **Anti-spoiler**: nada que permita resolver el reto, ni el resultado de un partido en directo, llega al navegador antes de tiempo. Es la regla más importante del proyecto.
6. **Nada se calcula con tareas programadas** (salvo los avisos al móvil): las jornadas se simulan «al consultarlas» (`ponerAlDia`) y se guardan; el resultado es determinista por semilla.
7. **Sin framework ni dependencias en el navegador**: DOM con `h()` de `src/lib/dom.js`, rutas por hash, CSS propio con tokens.
8. **El plan gratuito de Neon manda**: 5 GB de salida al mes. Toda lectura de un JSON grande pasa por `grandes()` en `api/_futrack.js` (ver [rendimiento.md](rendimiento.md)).
9. **Idioma**: código, comentarios, commits y textos en español. Los nombres de funciones y variables también.
10. **Tras un cambio grande**, actualizar `CLAUDE.md` (qué y por qué) y, si cambia la estructura, estos documentos.
