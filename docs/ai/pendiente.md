# Pendiente de probar en la preview (rama `bbdd`)

Cambios del 19 dic 2026 (ver [rendimiento.md](rendimiento.md)). El SQL nuevo **no se ha ejecutado nunca contra Neon**: solo se comprobó la sintaxis de JavaScript, la lógica de la caché con una tabla simulada y el servicio con la demo. Hay que probarlo en el despliegue de preview de la rama `bbdd` antes de pasarla a `main`.

La preview usa la base de producción. Los cambios solo añaden lecturas (ninguna migración, ninguna escritura nueva), así que probar no deja datos raros; si algo falla, se verá como «Error del servidor» al cargar la pantalla y quedará en los logs de Vercel de la función `api/juego/[accion]`.

Marcar cada punto al probarlo. Si uno falla, apuntar debajo la pantalla, la acción y el error del log.

## 1. Lecturas con versión (`grandes()` en `api/_futrack.js`)

Usan `xmin::text` y `datos::text`; es lo que más riesgo tiene.

- [ ] **Liga › Clasificación**: carga, con los puntos y partidos jugados de siempre (`jornadas`).
- [ ] **Liga › Jornadas**: se ven las jornadas jugadas y se abre la ficha de un partido con su cronología y alineaciones.
- [ ] **Repetición de una jornada** (`#/directo/<liga>/<n>`): carga y avanza.
- [ ] **Liga › Copa** (en una liga con copa sorteada, si la hay): cuadro y calendario (`copa`).
- [ ] **Recargar la misma liga dos o tres veces seguidas**: sigue saliendo igual (la segunda vez la base ya no manda el JSON y se sirve de memoria).
- [ ] **Modo carrera › Mi club**: clasificación, pestaña Jornada, calendario, plantilla, palmarés y amistosos (`carreraJornadas` y los jsonb de `carreraClub`: plan, rivales, palmarés, amistosos).
- [ ] **Modo carrera › ficha de un partido jugado** y de un amistoso.
- [ ] **Capitán: cambiar algo de la pizarra** (formación o un puesto) y recargar: el cambio se ve (la fila del club cambia de versión y se vuelve a bajar).

## 2. Catálogo con huella (`FIRMA_CATALOGO`)

- [ ] **Álbum** (Por clubes y Mis cromos) y una página de club: cargan.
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
- [ ] **Directo de liga** (domingo) **o repetición**: avanza; al cambiar de pestaña y volver, se pone al minuto que toca. Con la pestaña oculta no hay peticiones `directo` en la pestaña Red.
- [ ] **Directo de carrera** (jueves 21:00 o un amistoso): marcador, momentos clave con su cuenta atrás y «Conectados». Con la pestaña oculta, ese jugador deja de salir como conectado a los 15 s.
- [ ] **Enlace compartido de un partido** (`/p/…`) abierto con la app ya instalada: redirige al partido y, después, la app sigue abriendo bien sin conexión.

## 8. Lo que hay que mirar después (no es de la preview)

- [ ] **Panel de Neon › Monitoring**: la transferencia diaria baja respecto a los días anteriores. Es la única medida real de si esto ha servido. Apuntar aquí la cifra de antes y la de después.
- [ ] **Logs de Vercel**: sin errores nuevos en `api/juego/[accion]` durante la primera jornada de domingo con estos cambios.

Cuando todo esté marcado y la rama esté en `main`, borrar este archivo (o dejar solo el punto 8 hasta tener las cifras).
