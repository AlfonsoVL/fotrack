// Novedades (4 dic): lo que cambia en Futrack, escrito para los jugadores, de lo más nuevo a lo más antiguo.
// Cada cambio que notan los jugadores lleva aquí una entrada el mismo día, arriba del todo (id único y fijo:
// la app recuerda el último visto para marcar los nuevos). Texto corto, sin tecnicismos y en segunda persona.

export const NOVEDADES = [
  {
    fecha: '2026-12-04',
    cambios: [
      { id: '2026-12-04-crecido', icono: 'medal', titulo: 'El jugador de la semana llega crecido',
        texto: 'Tu jugador de la semana sube de moral: la semana siguiente tiene +2 de forma si lo alineas. Lo verás en «Forma de la semana… ¿Qué es?» de Mi equipo.' },
      { id: '2026-12-04-entrenamiento', icono: 'zap', titulo: 'Entrenamiento de la semana',
        texto: 'En Mi equipo eliges qué táctica entrenas y con qué intensidad. Suave: +10 de familiaridad y tus jugadores llegan frescos (+1 de forma). Normal: +20. Intensa: +35, pero −1 de forma y se cansan antes en la segunda parte. Puedes entrenar una táctica distinta de la que juegas para sorprender: tus rivales solo ven la del domingo pasado.' },
      { id: '2026-12-04-tope-mister', icono: 'scale', titulo: 'Partidos más equilibrados',
        texto: 'Todo lo que pone el entrenador junto (pizarra, encaje, moral, habilidades, estadio, césped y clima) vale ahora como mucho lo que unos 15 puntos de puntuación: ayuda mucho, pero los cromos siguen mandando. Y la moral pesa el doble: hasta un 15 % más (o menos) de ocasiones, así que la charla tras el partido se nota.' },
      { id: '2026-12-04-minutos', icono: 'clock', titulo: 'Partidos sin incoherencias',
        texto: 'Hemos revisado miles de partidos: a veces un suplente marcaba antes de entrar o un expulsado seguía jugando unos minutos. Ya no pasa, y el MVP nunca es un jugador expulsado.' },
      { id: '2026-12-04-equilibrada-familiaridad', icono: 'scale', titulo: 'Táctica Equilibrada y familiaridad',
        texto: 'Hay una quinta táctica, la Equilibrada: no gana ni pierde la pizarra contra nadie y rinde según el nivel de tu once. Es la opción segura cuando no sabes qué hará el rival. Además, todas las tácticas empiezan con familiaridad 40 (tu equipo las entrena: +5 de encaje). Cada domingo que juegas una gana 25 (al máximo, 100, en 3 domingos: +12 de encaje) y la que no usas pierde 10, sin bajar de 40. Pero cuidado: tus rivales ven la táctica de tu última jornada.' },
      { id: '2026-12-04-puntos-visibles', icono: 'sparkle', titulo: 'Mejora a tu entrenador',
        texto: 'Los puntos de habilidad ya no pasan desapercibidos. En el inicio ves cuánto te falta para el próximo («Te faltan 2 aciertos…») o cuántos tienes por gastar, «Mi equipo» lleva un globo cuando tienes puntos y te avisamos al ganar uno. En Mi club, cada habilidad dice qué da su siguiente nivel y cuánto cuesta, y las que puedes mejorar ya salen resaltadas.' },
      { id: '2026-12-04-medallas-jsemana', icono: 'medal', titulo: 'Tres medallas nuevas',
        texto: 'En «Mi club y ligas»: «Chupando cámara» por tu primer jugador de la semana, «Fábrica de cracks» por 5 y «Balón de Oro de barrio» por 10.' },
      { id: '2026-12-04-jugador-semana', icono: 'medal', titulo: 'Jugador de la semana',
        texto: 'Desde la jornada de este domingo, cada jugador de tu equipo saca una nota en cada partido. El de mejor nota es tu jugador de la semana: se lleva un galón en su carta y tú, un sobre de regalo. Un gol vale más cuanto más atrás juega quien lo marca, y un cromo de bronce o plata que destaca suma un extra. Lo verás en el inicio y en Mi equipo, y en cada partido salen las mejores notas.' },
      { id: '2026-12-04-leyenda-dura', icono: 'crown', titulo: 'Leyenda, más difícil',
        texto: 'Desde el reto del 5 de diciembre, en Leyenda cada fallo solo destapa el siguiente escudo: las pistas de texto llegan a partir del 4.º fallo. Y el premio depende de lo rápido que aciertes: en el 1.º o 2.º intento, el cromo y 2 sobres; en el 3.º o 4.º, el cromo y 1 sobre; en el 5.º o 6.º, solo el cromo. Mientras juegas ves qué te llevas si aciertas ahora.' },
      { id: '2026-12-04-pizarra', icono: 'hand', titulo: 'La pizarra: formación y roles',
        texto: 'El selector de formación es ahora una pizarra. Además de elegir la formación, arrastra cada ficha a otra zona de su línea para darle un rol: delantero de referencia o falso 9, medio pivote, box to box o llegador, central o lateral que sube. Cada rol cambia un poco el encaje de las tácticas, quién marca y quién se cansa. En el campo verás el rol junto a la posición (F9, LLE, PIV, LAT).' },
      { id: '2026-12-04-nombre-estadio', icono: 'flag', titulo: 'Ponle nombre a tu estadio',
        texto: 'En Mi club, en «Tu estadio», puedes darle nombre. Sale en la retransmisión del partido, en la ficha y en «Rival del domingo». Si no le pones ninguno, será «Estadio de» y el nombre de tu club.' },
      { id: '2026-12-04-de-sobra', icono: 'handshake', titulo: 'Compañeros que se conocen de sobra',
        texto: 'Si tres jugadores coincidieron en el mismo club (como Henry, Ronaldinho e Iniesta en el Barça), antes solo contaban dos de sus tres parejas. Ahora la tercera también suma: +2. En el campo es una línea verde fina y en la hoja de química sale en «Se conocen de sobra».' },
      { id: '2026-12-04-misteres', icono: 'users', titulo: 'Quién entrena a cada equipo',
        texto: 'En la clasificación de cada liga, bajo el nombre de cada equipo, sale el de su entrenador.' },
      { id: '2026-12-04-estadio', icono: 'move-horizontal', titulo: 'Tu estadio, tu césped y el clima',
        texto: 'En Mi club eliges las medidas de tu estadio: ancho (ayuda a la posesión y al contraataque), normal o estrecho (ayuda a la presión alta y al autobús). Se queda fijo mientras alguna de tus ligas tenga la temporada en juego. Cada semana, en Mi equipo, preparas el césped para tus partidos en casa: corto o alto, regado o seco. Y cada domingo tiene su clima, anunciado desde el lunes en «Rival del domingo»: lluvia, frío, viento o calor cambian qué táctica funciona mejor.' },
      { id: '2026-12-04-novedades', icono: 'newspaper', titulo: 'Esta página',
        texto: 'Aquí irás viendo cada cambio del juego. Cuando haya algo nuevo, te avisamos en el inicio.' },
      { id: '2026-12-04-forma', icono: 'trending-up', titulo: '¿Qué es la forma?',
        texto: 'Bajo el campo de Mi equipo, «¿Qué es?» explica la forma de la semana (de −4 a +4, se suma a la media) y te enseña cómo está cada uno de tus jugadores.' },
      { id: '2026-12-04-quimica', icono: 'flask', titulo: 'Química: siempre la mejor combinación',
        texto: 'Antes, con los mismos jugadores, la química podía cambiar según dónde pusieras a cada uno. Ahora se cuentan siempre los mejores vínculos posibles, así que da igual el sitio. En la hoja de química hay una tabla con todo lo que suma y resta.' },
      { id: '2026-12-04-favorita', icono: 'star', titulo: 'Alineación favorita',
        texto: 'Guarda tu equipo tal cual (formación, once, banquillo, capitán y táctica) y recupéralo con un toque después de probar cambios.' },
      { id: '2026-12-04-puntos', icono: 'sparkle', titulo: 'Más puntos de habilidad',
        texto: 'Ahora ganas puntos cada 7 aciertos (no hace falta que sean seguidos), con las rachas de 7 días, con cada domingo que ganas en liga y con cada liga que ganas (3). A cambio, cada nivel cuesta su número: el 1 cuesta 1 y el 5 cuesta 5.' },
    ],
  },
  {
    fecha: '2026-12-03',
    cambios: [
      { id: '2026-12-03-moral', icono: 'megaphone', titulo: 'Moral y charla en el vestuario',
        texto: 'Tu equipo tiene moral en cada liga: sube al ganar, baja al perder y da más o menos ocasiones. Después de cada partido puedes hablar con tus jugadores; unas charlas son seguras y otras arriesgadas.' },
      { id: '2026-12-03-encaje', icono: 'target', titulo: 'Encaje táctico',
        texto: 'Cada táctica le va mejor o peor a tu once. Ganar la pizarra con mucho encaje da hasta un 40 % más de ocasiones; con muy poco, la táctica puede salirte mal.' },
      { id: '2026-12-03-directo', icono: 'radio', titulo: 'Jornada en directo',
        texto: 'El domingo a las 20:00 la jornada se juega en directo durante 5 minutos, con goles, tarjetas y estadísticas al momento. Si te la pierdes, puedes ver la repetición sin que te destripen el resultado.' },
      { id: '2026-12-03-banquillo', icono: 'armchair', titulo: 'Banquillo, cambios y tarjetas',
        texto: 'Dos suplentes que entran solos si un titular se cansa, tarjetas según la dureza de las faltas y un partido de sanción para el expulsado.' },
      { id: '2026-12-03-marcos', icono: 'medal', titulo: 'Marcos según la calidad del futbolista',
        texto: 'El color del cromo depende de lo bueno que fue el futbolista (Messi es oro aunque salga en Fácil). Los niveles difíciles dan más sobres de regalo.' },
      { id: '2026-12-03-fichajes', icono: 'handshake', titulo: 'Fichajes',
        texto: 'Cambia tus cromos repetidos con los equipos de tus ligas, uno por uno.' },
    ],
  },
];

/** Todos los cambios en orden, del más nuevo al más antiguo. */
export const CAMBIOS = NOVEDADES.flatMap((d) => d.cambios.map((c) => ({ ...c, fecha: d.fecha })));
