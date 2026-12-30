# Pendiente de probar en la preview (rama `bbdd`)

Lista para revisar con un agente (o una persona) que tenga acceso a todo el flujo: el despliegue de preview, Neon, los logs de Vercel y un móvil real. Quien hizo los cambios solo pudo probar con la demo (sin base de datos), con simulaciones desde Node y con un navegador de escritorio a tamaño de móvil.

Dos bloques: **A. Base de datos y transferencia** (puntos 1-7) y **B. Partidos, notas e interfaz** (puntos 8-15); el punto 16 es para después.

## A. Base de datos y transferencia

Cambios del 19 dic 2026 (ver [rendimiento.md](rendimiento.md)). El SQL nuevo **no se ha ejecutado nunca contra Neon**: solo se comprobó la sintaxis de JavaScript, la lógica de la caché con una tabla simulada y el servicio con la demo. Hay que probarlo en el despliegue de preview de la rama `bbdd` antes de pasarla a `main`.

La preview usa la base de producción. Los cambios solo añaden lecturas (ninguna migración, ninguna escritura nueva), así que probar no deja datos raros; si algo falla, se verá como «Error del servidor» al cargar la pantalla y quedará en los logs de Vercel de la función `api/juego/[accion]`.

Marcar cada punto al probarlo. Si uno falla, apuntar debajo la pantalla, la acción y el error del log.

## 1. Lecturas con versión (`grandes()` en `api/_futrack.js`)

Usan `xmin::text` y `datos::text`; es lo que más riesgo tiene.

> **Revisado el 19 dic (otra sesión de Claude):** las consultas nuevas de `jornadas`, `carreraJornadas`, `copa`, `carreraClub`, `entrenadores` y la huella del catálogo se ejecutaron contra Neon (producción, solo lectura) con parámetros literales: devuelven lo esperado y, con una clave conocida, `t` sale null (el JSON no viaja). La lógica de `grandes()`/`fundir()` se probó con una base simulada: filas nuevas, cambiadas, borradas, mutar lo devuelto sin contaminar la memoria y el reintento cuando la base dice «ya la tienes» y no está. `vite build` sin errores. No se pudo llamar a Neon desde el contenedor con el driver (host bloqueado), así que falta la prueba en la preview de abajo.
> Tamaños medidos ese día: jornadas de Villalobos 86 KB y de la otra liga 29 KB por lectura; jsonb del club de carrera 98 KB y su jornada 65 KB. Antes viajaban en cada sondeo del directo (cada 3-4 s y por jugador): esa es la transferencia que se ahorra, mientras la función siga «caliente».

- [ ] **Liga › Clasificación**: carga, con los puntos y partidos jugados de siempre (`jornadas`).
- [ ] **Liga › Jornadas**: se ven las jornadas jugadas y se abre la ficha de un partido con su cronología y alineaciones.
- [ ] **Repetición de una jornada** (`#/directo/<liga>/<n>`): carga y avanza.
- [ ] **Liga › Copa** (en una liga con copa sorteada, si la hay): cuadro y calendario (`copa`).
- [ ] **Recargar la misma liga dos o tres veces seguidas**: sigue saliendo igual (la segunda vez la base ya no manda el JSON y se sirve de memoria).
- [ ] **Modo carrera › Mi club**: clasificación, pestaña Jornada, calendario, plantilla, palmarés y amistosos (`carreraJornadas` y los jsonb de `carreraClub`: plan, rivales, palmarés, amistosos).
- [ ] **Modo carrera › ficha de un partido jugado** y de un amistoso.
- [ ] **Capitán: cambiar algo de la pizarra** (formación o un puesto) y recargar: el cambio se ve (la fila del club cambia de versión y se vuelve a bajar).

## 2. Catálogo con huella (`FIRMA_CATALOGO`)

- [ ] **Álbum** (Mis cromos y Por clubes) y una página de club: cargan.
- [ ] **Mi equipo › Equipo**: campo, cromos y selector de jugador.
- [ ] En los logs no aparece ningún error de la consulta de la huella (`sum(xmin::text::bigint)`).

## 3. Entrenadores de la liga en una consulta (`almacen.entrenadores`)

- [ ] **Clasificación**: cada equipo con su nombre de club, su escudo (subido o dibujado), «Míster <nombre>» y su avatar.
- [ ] **Un equipo sin club creado o sin nombre de míster** (si queda alguno): sale con el nombre de equipo de la liga y sin míster, como antes.
- [ ] **Ficha pública de un equipo** (tocar una fila): estadio y medidas.
- [ ] **Mi equipo › Liga**: «Rival del domingo» con el escudo y el estadio del rival.
- [ ] **Fichajes › Mercado**: se ve quién ofrece cada cromo.

## 4. Sesión recordada en memoria (`SESIONES` en `api/_comun.js`)

