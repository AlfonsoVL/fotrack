# Lógica compartida (`src/logica/`)

Módulos **puros**: sin DOM, sin red, sin base de datos y sin `Date.now()` implícito donde importa (reciben la fecha o un reloj). Los importan el navegador (pantallas y demo) y el servidor (`api/_futrack.js` → `servicio.js`). Las reglas, constantes y cifras están comentadas en el propio código y, con su historia, en `CLAUDE.md`.

## Mapa de módulos

### Cromos y equipo de 7

| Módulo | Contenido |
|---|---|
| `atributos.js` | Atributos y media de un cromo, rareza por media (`rarezaJugador`), calidad por intentos, sello del nivel (`NIVEL_EXTRA`), `extraCromo`, `nivelCromo`. Lee `src/data/medias.js`. |
| `album.js` | Portada del álbum, página de club, colección, repetidos, `cromoVista`. |
| `posiciones.js` | Jugar fuera de posición: `mediaFuera`, `PESOS_SITIO`, `ADAPTACION`. |
| `equipo.js` | **El reloj del juego** (`semanaActual`, `lunesDe`, cierres, `directoDe`, partidos escalonados, turnos sin choques), formaciones, roles y huecos de la pizarra, plantilla de la semana y veteranos, `calcularEquipo` (media + química), banquillo (4 suplentes, uno por posición), sobres. |
| `avatar.js` · `avatarEntrenador.js` · `escudoSvg.js` | Aspecto: piezas del retrato de un futbolista, avatar del míster, escudo genérico en SVG (también para la imagen compartida). |
| `fichajes.js` · `reciclaje.js` | Reglas del mercado (qué se puede cambiar, límites, qué copia) y del reciclaje. |
| `especiales.js` | Los 20 efectos de habilidad especial (viaja al navegador). |
| `especialistas.js` | Qué futbolista tiene cada habilidad. **Solo lo importa `servicio.js`**: lleva nombres del catálogo y no debe entrar en el bundle. |

### Partido y liga

