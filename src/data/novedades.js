// Novedades (4 dic): las funciones grandes de Futrack, escritas para los jugadores, de lo más nuevo a lo más antiguo.
// Solo entran funciones grandes (6 dic, a petición del usuario: «solo lo que sea features grandes, no cualquier
// cambio»): un modo, una mecánica nueva del partido o del club, una pantalla nueva. Ajustes de equilibrio, arreglos,
// retoques visuales o de textos NO llevan entrada. Id único y fijo (la app recuerda el último visto para marcar los
// nuevos), con la fecha delante. Texto corto, sin tecnicismos y en segunda persona.

export const NOVEDADES = [
  {
    fecha: '2026-12-31',
    cambios: [
      { id: '2026-12-31-resumen', icono: 'sparkles', titulo: 'Tu 2026 en Futrack',
        texto: 'El 1 de enero te espera en el inicio el resumen animado de tu año: retos acertados, mejor racha, tu cromo más usado, tu goleador, la mayor goleada, tus logros… Al final puedes compartirlo como imagen.' },
      { id: '2026-12-31-mercado', icono: 'handshake', titulo: 'Mercado nuevo: cambia cualquier cromo',
        texto: 'Ya no hace falta que esté repetido. En Fichajes puedes pedir a los jugadores que ya han jugado con los equipos de tus ligas (el resto de sus cromos son secretos, salvo que los ofrezcan), la app te propone cambios buenos para los dos, y puedes dar 2 o 3 cromos por uno. El fichado juega esa misma semana con su media de base, y el que das sigue pegado en tu álbum. Hasta 3 cromos recibidos por semana.' },
    ],
  },
  {
    fecha: '2026-12-30',
    cambios: [
      { id: '2026-12-30-polivalentes', icono: 'shirt', titulo: 'Jugadores que dominan varios puestos',
        texto: 'Valverde o Camavinga de lateral, Bale de lateral o extremo… Más de 200 futbolistas rinden ya en más de una línea: su cromo dice de qué más juegan, y ahí solo pierden 3 de media y no restan química. Al alinearlos, la pizarra les pone el rol de ese puesto.' },
      { id: '2026-12-30-asistencias', icono: 'handshake', titulo: 'Llegan las asistencias',
        texto: 'Cada gol dice ahora quién dio el pase, y cada asistencia suma en la nota del partido: tus mejores pasadores también pueden ser MVP o jugador de la semana. Los que tienen Visión de juego o Centros son los que más dan. Además, un jugador fuera de su sitio pierde menos si su habilidad encaja con ese puesto.' },
    ],
  },
  {
    fecha: '2026-12-29',
    cambios: [
      { id: '2026-12-29-pizarra-zonas', icono: 'hand', titulo: 'Mover fichas en la pizarra ya cuenta',
        texto: 'Carga una banda donde tu rival tenga pocos defensas, o adelanta y retrasa a los tuyos: ganas ocasiones por un lado y dejas espacio por otro. Mientras arrastras una ficha en Mi equipo › Pizarra, ves si te viene bien o mal contra cada formación con la que puede salir tu rival, y cuáles usa más. Ninguna colocación vale contra todas.' },
    ],
  },
  {
    fecha: '2026-12-28',
    cambios: [
      { id: '2026-12-28-alineacion-por-liga', icono: 'shirt', titulo: 'Una alineación para cada liga',
        texto: 'Si juegas en varias ligas, ya no necesitas un equipo que valga para todas. En Mi equipo eliges la liga y le pones su alineación, su banquillo y su táctica, o los copias de otra. Los partidos de tus veteranos se cuentan en cada liga por separado, y una roja o una lesión solo te afecta en la liga donde pasó.' },
      { id: '2026-12-28-amistosos', icono: 'shirt', titulo: 'Amistosos para ensayar los viernes',
        texto: 'Desde el viernes 8 de enero puedes retar a otro míster, también de otra liga, o jugar contra una copia de tu rival del domingo. Si aciertas con su táctica, llegas con ventaja, y tu segundo entrenador te hace un informe. Cuidado: quien se lesione se pierde el domingo. Lo tienes en Mi equipo › Liga.' },
      { id: '2026-12-28-todas-las-ligas', icono: 'radio', titulo: 'Todas tus ligas en directo, a la vez',
        texto: 'Si juegas en varias ligas, el domingo puedes seguir los partidos de todas en una sola página: los que se juegan a la misma hora, juntos, con sus goles y lo que va pasando. Entra desde el inicio o desde Mis ligas y toca un partido para verlo entero.' },
    ],
  },
  {
    fecha: '2026-12-26',
    cambios: [
      { id: '2026-12-26-punto-jornadas', icono: 'calendar-days', titulo: 'Puntos de entrenador para todos',
        texto: 'Ganar ya no da el punto de entrenador del domingo: ahora sumas 1 cada 3 jornadas de liga, ganes, pierdas o descanses. Cuenta desde la jornada del 27 de diciembre y los puntos que ya tenías se quedan. Y la semana que descansas también puedes hacer la quiniela, con el partido de tu liga que elijas.' },
    ],
  },
  {
    fecha: '2026-12-25',
    cambios: [
      { id: '2026-12-25-situaciones-carrera', icono: 'target', titulo: 'Modo carrera: muchas más jugadas por posición',
        texto: 'Tus momentos clave ya no son siempre el mismo. El lateral puede doblar al extremo o defender al suyo; el central, subir a los córners, sacar el balón jugado o buscar en largo al delantero; el delantero, rematar de cabeza o jugar de espaldas… Se van alternando de una parte a otra y de un partido a otro. Y ojo: si el central sube al córner, le cubre el mediocentro defensivo. En Tu partido puedes elegir tu estilo para cada situación.' },
    ],
  },
  {
    fecha: '2026-12-24',
    cambios: [
      { id: '2026-12-24-maestria', icono: 'crown', titulo: 'Conviértete en maestro',
        texto: 'La primera habilidad de tu entrenador que llegue al nivel 5 será tu maestría y te dará un premio extra en los partidos. Solo puedes tener una, así que elige bien tu camino. Hay medalla para quien la consiga, Coordinación y Gestión de vestuario dan más que antes y puedes recuperar gratis tus puntos, una vez, hasta el 31 de enero. En Mi equipo › Entrenador.' },
    ],
  },
  {
    fecha: '2026-12-22',
    cambios: [
      { id: '2026-12-22-habilidades-mister', icono: 'book-open', titulo: 'Tres habilidades nuevas para tu entrenador',
        texto: 'Libreta táctica (más ocasiones con la táctica que dominas), Preparación física (tus jugadores se cansan menos en la segunda parte) y Balón parado (más peligro en faltas y córners). Y hasta el 31 de enero puedes recuperar gratis, una vez, los puntos que ya gastaste y repartirlos de nuevo. En Mi equipo › Entrenador.' },
    ],
  },
  {
    fecha: '2026-12-21',
    cambios: [
      { id: '2026-12-21-cronicas', icono: 'newspaper', titulo: 'La Gaceta y las crónicas de los partidos',
        texto: 'Cada jornada de tu liga tiene su portada: titular, héroe, palo de la jornada y cómo queda la tabla. Y cada partido, su crónica gamberra, con lo que os jugabais, cómo llegabais y el cara a cara. Están en Jornadas; la primera vez tardan unos segundos en escribirse.' },
    ],
  },
  {
    fecha: '2026-12-17',
    cambios: [
      { id: '2026-12-17-juego-directo', icono: 'crosshair', titulo: 'Táctica nueva: juego directo',
        texto: '¿Tienes una delantera de lujo? En Mi equipo › Entrenador ya puedes jugar directo: balones largos a los de arriba. Cuanto mejores sean tus delanteros (y cuantos más pongas), más rinde. Va bien contra la presión alta y mal contra el autobús, y el rival tendrá algo más de balón. No gana ni pierde la pizarra contra nadie.' },
    ],
  },
  {
    fecha: '2026-12-13',
    cambios: [
      { id: '2026-12-13-escalonados', icono: 'clock', titulo: 'Los partidos de la jornada, uno detrás de otro',
        texto: 'Desde esta jornada del domingo 13, los partidos de tu liga ya no se juegan a la vez: el primero empieza a las 20:00 y cada uno cuando ha acabado el anterior, para que puedas verlos todos en directo. En Jornadas tienes la hora de cada partido y su enlace, y si tienes los avisos activados te avisamos cuando empieza el tuyo. Las alineaciones se siguen cerrando a las 19:00.' },
      { id: '2026-12-13-formaciones', icono: 'clipboard-list', titulo: 'Dos formaciones nuevas y cada una con su táctica',
        texto: 'En la pizarra de Mi equipo tienes el 2-1-3 (tres arriba) y el 3-1-2 (tres atrás y dos puntas). Y ahora la formación cuenta en el encaje: la presión alta va mejor con varios delanteros presionando arriba, el contraataque con un solo delantero y todos los demás detrás del balón, y el autobús con tres atrás. Ninguna formación gana a otra: elige la que encaje con tus cromos y con tu táctica.' },
      { id: '2026-12-13-avisos', icono: 'bell', titulo: 'Avisos en el móvil',
        texto: 'Actívalos en Mis ligas o en Mi club (modo carrera) y te avisamos antes de que se cierren las alineaciones del domingo, cuando empieza la jornada y antes de los partidos de tu club. En iPhone, con Futrack instalado en la pantalla de inicio.' },
    ],
  },
  {
    fecha: '2026-12-08',
    cambios: [
      { id: '2026-12-08-carrera', icono: 'user', titulo: 'Modo carrera: tu futbolista en un club de amigos',
        texto: 'Nuevo modo en Mis ligas: crea tu futbolista (posición, país y cómo repartes sus puntos) y funda un club con tus amigos o entra con su enlace. El club juega a fútbol 11 una liga contra 9 equipos, un partido cada jueves a las 21:00 en directo: decides tus momentos clave y el capitán da órdenes en el descanso. Los retos diarios que aciertas dan puntos para mejorar a tu futbolista, y entrenas cada semana con cuidado de no lesionarte. Hay ascensos de Regional a Primera, premios de temporada, convocatorias con tu selección, habilidades especiales y medallas propias.' },
    ],
  },
  {
    fecha: '2026-12-06',
    cambios: [
      { id: '2026-12-06-copa', icono: 'trophy', titulo: 'La copa de tu liga',
        texto: 'Nueva pestaña «Copa» en tu liga: eliminatorias a partido único los miércoles a las 20:00, con previa, directo y repetición como la liga. El sorteo deja hecho todo el cuadro y juega en casa el que vaya más abajo ese día; si faltan equipos, entran invitados de fuera. Empate: prórroga y penaltis. Ojo: quien se lesione el miércoles se pierde la jornada de liga del domingo. El campeón se lleva un sobre con cromo de oro. Ahí mismo tienes el calendario con la liga y la copa.' },
      { id: '2026-12-06-ficha-equipo', icono: 'shirt', titulo: 'Toca un equipo en la clasificación',
        texto: 'Al tocar cualquier equipo de tu liga se abre su ficha: puesto, puntos, su forma en los últimos partidos y la racha, todos sus resultados (tocando uno ves el partido), goleadores, tarjetas, tácticas que ha usado, su última alineación, su estadio y el césped que suele preparar en casa. Solo lo ya jugado: su equipo y su táctica de esta semana siguen en secreto.' },
      { id: '2026-12-06-rotulos', icono: 'volume-2', titulo: 'INICIO, GOL y FINAL en el directo',
        texto: 'En el directo y en la repetición, al empezar, en cada gol y al acabar cruza la pantalla un rótulo con el pitido del árbitro o el gol con la red y la grada. El sonido se quita con el altavoz de arriba.' },
      { id: '2026-12-06-lesiones', icono: 'plus', titulo: 'Lesiones',
        texto: 'Alguna vez un jugador se lesiona: por una entrada dura del rival o, sobre todo al final, por cansancio (el entrenamiento intenso, el calor o la presión sin piernas las hacen más probables). Sale y entra uno del banquillo, que gasta un cambio; si ya no te quedan, juegas con uno menos. Otra razón para elegir bien a los suplentes.' },
      { id: '2026-12-06-marcaje', icono: 'crosshair', titulo: 'Marcaje al hombre',
        texto: 'En Mi equipo › Entrenador puedes poner a un titular a marcar al mejor jugador de campo del rival. Como no sabrás su once hasta el domingo, es una orden: solo se activa si el rival tiene una estrella clara (si no, tu marcador juega libre y no pierdes nada); en «Rival del domingo» ves quién fue su mejor jugador la última jornada. Su estrella remata menos, pero tu marcador apenas ataca, hace más faltas y se cansa antes. Un buen defensa marca mucho mejor que un delantero, y si anula a su par, sube su nota.' },
      { id: '2026-12-06-arbitro', icono: 'flag', titulo: 'Cada partido, su árbitro y su afición',
        texto: 'La previa anuncia al árbitro: el tarjetero saca más tarjetas, más rojas y pita más penaltis (ojo con la presión alta); el permisivo deja jugar. Sale también en la ficha del partido y en la crónica. Y la grada cuenta: con el estadio lleno, el local genera algo más, sobre todo en el último cuarto de hora si no va ganando.' },
      { id: '2026-12-06-plan-b', icono: 'clipboard-list', titulo: 'Plan B: cambia de táctica en pleno partido',
        texto: 'En Mi equipo › Entrenador puedes dejar un plan B: «si en el 61\' (o el 76\') voy perdiendo, empatando o ganando, paso a otra táctica». Si se cumple, desde ahí la pizarra se juega con la nueva (cuenta su encaje: entrenarla ayuda). Tu rival no lo ve hasta que pasa, y la crónica cuenta si te salió bien.' },
      { id: '2026-12-06-cambios-mister', icono: 'repeat', titulo: 'Tu míster lee el partido',
        texto: 'Los cambios ya no son siempre dos por cansancio. Perdiendo, tu míster mete a un atacante por un defensa; ganando por poco (sobre todo con autobús), cierra el partido con un defensa; con el partido resuelto, da descanso; cambia al amonestado antes de que vea la segunda; y si nadie está fundido, puede no hacer ninguno. Elige bien el banquillo: de él salen los cambios.' },
      { id: '2026-12-06-acciones', icono: 'list-ordered', titulo: 'Cada jugada cuenta cómo fue',
        texto: 'En «Lo que pasó» y en el directo, los goles y las ocasiones ya no salen todos iguales: un gol puede llegar a la contra, tras un robo en la presión, con una jugada de toque, de cabeza, desde lejos o tras un regate, según tu táctica y quién lo marque (las habilidades especiales se notan). Además, el cansancio pesa: en la segunda parte, el equipo más cansado concede más y al final caen más goles; y un buen portero hace más paradas.' },
    ],
  },
  {
    fecha: '2026-12-05',
    cambios: [
      { id: '2026-12-05-cronicas', icono: 'newspaper', titulo: 'Crónicas de los partidos, cada una distinta',
        texto: 'La crónica del final de cada partido ya no empieza siempre igual: ahora cuenta lo que pasó de verdad (paliza, goleada, victoria por la mínima, gol en los últimos minutos, remontada, empate a cero…) y añade los detalles del partido, como un hat-trick, un gol tempranero, un portero que lo para todo o los palos. Y una goleada ya no se cuenta como «partido muy disputado».' },
      { id: '2026-12-05-habilidades-especiales', icono: 'sparkles', titulo: 'Habilidades especiales de los cracks',
        texto: 'Más de 70 cracks tienen ya su habilidad especial, la que fue su firma de verdad: Messi, regate en espacios reducidos y falta; Cristiano, juego aéreo; Xavi, pase; Kanté, recuperación; Casillas, reflejos y parapenaltis… Las ves con una placa dorada en el cromo (con el nombre de la habilidad en la carta grande y en «Mis cromos») y, al tocarlo, con el dato real que la respalda. En el partido hacen algo pequeño (más ocasiones, más goles de falta o de cabeza, el rival crea menos…) mientras están en el campo, y en automático los penaltis los tira tu especialista en penaltis y las faltas el de faltas. Lo tienes explicado en las reglas de la liga.' },
      { id: '2026-12-05-previa', icono: 'newspaper', titulo: 'Cierre a las 19:00 y previa del partido',
        texto: 'La alineación, la táctica, el césped, la quiniela y la charla se cierran ahora una hora antes del partido, el domingo a las 19:00 (la jornada sigue a las 20:00). A cambio, desde las 19:00 puedes abrir la previa en tu liga: estadio, tiempo, espectadores (más cuanto mejor le va al equipo de casa), místers con su avatar, forma de los dos equipos, las alineaciones y la crónica previa como en el periódico, con la cuenta atrás hasta el pitido inicial. Al llegar a cero, arranca el directo.' },
      { id: '2026-12-05-fuera-de-posicion', icono: 'shuffle', titulo: 'Jugadores fuera de su posición',
        texto: 'Ya puedes poner a cualquier jugador en cualquier sitio. Al elegir, abajo salen los de otras posiciones con la media que tendrían ahí: rinden con lo que saben hacer para ese puesto y pierden por no conocerlo. Un medio de central o un delantero de medio pueden cumplir; un delantero de lateral suele quedar peor que un canterano, y en la portería no hay quien se ponga. La táctica ayuda a algunos cambios (el autobús, a un medio de central; el contraataque, a un delantero de llegador…). Siempre rinden al menos 3 menos que en su sitio y restan 1 de química.' },
      { id: '2026-12-05-avatar-mister', icono: 'user', titulo: 'Ponle cara a tu míster',
        texto: 'En Mi equipo › Entrenador ya puedes crear el avatar de tu entrenador: tono de piel, cara, peinado y color de pelo, barba y la ropa (polo, chándal, sudadera…) con los colores que quieras y, si quieres, el escudo de tu club en el pecho. Tus rivales lo verán junto a tu nombre en la clasificación de la liga.' },
      { id: '2026-12-05-escudos-propios', icono: 'image', titulo: 'Sube tu propio escudo',
        texto: 'Ahora puedes poner una imagen como escudo de tu club (Mi equipo › Entrenador › editar el club) y, si creaste una liga, también como escudo de la liga (arriba del todo en la liga). Le quitamos el fondo liso, la dejamos cuadrada y la guardamos ligera; funciona mejor con un escudo o un dibujo sobre fondo de un solo color. Imágenes de hasta 5 MB.' },
      { id: '2026-12-05-reciclaje', icono: 'recycle', titulo: 'Reciclaje de cromos',
        texto: 'En Álbum › Cromos repetidos tienes el reciclaje: entregas cromos que te sobran y te llevas un jugador que aún no tienes. 1 por 1, uno del mismo color o un color menos; 2 por 1, un plata; 3 por 1, un oro (y un 15 % de que sea leyenda). Sirven tus copias repetidas (te quedas siempre la mejor) y los cromos de consolación. Como mucho 2 reciclajes por semana. El cromo nuevo lleva el sello «Reciclado», sin extra de media, y en el equipo cuenta como veterano, igual que un fichaje.' },
      { id: '2026-12-05-lote-2', icono: 'users', titulo: '50 futbolistas nuevos',
        texto: 'Llegan 50 futbolistas a los retos y al álbum, sobre todo porteros y defensas, que escaseaban: de Oblak, Puyol o Marcelo a Neuer, Van Dijk, Schmeichel o Chilavert. Ya pueden salirte en los sobres y en los retos de las próximas semanas.' },
    ],
  },
  {
    fecha: '2026-12-04',
    cambios: [
      { id: '2026-12-04-consuelo', icono: 'heart', titulo: 'Cromo de consolación',
        texto: 'Si fallas el reto ya no te vas de vacío: te llevas un cromo de bronce con el sello de consolación (−6), de 70 a 74 de media. Es mejor que un canterano, así que te ayuda a completar el equipo de la semana, pero nunca supera a un cromo acertado en Fácil.' },
      { id: '2026-12-04-rescate', icono: 'flame', titulo: 'Sobre de rescate',
        texto: 'Si tu equipo cierra 2 jornadas seguidas último de su liga, te llega un sobre de regalo en «Premios» y el vestuario se conjura: +5 de moral para el siguiente partido. La jornada en la que descansas no cuenta, y como mucho hay un rescate cada 3 jornadas.' },
      { id: '2026-12-04-duelo-quiniela', icono: 'swords', titulo: 'Duelo de retos y quiniela',
        texto: 'Dos piques nuevos con tus amigos de liga. Duelo de retos: cada liga tiene una clasificación semanal con el reto diario (pestaña «Duelo»): a la primera suma 6, a la sexta 1, y más en los niveles difíciles; el que más sume el domingo se lleva un sobre. Quiniela: en «Rival del domingo» pronostica tu partido (gano, empato o pierdo, y si quieres el marcador); el signo da +1 punto de habilidad y el marcador exacto, un sobre. Los sobres se abren en el inicio, en «Premios».' },
      { id: '2026-12-04-balon-parado', icono: 'circle-dot', titulo: 'Penaltis, faltas y córners',
        texto: 'Los partidos tienen ahora jugadas a balón parado: penaltis, faltas directas y goles de cabeza tras un córner. En Mi equipo, en «Balón parado», eliges quién tira las faltas y los penaltis (o lo dejas en automático). Un buen lanzador mete más, y un penalti parado sube mucho la nota del portero. La ficha del partido cuenta también los córners.' },
      { id: '2026-12-04-entrenamiento', icono: 'zap', titulo: 'Entrenamiento de la semana',
        texto: 'En Mi equipo eliges qué táctica entrenas y con qué intensidad. Suave: +10 de familiaridad y tus jugadores llegan frescos (+1 de forma). Normal: +20. Intensa: +35, pero −1 de forma y se cansan antes en la segunda parte. Puedes entrenar una táctica distinta de la que juegas para sorprender: tus rivales solo ven la del domingo pasado.' },
      { id: '2026-12-04-jugador-semana', icono: 'medal', titulo: 'Jugador de la semana',
        texto: 'Desde la jornada de este domingo, cada jugador de tu equipo saca una nota en cada partido. El de mejor nota es tu jugador de la semana: se lleva un galón en su carta y tú, un sobre de regalo. Un gol vale más cuanto más atrás juega quien lo marca, y un cromo de bronce o plata que destaca suma un extra. Lo verás en el inicio y en Mi equipo, y en cada partido salen las mejores notas.' },
      { id: '2026-12-04-pizarra', icono: 'hand', titulo: 'La pizarra: formación y roles',
        texto: 'El selector de formación es ahora una pizarra. Además de elegir la formación, arrastra cada ficha a otra zona de su línea para darle un rol: delantero de referencia o falso 9, medio pivote, box to box o llegador, central o lateral que sube. Cada rol cambia un poco el encaje de las tácticas, quién marca y quién se cansa. En el campo verás el rol junto a la posición (F9, LLE, PIV, LAT).' },
      { id: '2026-12-04-estadio', icono: 'move-horizontal', titulo: 'Tu estadio, tu césped y el clima',
        texto: 'En Mi club eliges las medidas de tu estadio: ancho (ayuda a la posesión y al contraataque), normal o estrecho (ayuda a la presión alta y al autobús). Se queda fijo mientras alguna de tus ligas tenga la temporada en juego. Cada semana, en Mi equipo, preparas el césped para tus partidos en casa: corto o alto, regado o seco. Y cada domingo tiene su clima, anunciado desde el lunes en «Rival del domingo»: lluvia, frío, viento o calor cambian qué táctica funciona mejor.' },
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

/** Entradas retiradas (6 dic: solo quedan las grandes) → la siguiente que sigue por debajo, para quien la vio la última. */
export const RETIRADAS = {
  '2026-12-06-menos-rojas': '2026-12-06-rotulos',
  '2026-12-06-aficion': '2026-12-06-plan-b',
  '2026-12-05-medallas-partidos': '2026-12-05-habilidades-especiales',
  '2026-12-05-huecos-pizarra': '2026-12-05-habilidades-especiales',
  '2026-12-05-repaso': '2026-12-05-habilidades-especiales',
  '2026-12-05-iconos-cromos': '2026-12-05-habilidades-especiales',
  '2026-12-05-encuadre-mister': '2026-12-05-habilidades-especiales',
  '2026-12-05-filtro-especiales': '2026-12-05-habilidades-especiales',
  '2026-12-05-mister-traje': '2026-12-05-avatar-mister',
  '2026-12-05-sobres-variados': '2026-12-04-consuelo',
  '2026-12-04-cierre-1950': '2026-12-04-rescate',
  '2026-12-04-mi-equipo-pestanas': '2026-12-04-rescate',
  '2026-12-04-candado': '2026-12-04-duelo-quiniela',
  '2026-12-04-vestuario-equipo': '2026-12-04-balon-parado',
  '2026-12-04-goleadas': '2026-12-04-balon-parado',
  '2026-12-04-crecido': '2026-12-04-entrenamiento',
  '2026-12-04-tope-mister': '2026-12-04-jugador-semana',
  '2026-12-04-minutos': '2026-12-04-jugador-semana',
  '2026-12-04-equilibrada-familiaridad': '2026-12-04-jugador-semana',
  '2026-12-04-puntos-visibles': '2026-12-04-jugador-semana',
  '2026-12-04-medallas-jsemana': '2026-12-04-jugador-semana',
  '2026-12-04-leyenda-dura': '2026-12-04-pizarra',
  '2026-12-04-nombre-estadio': '2026-12-04-estadio',
  '2026-12-04-de-sobra': '2026-12-04-estadio',
  '2026-12-04-misteres': '2026-12-04-estadio',
  '2026-12-04-novedades': '2026-12-03-moral',
  '2026-12-04-forma': '2026-12-03-moral',
  '2026-12-04-quimica': '2026-12-03-moral',
  '2026-12-04-favorita': '2026-12-03-moral',
  '2026-12-04-puntos': '2026-12-03-moral'
};