- [ ] Navegar por varias pantallas: siempre es tu cuenta (tus cromos, tu equipo).
- [ ] **Dos navegadores o dos móviles con cuentas distintas a la vez**: cada uno ve lo suyo.
- [ ] **Navegador nuevo (o ventana privada)**: crea una cuenta vacía y funciona.
- [ ] (Opcional) **Traspaso de cuenta**: crear el código en un dispositivo y canjearlo en otro.

## 5. Premios sin escrituras repetidas (`premiosAlDia`)

- [ ] **Premios** (`#/premios`): salen los pendientes y los ya abiertos de siempre.
- [ ] El aviso «Tienes n sobres de premio» del inicio coincide con la pantalla.
- [ ] (Cuando toque) tras cerrar un duelo el lunes o acertar un marcador exacto, el premio nuevo aparece.

## 6. Catálogo solo si hay que simular (`ponerAlDia`)

No se puede forzar: se comprueba el **domingo a las 20:00** (liga) y el **miércoles a las 20:00** si hay ronda de copa.

- [ ] La jornada del domingo se simula y se guarda con normalidad (previa a las 19:00, directo a las 20:00, resultados al acabar).
- [ ] La ronda de copa, igual.

## 7. Navegador

- [ ] **Inicio y Mis ligas**: los avisos y los globos de la barra inferior (Ligas, Mi equipo) salen como antes.
- [ ] **Tras una acción que cambia los avisos** (abrir un sobre, mejorar una habilidad, aceptar un fichaje): el globo o el aviso se actualiza al momento, no a los 20 s.
- [ ] En la pestaña Red del navegador: al entrar al inicio hay **una** petición `avisos`, no dos.
- [ ] **Directo de liga** (domingo) **o repetición**: avanza; al cambiar de pestaña y volver, se pone al minuto que toca. Con la pestaña oculta sigue preguntando (desde el 24 dic, para el narrador).
- [ ] **Directo de carrera** (jueves 21:00 o un amistoso): marcador, momentos clave con su cuenta atrás y «Conectados». Con la pestaña oculta, ese jugador deja de salir como conectado a los 15 s.
- [ ] **Enlace compartido de un partido** (`/p/…`) abierto con la app ya instalada: redirige al partido y, después, la app sigue abriendo bien sin conexión.

## B. Partidos, notas e interfaz

Cambios del 19 dic 2026 en la misma rama (detalle en `CLAUDE.md`: «Directo de 11 centrado en el partido», «Una sola nota…», «Auditoría de coherencia de los partidos», «MVP por nota, no por goles» y la barra inferior). Los del motor (puntos 10-12) **cambian el resultado por semilla de los partidos que aún no se han jugado**; los guardados no cambian. Comprobado solo con simulaciones: `node tools/partido_invariantes.mjs`, `tools/partido_coherencia.mjs`, `tools/temporada_completa.mjs` y `tools/equilibrio_motores.mjs` (sin fallos, misma calibración).

## 8. Directo de 11 (modo carrera): orden de los bloques

Con un amistoso (el capitán lo convoca y empieza a los 2 minutos) o el jueves a las 21:00.

- [ ] **Antes del pitido**: marcador, previa, «Así funciona el directo» abierto, tus momentos y conectados.
- [ ] **En juego**: marcador, tu momento o la orden del capitán solo durante su cuenta atrás, «Lo que está pasando», «Tus momentos» y las tres estadísticas a la vista; al final, plegados y cerrados, la ayuda y «Conectados · n de m».
- [ ] **Abrir un bloque plegado y esperar varios sondeos** (cada 3 s): sigue abierto.
- [ ] En un **móvil real**: nada se corta ni se solapa.

## 9. Una sola nota en el modo carrera

- [ ] **Ficha de un partido de 11**: la nota de cada jugador en «Mejores del partido» es la misma que lleva encima en el campo de la alineación.
- [ ] Esa nota es la misma que sale en **Tu temporada** (Mi futbolista, fila de ese partido) para ese jugador y ese partido.
- [ ] Un jugador con un **momento clave ganado o una asistencia** tiene más nota en la ficha que antes (±0,5 por momento, +0,7 por asistencia).
- [ ] **Nota sobre el campo**: pegada al círculo del jugador y sin cortarse en los de la banda derecha (probar con un humano en la banda derecha; en la prueba solo había automáticos ahí).
- [ ] La media de nota de **Estadísticas** del club, la **selección** y los premios no dan errores (usan la misma función).

## 10. MVP por nota

- [ ] En partidos nuevos (liga de cromos, copa y carrera), el **MVP es la mejor nota de su equipo** en la ficha, no siempre el máximo goleador.
- [ ] En un **empate**, el MVP puede ser del visitante y sale con su equipo correcto (antes salía siempre como del local).
- [ ] **Jugador de la semana** del domingo: se calcula sin errores y el motivo «MVP» cuadra con la ficha del partido.
- [ ] Estadísticas de carrera: la cuenta de **MVP** de cada jugador sube cuando toca.
- [ ] Decidir con datos reales si los **defensas se lo llevan demasiado** (en simulación, 35-42 % de los MVP: su gol vale 1,6 y suman la portería a cero). Si molesta, bajar `GOL_POR_POS.DEF` o `NOTA.porteriaACero` en `src/logica/notas.js`.