| Módulo | Contenido |
|---|---|
| `liga.js` | **El motor**: `simularPartido` (seis tramos de 15', goles, tarjetas, cambios del míster, plan B, marcaje, lesiones, balón parado, habilidades), `emparejar` (calendario todos contra todos), `clasificacion`, trofeos. Determinista por semilla. |
| `manager.js` | Tácticas y su círculo, encaje táctico, familiaridad, habilidades (nueve desde el 22 dic), la maestría del nivel 5 (`nivelHabilidad` es lo que lee el motor), su redistribución gratis y puntos del entrenador, forma de la semana, plan B. |
| `colocacion.js` | Lo que cambia mover una ficha en la pizarra (7 contra 7): duelos por zonas y altura de la defensa. La usan el motor (`liga.js`) y la pizarra, para enseñar justo lo que se simula. |
| `condiciones.js` | Estadio, césped, clima y árbitros. |
| `moral.js` | Moral del vestuario y charlas. |
| `polivalentes.js` | Puestos de otra línea que domina cada futbolista. Solo servidor (nombres del catálogo). |
| `asistencias.js` | Quién da el pase de cada gol en los partidos de 7, con su propio azar (no cambia el resultado). Va tras `describirAcciones` y antes de elegir el MVP. |
| `acciones.js` · `narracion.js` · `cronica.js` | Texto: frase de cada hecho (`textoAccion`), jugadas narradas de relleno (córners, faltas, jugadas) y crónica final. Cada uno con **su propio azar** derivado de la semilla, para no alterar el resultado. |
| `contextoCronica.js` | Lo que rodea a un partido para la crónica con IA: tabla y rachas de antes, qué se jugaban, historial (`contextoCronica`) los hechos de una jornada entera (`hechosJornada`) y lo que pintan las pantallas (`vistaContexto`, `vistaJornada`). Solo lo usa el servicio. |
| `previa.js` | Previa del partido: espectadores, crónica previa, claves. |
| `notas.js` | Nota de cada futbolista y jugador de la semana. |
| `inocentes.js` | Evento del 28 dic: personajes, sobres y página. El chasquido del primer fallo es solo pantalla (`components/Chasquido.js`). Solo lo importa `servicio.js`. |
| `duelo.js` · `rescate.js` · `logrosLiga.js` | Duelo de retos y quiniela, sobre de rescate, métricas de medallas de liga. |
| `copa.js` | Copa de la liga: cuadro, sorteo, invitados, prórroga y penaltis. |
| `amistosos.js` | Amistoso del viernes (ensayo táctico): qué deja, el rival de la IA y los retos en memoria de la demo. |
| `informeAmistoso.js` | Informe del segundo entrenador: conclusiones del amistoso (la IA solo las redacta). |
| `imagen.js` · `avisosTipos.js` | Validación de imágenes subidas; tipos de aviso al móvil. |

### Modo carrera (fútbol 11)

| Módulo | Contenido |
|---|---|
| `carrera.js` | Demarcaciones, 10 atributos, pesos, costes de mejora, reparto inicial, puntos por reto. |
| `carreraLiga.js` | Rivales generados, categorías, formaciones de 11, alineación (método húngaro), fichas para el motor (`fichaClub`, `fichaRival`), fechas (jueves 21:00). |
| `carreraMomentos.js` | Momentos clave: situaciones por posición (`TIPOS_DE`, en rueda con `tipoRotado`), estilo por situación, resolución y cómo entran en el motor; momentos extra. Equilibrio: `tools/carrera_momentos.mjs`. |
| `carreraEntreno.js` · `carreraSeleccion.js` · `carreraHabilidades.js` · `carreraEstadisticas.js` | Entrenamiento específico y carga, convocatorias de selección, habilidades desbloqueables, estadísticas y premios de temporada. |

### `servicio.js`

No es puro en el mismo sentido: **orquesta** todo lo anterior sobre un almacén. Ver [servidor.md](servidor.md).

## Dependencias entre módulos

```
manager, condiciones, moral, posiciones, especiales, narracion, notas, duelo, avatar,
escudoSvg, imagen, avisosTipos, logrosLiga          ← hojas (no importan nada de logica/)

atributos ← data/medias
album     ← atributos, avatar
equipo    ← album, atributos, posiciones
acciones, cronica ← manager
liga      ← acciones, condiciones, cronica, especiales, manager, moral, narracion, posiciones
previa    ← condiciones          copa ← equipo           rescate ← liga
fichajes, reciclaje ← atributos  especialistas ← especiales
avatarEntrenador ← avatar, manager

carrera ← avatarEntrenador, carreraSeleccion, duelo
carreraLiga ↔ carreraEntreno, carreraMomentos (ciclos de importación: solo se usan dentro de funciones)
carreraLiga ← carrera, carreraHabilidades, imagen, manager
carreraEstadisticas ← carreraMomentos, carreraSeleccion, notas

servicio ← casi todos
```

`liga.js` no importa `equipo.js`: el motor recibe **fichas** ya montadas (puntuación, jugadores con atributos, táctica, encaje…) y no sabe de cromos ni de semanas. Quien las monta es `servicio.js` (`fichaPartido`, `equipoDe`) o `carreraLiga.js`.

## El reloj del juego (todo en `equipo.js`)

| Cuándo (Madrid) | Qué | Función o constante |
|---|---|---|
| 00:00 cada día | Reto nuevo | En SQL: `hoy_madrid()` |
| Lunes 00:00 | Empieza la semana; cierra el duelo | `lunesDe`, `semanaActual` |
| Domingo 19:00 | Cierre de alineaciones, quiniela, fichajes de la jornada | `CORTE_MINUTOS`, `HORA_LIMITE`, `limiteDe` |
| Domingo 20:00 | Se simula la jornada y empieza el directo (5 min por partido, escalonados) | `CIERRE_HORA`, `DURACION_DIRECTO`, `inicioPartidoDe`, `directoDe`, `partidoEnJornada` |
| Miércoles 19:00 / 20:00 | Cierre y directo de la copa | `cierreCopaDe`, `directoCopaDe` |
| Viernes 19:00 / 20:00 | Cierre y directo del amistoso | `cierreAmistosoDe`, `directoAmistosoDe` |
| Jueves 21:00 | Liga del modo carrera | `DIAS_PARTIDO` en `carreraLiga.js` |

`semanaActual(fecha)` devuelve `{ lunes, hoy, cerrada, jugada, … }` y es el punto de entrada para cualquier lógica que dependa de la hora. En la demo el reloj se puede adelantar con `?simular=domingo|directo|previa`.

Varias reglas tienen **fecha de entrada en vigor** (`ESCALONADO_DESDE`, `TURNOS_LIGAS_DESDE`, `DESCANSO_DESDE`, `LEYENDA_DURA_DESDE`, `DOBLE_LEYENDA_DESDE`…): las jornadas guardadas antes siguen como se jugaron. Al cambiar una regla del motor, hacer lo mismo en vez de recalcular el pasado.

## Determinismo: la regla de oro del motor

1. Mismo `simularPartido(local, visitante, semilla, condiciones)` → mismo resultado, siempre y en cualquier máquina.
2. Lo nuevo y opcional (plan B, marcaje, momentos de carrera, especiales…) **no debe consumir azar si no se usa**: sin ello, el partido tiene que salir idéntico al de antes. Se comprueba simulando miles de partidos y comparando un hash.
3. El texto (frases, crónica, narración) usa un azar aparte (`hash(semilla|cronica)`, `…|acciones`, `…|narracion`).
4. Las jornadas se guardan enteras: cambiar el motor no cambia partidos ya jugados.

Herramientas de comprobación en `tools/`: `partido_invariantes.mjs` (50.000 partidos al azar sin incoherencias), `partido_*.mjs`, `plan_b_*.mjs`, `simular_especiales.mjs`, `revisar_acciones_*.mjs`, `narrador_marcador.mjs`. Se ejecutan con `node tools/<nombre>.mjs` y no necesitan base de datos.