## 11. Cambios del míster

En la jornada del domingo, la copa del miércoles y el partido de carrera del jueves, mirar la cronología de varios partidos:

- [ ] Quien **ha marcado o asistido** no sale con «no estaba fino» / «sin chispa»; por «cansado» solo muy de vez en cuando.
- [ ] Quien **entra del banquillo** no vuelve a salir por cansado, sin chispa ni por el marcador (sí por amonestado o lesión).
- [ ] Al **portero** no se le cambia por cansancio.
- [ ] Los cambios por el marcador («Todo al ataque», «Cerrojo», «El punto vale», «Partido resuelto») salen en el 61-62' o el 76-77' y **cuadran con el marcador de ese minuto**.
- [ ] **Hombre por hombre** (30 dic): ningún cambio entre líneas distintas salvo lesión, portero expulsado o motivo `plan B` (como mucho uno por equipo, justo tras activarse el plan).
- [ ] **Banquillo de cuatro**: los equipos que ya tenían tres suplentes salen con el cuarto puesto solo.
- [ ] **Lesión con solo el portero suplente en el banquillo**: entra él a jugar de campo y la frase lo dice («No quedan más cambios: el portero suplente…»). Es raro: buscarlo en la base (`hechos` con `deCampo`) más que esperarlo.

## 12. Momentos clave que ya no se pierden (modo carrera)

Lo más delicado de este bloque: toca `jugarClub` (`citas`) y el directo.

- [ ] Un humano con un **momento en la segunda parte** no es cambiado por el míster automático antes de jugarlo (puede salir después). Lesión, roja, «tocado» del entrenamiento y la orden del capitán sí pueden quitárselo.
- [ ] **El directo no cambia el pasado**: lo ya narrado en un minuto (goles, cambios) sigue igual cuando el partido avanza y coincide con la ficha final. Mirarlo con dos dispositivos, uno que entra al principio y otro a mitad.
- [ ] Con **momentos extra** por estar conectados (se deciden en el descanso): el partido sigue coherente hasta el final y el que recibe el extra no es cambiado antes de jugarlo.
- [ ] La **orden del capitán** de cambiar a un jugador con momento pendiente funciona (es decisión suya).

## 13. Narración y frases

En el directo o la repetición de un partido nuevo:

- [ ] No salen **fueras de juego ni contraataques conducidos por defensas**, ni faltas del portero en el centro del campo.
- [ ] El gol «la defensa rival, ya sin piernas» solo sale tarde; la tarjeta «ya sin piernas» no cae a un recién entrado.
- [ ] Ninguna frase con huecos («de  en el», «undefined»).

## 14. Barra inferior en el reto

- [ ] En `#/reto/<nivel>` se ve la barra, con «Reto» marcado; salir por ella y volver deja la partida donde estaba.
- [ ] **iPhone (Safari y app instalada) y Android (Chrome), con teclado real**: al tocar el buscador la barra se esconde, la lista de nombres se ve entera sobre el teclado y se puede elegir un nombre y pulsar «Probar»; al cerrar el teclado, la barra vuelve. Solo se probó en un navegador de escritorio.
- [ ] El texto del pie de la página del reto no queda tapado por la barra.
- [ ] Pantallas de fallo («¡Ups!»), de cromo nuevo y de resultado: la barra no tapa el botón de continuar.

## 15. Pendiente de datos o de decisión (no es probar)

- [ ] **Escudos que faltan en los retos**: no se pudo revisar sin acceso a Neon ni la clave de administración. Consulta: clubes que salen en trayectorias de futbolistas con reto y tienen `escudo_url` nulo y `busqueda` no nula; cargarlos con la skill `futrack-escudos`.
- [ ] **Notas**: no restan por goles encajados ni por perder (un portero que encaja cinco puede sacar buena nota por sus paradas). Decidir si se cambia.
- [ ] Añadir a **Novedades** o a las reglas de la liga lo del MVP y los cambios, si se quiere contar a los jugadores (no se ha tocado `ReglasLiga` salvo la tabla del jugador de la semana).

## 16. Lo que hay que mirar después (no es de la preview)

- [ ] **Panel de Neon › Monitoring**: la transferencia diaria baja respecto a los días anteriores. Es la única medida real de si esto ha servido. Apuntar aquí la cifra de antes y la de después.
- [ ] **Logs de Vercel**: sin errores nuevos en `api/juego/[accion]` durante la primera jornada de domingo con estos cambios.

Cuando todo esté marcado y la rama esté en `main`, borrar este archivo (o dejar solo el punto 16 hasta tener las cifras).
