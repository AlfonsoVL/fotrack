// Reglas de las ligas en una hoja inferior: se abren con el botón «i» de la barra superior de
// Mis ligas y de cada liga, y con la tarjeta «¿Cómo funciona la liga?». Si cambian las reglas
// (cierre, tamaño del equipo, puntos, tácticas…), cambiarlas también aquí.
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { MAX_RECIBIDOS_SEMANA, MAX_POR_LADO, CADUCA_HORAS } from '../logica/fichajes.js';
import { ROLES, FACTOR_QUIMICA, aporteQuimica, LIMITE_VETERANO, EXTRA_PORTERO, EXTRA_RETO_LEYENDA, MAX_VETERANOS, MAX_VETERANOS_DESCANSO, MAX_SUPLENTES } from '../logica/equipo.js';
import { abrirHoja } from './Hoja.js';
import { ACIERTOS_POR_PUNTO, PUNTOS_POR_RACHA, JORNADAS_POR_PUNTO, PUNTOS_TITULO, CICLO_TACTICAS as TACTICAS, FAMILIARIDAD, extraFamiliaridad } from '../logica/manager.js';
import { PARTIDO_PREPARADO } from '../logica/liga.js';
import { CIERRE_HORA, HORA_LIMITE } from '../logica/equipo.js';
import { ComoSeEligeJugadorSemana } from './JugadorSemana.js';
import { CUANDO_CUENTA } from './GuiaHabilidades.js';
import { EFECTOS } from '../logica/especiales.js';

const Regla = (icono, titulo, ...texto) => h('section', { class: 'regla' },
  h('span', { class: 'regla__icono', 'aria-hidden': 'true' }, icon(icono, { size: 20 })),
  h('div', {}, h('h3', {}, titulo), ...texto));

function Calendario() {
  const dias = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  return h('ol', { class: 'regla-semana', 'aria-label': `De lunes a domingo consigues cromos; el domingo a las ${CIERRE_HORA}:00 se juega la jornada` },
    dias.map((d, i) => h('li', { class: i === 6 && 'is-jornada' },
      h('b', {}, d),
      icon(i === 6 ? 'trophy' : 'layers-cromos', { size: 16 }))));
}

function CicloTacticas() {
  return h('p', { class: 'regla-tacticas' }, TACTICAS.flatMap((t, i) => [
    h('span', {}, icon(t.icono, { size: 14 }), t.nombre),
    i < TACTICAS.length - 1 ? h('span', { class: 'regla-tacticas__gana', 'aria-label': 'gana a' }, '›') : null,
  ]), h('span', { class: 'regla-tacticas__gana', 'aria-label': 'gana a' }, '›'), h('span', {}, icon(TACTICAS[0].icono, { size: 14 }), TACTICAS[0].nombre));
}

/**
 * Cómo se calcula la química (4 dic): tabla con todo lo que suma o resta. Se usa en la hoja de química de
 * «Mi equipo» y en estas reglas. Si cambia el cálculo (`vinculo`, `calcularEquipo`, `liderazgoDe`), cambiarla aquí.
 */
export function ComoSeCalculaQuimica() {
  const fila = (que, puntos, clase = '') => h('tr', { class: clase }, h('td', {}, ...[].concat(que)), h('td', { class: 'tabla-quimica__puntos' }, puntos));
  return h('div', { class: 'como-quimica' },
    h('table', { class: 'tabla-quimica' },
      h('thead', {}, h('tr', {}, h('th', {}, 'Qué cuenta'), h('th', {}, 'Puntos'))),
      h('tbody', {},
        fila([h('strong', {}, 'Compañeros de verdad'), ': jugaron en el mismo club los mismos años'], '+4', 'is-fuerte'),
        fila([h('strong', {}, 'Misma selección'), ', aunque no coincidieran en el tiempo'], '+2', 'is-medio'),
        fila([h('strong', {}, 'Mismo club en otra época')], '+1', 'is-debil'),
        fila([h('strong', {}, 'Se conocen de sobra'), ': compañeros de verdad que ya están unidos a través de otros (por ejemplo, tres que jugaron juntos)'], '+1', 'is-fuerte'),
        fila([h('strong', {}, 'Fuera de su posición'), ', por cada jugador que no domine ese puesto'], '−1', 'is-resta'),
        fila([h('strong', {}, 'Capitán'), ': +1 por cada compañero con el que tenga relación (misma época en un club, misma selección o mismo club en otra época)'], '+'),
        fila([h('strong', {}, 'Coordinación'), ' (habilidad del míster): la química vale un 25 % más por nivel'], '×'))),
    h('ul', { class: 'como-quimica__notas' },
      h('li', {}, 'Cada pareja cuenta solo por su vínculo más fuerte, y cada jugador aporta un vínculo: se cogen los más fuertes sin cerrar círculos. Si dos compañeros de verdad se quedan fuera porque ya están unidos por otros, suman +1; las relaciones de selección o de otra época que se quedan fuera no suman.'),
      h('li', {}, h('strong', {}, 'Lo que suma a la puntuación'), `: la química no se suma tal cual, sino ${String(FACTOR_QUIMICA).replace(".", ",")} × su raíz cuadrada, sin tope: +9 suma +${aporteQuimica(9)}, +25 suma +${aporteQuimica(25)} y +51 suma +${aporteQuimica(51)}. Cada vínculo cuenta, pero un crack pesa más que una red de compañeros flojos.`),
      h('li', {}, 'Da igual en qué sitio de la línea pongas a cada uno: los mismos jugadores dan la misma química.'),
      h('li', {}, 'No cuentan el idioma ni la nacionalidad si no han jugado con la misma selección.')));
}

export function abrirReglasLiga() {
  abrirHoja({
    titulo: 'Reglas de la liga',
    clase: 'hoja--reglas',
    contenido: h('div', { class: 'reglas' },
      Regla('calendar-days', 'Una jornada por semana',
        h('p', {}, `Como la liga de verdad: de lunes a domingo consigues cromos y `, h('strong', {}, `el domingo a las ${CIERRE_HORA}:00`), ` se juega la jornada. La alineación, la táctica, el césped, la quiniela y la charla se cierran una hora antes, a las ${HORA_LIMITE}. Los cromos que consigas el domingo antes de esa hora juegan esa misma jornada. Desde las ${HORA_LIMITE} ya puedes abrir la previa del partido: estadio, tiempo, místers, alineaciones, espectadores y la crónica previa, con la cuenta atrás hasta el pitido inicial.`),
        Calendario()),
      Regla('layers-cromos', 'Tu equipo, con los cromos de la semana',
        h('p', {}, h('strong', {}, 'Tus cromos no se pierden nunca'), ': se quedan para siempre en tu álbum.'),
        h('p', {}, 'En el equipo de la semana (7 jugadores) alineas los que consigas ', h('strong', {}, 'esa semana'), ', de lunes a domingo, y ', h('strong', {}, `como mucho ${MAX_VETERANOS} de semanas anteriores`), ' (llevan el icono ', icon('repeat', { size: 14 }), '; los fichados y los reciclados cuentan como de la semana en que llegan). Así cada semana cuenta, nadie se queda con un equipo invencible para siempre y, si un día no puedes jugar, no te quedas sin equipo.'),
        h('p', {}, h('strong', {}, 'Partidos como veterano'), `: cada cromo de semanas anteriores puede jugar como veterano un número de jornadas de liga por temporada, más cuanto más humilde es: bronce ${LIMITE_VETERANO.bronce}, plata ${LIMITE_VETERANO.plata}, oro ${LIMITE_VETERANO.oro} y leyenda ${LIMITE_VETERANO.leyenda} (los porteros, +${EXTRA_PORTERO}). El cromo que ganas en un reto Leyenda tiene contrato largo: +${EXTRA_RETO_LEYENDA}. Cuenta si llega a jugar, de titular o entrando desde el banquillo. Si juegas en varias ligas, cada una lleva su propia cuenta. Así nadie tiene a los mismos cracks fijos toda la temporada y tus bronces y platas antiguos siguen sirviendo.`),
        h('p', {}, h('strong', {}, 'Semana después de descansar'), `: si el domingo tu equipo descansó (en todas tus ligas), la semana siguiente puedes alinear hasta ${MAX_VETERANOS_DESCANSO} cromos de semanas anteriores en vez de ${MAX_VETERANOS}, para no desperdiciar los que conseguiste sin jugar.`),
        h('p', {}, 'Cada acierto da el cromo del reto y, según el nivel, sobres de regalo: ninguno en Fácil, uno en Normal y Difícil y hasta dos en Leyenda (según el intento en que aciertes). Acertar en Leyenda, además, cuenta doble para mejorar a tu entrenador y su cromo tiene contrato largo como veterano. Si fallas, te llevas un cromo de consolación: un bronce con sello −6 (de 70 a 74 de media), mejor que un canterano pero nunca mejor que un acierto en Fácil. Acertando toda la semana te sobran cromos para el once y el banquillo. Si te falta alguno, el hueco lo tapa un canterano (media 60).')),
      Regla('chart-line', 'Qué hace fuerte a un equipo',
        h('ul', {},
          h('li', {}, h('strong', {}, 'Media'), ' de los cromos: la del futbolista (su color) más el sello del reto donde lo conseguiste (Normal +2, Difícil +4, Leyenda +8) y las estrellas. Los que salen en sobres abiertos desde el 28 de diciembre no llevan extra.'),
          h('li', {}, h('strong', {}, 'Química'), ': compañeros de equipo de verdad, de la misma selección o del mismo club en otra época (abajo, cómo se calcula).'),
          h('li', {}, h('strong', {}, 'Posición'), ': puedes poner a un jugador fuera de su sitio, pero rinde con lo que sabe hacer para ese puesto y pierde por no conocerlo: poco si es de la línea de al lado (un medio de defensa o de delantero, un delantero de medio), bastante si se salta una (un delantero de defensa suele quedar peor que un canterano) y muchísimo en la portería. La táctica ayuda a algunos cambios (autobús: un medio de central; contraataque: un delantero de llegador; posesión: un medio arriba; presión: delanteros al medio y medios atrás). Algunos dominan más de un puesto (lo pone en su cromo, «También juega de»): ahí solo pierden 3 de media y no restan química, siempre que en la pizarra tengan ese rol. A los demás, si su habilidad especial es de las que pide ese puesto (Llegada para un medio que juega de delantero, Anticipación para uno que baja a la defensa…), les baja hasta 3 puntos menos. Nadie rinde más que su media menos 3 fuera de su sitio, y quien no domina el puesto resta 1 de química.'),
          h('li', {}, h('strong', {}, 'Capitán'), ': suma química por su liderazgo: +1 por cada compañero con el que tenga relación: misma época en un club, misma selección o mismo club en otra época.'),
          h('li', {}, h('strong', {}, 'Forma'), ': cada semana cada cromo está algo mejor o peor, de −4 a +4 (la chapa bajo su cara, en Mi equipo). Se suma a la media, cambia cada lunes y es distinta para cada entrenador. Aparte se suman el entrenamiento de la semana (suave +1, intensa −1) y +2 si fue jugador de la semana («crecido»), así que el total puede pasar de ±4. Los que están bajos de forma se cansan antes en el partido; la presión alta necesita al equipo en forma, y la Gestión de vestuario suaviza la mala forma y, desde el nivel 2, sube la de todos.'))),
      Regla('flask', 'Cómo se calcula la química', ComoSeCalculaQuimica()),
      Regla('armchair', 'Banquillo, cambios y tarjetas',
        h('ul', {},
          h('li', {}, h('strong', {}, `${MAX_SUPLENTES} suplentes`), ` de tus cromos de la semana (los de semanas anteriores cuentan para el máximo de ${MAX_VETERANOS}). No suman a la puntuación. Si no los eliges, se ponen solos: un defensa, un medio, un delantero y un portero. Hay hasta 3 cambios por partido. Si te faltan cromos, el banquillo se completa con canteranos, y puedes elegir de qué posición es cada uno (media 60, más la habilidad Cantera): entran si alguien se lesiona o si mejoran al que está jugando, pero el míster nunca los mete por alguien mejor.`),
          h('li', {}, h('strong', {}, 'Cansancio'), ': desde el descanso los jugadores se cansan (más si están en mala forma o con amarilla, con calor, tras un entrenamiento intenso o si la presión alta no te encaja). En la segunda parte, el equipo más cansado que su rival le concede más ocasiones, y al final de los partidos caen más goles.'),
          h('li', {}, h('strong', {}, 'Cambios del míster'), ': en el 61\' y en el 76\' tu míster decide según el marcador, tu táctica y el cansancio, y puede no hacer ninguno. Siempre cambia hombre por hombre: defensa por defensa, medio por medio y delantero por delantero. Quita al más fundido si el del banquillo está mejor, al amonestado antes de que vea la segunda y, con el partido resuelto, da descanso; perdiendo busca a uno que ataque más, y ganando por poco, a uno que defienda más. Solo cambia el dibujo cuando salta tu plan B. Si en el banquillo no hay nadie de esa posición, no hay cambio (salvo por lesión), así que lleva uno de cada.'),
          h('li', {}, h('strong', {}, 'Marcaje al hombre'), ': en Mi equipo › Entrenador eliges a un titular que se pega al mejor jugador de campo del rival (el de más media, «A seguir» en la previa). Como su once no se sabe hasta el domingo, solo se activa si es una estrella clara (saca 3 de media al segundo o tiene habilidad especial); si no, tu marcador juega libre. Su estrella remata menos y sus habilidades especiales cuentan menos; tu marcador apenas ataca, hace más faltas y se cansa antes. Cuanta más defensa tenga, mejor marca, y si le cambias por uno de su línea, el que entra sigue marcando. Anular a su par sube su nota.'),
          h('li', {}, h('strong', {}, 'Lesiones'), ': pocas (en 1 de cada 14 partidos de cada equipo), pero pasan: por una entrada dura del rival o, sobre todo al final, por cansancio (pesan el entrenamiento intenso, el calor, la presión sin piernas y el marcaje; la resistencia las reduce). El lesionado sale y entra uno del banquillo, que gasta un cambio (si ya has hecho los tres, puede entrar el cuarto suplente); si no te queda nadie, juegas con uno menos. No duran más allá del partido, salvo las de la copa y las del amistoso del viernes: ese jugador se pierde la jornada de ese domingo.'),
          h('li', {}, h('strong', {}, 'Árbitro'), ': cada partido tiene uno, designado desde el lunes: lo ves en Mi equipo › Liga, en «Rival del domingo», con su estilo y lo que ha pitado en tu liga (si entra un equipo nuevo antes del domingo, los cruces cambian y puede cambiar). Hay 80 colegiados que van rotando (no repiten hasta pasar todos) y cada uno tiene su estilo de siempre. El tarjetero saca más tarjetas y más rojas y pita más penaltis (cuidado con la presión alta y con los amonestados); el permisivo deja jugar. Como en la realidad, casi nunca expulsa en los primeros minutos y, si el partido va muy cargado de tarjetas, se lo piensa más antes de sacar otra.'),
          h('li', {}, h('strong', {}, 'Afición'), ': los espectadores de la previa empujan al local: con la grada llena genera algo más de ocasiones, sobre todo en el último cuarto de hora si no va ganando; con la grada vacía, algo menos. Ganar en casa llena el estadio.'),
          h('li', {}, h('strong', {}, 'Plan B'), ': en Mi equipo › Entrenador puedes dejar una regla: «si en el 61\' (o el 76\') voy perdiendo, empatando o ganando, paso a otra táctica». Si se cumple, desde ahí la pizarra se juega con la táctica nueva y con su encaje (entrenarla lo sube). Además, si tienes a quién meter sin perder nivel, el míster hace un cambio que ayuda a esa táctica: con presión alta o juego directo entra un delantero; con posesión, un medio; con autobús, un defensa. Nunca va contra el marcador (perdiendo no quita a un delantero para meter a un defensa) y con contraataque o equilibrada no toca el dibujo. Tu rival no la ve hasta que pasa.'),
          h('li', {}, h('strong', {}, 'Si juegas en varias ligas'), `: cada una tiene su equipo. En Mi equipo eliges la liga arriba y le pones su alineación, su banquillo, su capitán, su táctica, su plan B y su marcaje, o los copias de otra; en su copa juega ese mismo equipo. Si no tocas una liga, juega con el equipo de la primera que cambiaste esa semana. Los ${MAX_VETERANOS} de semanas anteriores y sus partidos como veterano se cuentan en cada liga por separado, y una roja o una lesión solo te quita al jugador donde pasó. El entrenamiento y el césped son los mismos para todas, y la familiaridad sube en cada táctica que juegues ese domingo.`),
          h('li', {}, h('strong', {}, 'Portero'), ': cuanto mejor es tu portero en portería, más tiros acaban en paradón en vez de en el palo o fuera.'),
          h('li', {}, h('strong', {}, 'Tarjetas'), ': cada falta tiene su intensidad (más dura con presión alta, cansancio o al final del partido; los defensas, más). Las fuertes son amarilla; la segunda amarilla o una entrada temeraria, roja.'),
          h('li', {}, h('strong', {}, 'Roja'), ': el equipo se queda con uno menos y el expulsado se pierde la siguiente jornada de esa liga; si estaba alineado, juega un suplente. No hay ciclo de amarillas: como los cromos cambian cada semana, casi nunca llegarías a acumularlas.'))),
      Regla('swords', 'Duelo de retos',
        h('p', {}, 'Cada liga tiene, además, una clasificación semanal con el reto diario (pestaña «Duelo»). Cada reto que aciertas de lunes a domingo suma 6 puntos a la primera, 5 a la segunda… 1 a la sexta, y +1 en Normal, +2 en Difícil y +3 en Leyenda; si fallas, 0. El que más sume cuando acaba el reto del domingo se lleva un sobre de regalo (si empatan arriba, todos los empatados). Lo abres en el inicio, en «Premios».')),
      Regla('ticket', 'Quiniela del domingo',
        h('p', {}, 'En «Mi equipo › Liga», en «Rival del domingo», pronostica tu partido de cada liga: gano, empato o pierdo, y si te atreves, el marcador exacto. Puedes cambiarlo hasta el domingo a las 19:00. Si aciertas el signo, +1 punto de habilidad (como mucho 1 por domingo aunque aciertes en varias ligas); si aciertas el marcador exacto, además un sobre. Si esta jornada descansas, eliges cualquier otro partido de tu liga y vale lo mismo. Tus rivales no ven tu quiniela.')),
      Regla('shirt', 'Amistoso del viernes',
        h('p', {}, 'Desde el viernes 8 de enero puedes jugar un ensayo por semana, a las 20:00, contra otro míster (de tu liga o de otra, nunca tu rival del domingo) o contra la IA. Contra la IA eliges su táctica y su nivel, o una copia de tu rival del domingo. Es opcional.'),
        h('ul', {},
          h('li', {}, h('strong', {}, 'Partido preparado'), `: si tu rival del domingo sale con la táctica contra la que ensayaste, tienes un ${Math.round(PARTIDO_PREPARADO * 100)} % más de ocasiones mientras juegue así.`),
          h('li', {}, h('strong', {}, 'Familiaridad'), `: +${FAMILIARIDAD.ensayo} con la táctica que juegues. Puedes elegir una solo para el viernes.`),
          h('li', {}, h('strong', {}, 'Informe'), ': tu segundo entrenador te cuenta qué ha funcionado y qué no.'),
          h('li', {}, h('strong', {}, 'Qué arriesgas'), ': quien se lesione se pierde la jornada de liga de ese domingo. Si juegas en varias ligas, eliges con el equipo de cuál lo juegas y solo falta en esa.'),
          h('li', {}, 'El rival tiene que aceptar antes del viernes a las 19:00. Si no contesta, juegas contra la IA.'),
          h('li', {}, 'No da puntos ni sobres y no gasta partidos de veterano.'))),
      Regla('trophy', 'La copa',
        h('p', {}, 'En las temporadas largas (16 jornadas o más) se juega además la copa de la liga, en la pestaña «Copa»: eliminatorias a ', h('strong', {}, 'partido único los miércoles a las 20:00'), ' (la liga sigue los domingos). Juegan todos los equipos de la liga y, si faltan para cuadrar el cuadro (8, 16 o 32), entran equipos invitados de fuera con el nivel medio de los que juegan esa ronda.'),
        h('p', {}, 'Un lunes se hace el sorteo y queda hecho todo el cuadro. ', h('strong', {}, 'Juega en casa el que iba más abajo en la clasificación el día del sorteo'), ' (los invitados siempre reciben). Entre ronda y ronda hay unas cuatro semanas y la final se juega unas semanas antes del final de la liga.'),
        h('p', {}, 'Se juega con tu alineación de esa semana: lo que tengas a las 19:00 del miércoles, con los cromos conseguidos hasta entonces. Si hay empate, prórroga de 30 minutos y, si sigue, penaltis. Las rojas de copa se cumplen en la siguiente ronda de copa; las lesiones, en cambio, te quitan a ese jugador en la jornada de liga del domingo. El campeón se lleva un sobre con cromo de oro asegurado y entra en el palmarés.')),
      Regla('handshake', 'Mercado de fichajes',
        h('p', {}, 'En Ligas › Fichajes puedes pedir a los equipos de tus ligas los jugadores que te faltan. Los cromos son secretos: solo ves a los que ya han jugado un partido con ellos, y los que ellos ofrecen. A cambio puedes dar ', h('strong', {}, 'cualquiera de los tuyos'), ', no solo los repetidos.'),
        h('ul', {},
          h('li', {}, h('strong', {}, 'Cómo llega'), ': juega esa semana como un cromo de la semana, sin ocupar sitio de semanas anteriores, pero con su media de base: pierde el extra del reto y las estrellas.'),
          h('li', {}, h('strong', {}, 'Qué se puede cambiar'), `: uno por uno, del mismo color o con un color de diferencia; o hasta ${MAX_POR_LADO} por uno, si entre todos valen lo mismo o más. Los conseguidos hoy, desde mañana.`),
          h('li', {}, h('strong', {}, 'Límite'), `: ${MAX_RECIBIDOS_SEMANA} cromos recibidos por semana. Las propuestas caducan a las ${CADUCA_HORAS} horas.`),
          h('li', {}, h('strong', {}, 'Tu álbum'), ': el futbolista que das sigue pegado en tus páginas, aunque ya no lo puedas alinear. Si lo recuperas, vuelve como cromo de semanas anteriores, con los partidos que ya había gastado.'),
          h('li', {}, h('strong', {}, 'Para llegar a un trato'), ': marca «Me interesa», di qué tipo de jugador buscas o protege con «No se cambia» a los que no quieres soltar.'))),
      Regla('flame', 'Sobre de rescate',
        h('p', {}, 'Si tu equipo cierra 2 jornadas seguidas último de la liga, recibe un sobre de regalo (en el inicio, en «Premios») y el vestuario se conjura: +5 de moral para el siguiente partido. Solo cuentan las jornadas que juegas: la de descanso ni suma ni corta (descansar no te deja último). Si hay empate abajo con más de la mitad de la liga, no hay último. Como mucho un rescate cada 3 jornadas, nunca por la última jornada de la temporada y solo en ligas de 4 equipos o más.')),
      Regla('circle-dot', 'Balón parado',
        h('p', {}, 'Además de los goles de jugada hay penaltis (unos 0,3 por partido), faltas directas peligrosas y goles de cabeza tras un córner. Parte de los goles sale de ahí, así que el total de goles es el mismo de siempre.'),
        h('p', {}, h('strong', {}, 'Lanzador'), ': en «Mi equipo › Equipo», en «Balón parado», eliges quién tira las faltas y los penaltis (o lo deja el juego en automático: el mejor; si tienes especialistas, los penaltis los tira el de penaltis y las faltas el de faltas). Cuenta su balón parado (60 % creación y 40 % ataque): mete del 65 al 90 % de los penaltis y del 5 al 15 % de las faltas. Los córners los remata quien mejor va de cabeza, sobre todo defensas y delanteros. Un penalti parado da +1 a la nota del portero.')),
      Regla('sparkles', 'Habilidades especiales',
        h('p', {}, 'Algunos cracks tienen una habilidad que es su firma, sacada de lo que hicieron de verdad (Messi, regate en espacios reducidos y falta; Cristiano, juego aéreo; Casillas, reflejos…), y a veces una segunda que vale la mitad. Se ve con una placa dorada en el cromo (en la carta grande, con el nombre de la habilidad debajo) y, en su ficha, con el dato real. Mientras está en el campo, hace algo pequeño en el partido:'),
        h('ul', { class: 'reglas-lista' }, Object.values(EFECTOS).map((e) => h('li', {}, h('strong', {}, e.nombre), `: ${e.texto}`))),
        h('p', {}, 'La habilidad cuenta juegue donde juegue. Si está fuera de su posición y su habilidad encaja con ese puesto, además le baja menos la media. Los que tienen Visión de juego o Centros dan más asistencias, y cada asistencia suma en la nota del partido.'),
        h('p', {}, 'Lo que suman a tu equipo tiene tope (+10 % de ocasiones como mucho) y lo que quitan al rival también (−8 %). Un especialista no gana solo un partido: varios juntos se notan como unos 4 puntos de puntuación. En «Mi equipo › Equipo», «Habilidades especiales» dice quién las tiene en tu once y en tu plantilla sin jugar, y «Balón parado» te recomienda al especialista en penaltis y en faltas. En Álbum › Mis cromos, el filtro «Habilidad».')),
      Regla('clipboard', 'La pizarra',
        h('p', {}, 'Elige táctica cada semana. Funciona como piedra, papel o tijera: cada una gana a la siguiente.'),
        CicloTacticas(),
        h('p', {}, h('strong', {}, 'Encaje'), ': cada táctica le va mejor o peor a tu once. La presión alta pide jugadores en forma, moral y varios delanteros que presionen arriba (mejor con tres); la posesión, medios que muevan el balón y química; el contraataque, gol arriba, un buen pasador y mucha gente detrás del balón (mejor con un solo delantero); el autobús, buena defensa, portero y tres atrás. Así cada formación tiene su táctica natural. Si ganas la pizarra con mucho encaje tienes hasta un 40 % más de ocasiones; con muy poco (menos del 40 %) la táctica puede salirte mal aunque la ganes. En «Mi equipo» ves el encaje de cada una.'),
        h('p', {}, h('strong', {}, 'Equilibrada'), ': queda fuera del círculo. No gana ni pierde la pizarra contra nadie y su encaje depende de la media de tu once. Es la opción segura cuando no sabes qué hará el rival.'),
        h('p', {}, h('strong', {}, 'Juego directo'), ': también queda fuera del círculo. Balón largo a los de arriba: su encaje sale de tus delanteros (su ataque, su media y cuántos pones arriba; el falso 9 no cuenta). Con mucho encaje tienes hasta un 15 % más de ocasiones; con poco, un 10 % menos. Va bien contra la presión alta (te la saltas con un pelotazo) y mal contra el autobús (no hay espacio a la espalda), y como pierdes el balón antes, el rival tiene un 6 % más de ocasiones. Con viento, peor. Es para quien tiene una gran delantera: con un solo delantero normal no compensa.'),
        h('p', {}, h('strong', {}, 'Familiaridad'), `: tu equipo entrena todas las tácticas, así que todas empiezan en ${FAMILIARIDAD.base} (+${extraFamiliaridad(FAMILIARIDAD.base)} de encaje) y nunca bajan de ahí. Cada domingo que juegas una sube ${FAMILIARIDAD.sube} puntos (al máximo, 100, en 3 domingos) y cada domingo que no la usas baja ${FAMILIARIDAD.baja}. Con 100 suma +${FAMILIARIDAD.maxEncaje} a su encaje. El precio: tus rivales ven la táctica de tu última jornada, así que si siempre juegas la misma te pueden pillar.`),
        h('p', {}, h('strong', {}, 'Entrenamiento'), ': cada semana, en «Mi equipo › Entrenador», eliges qué táctica entrenas (no tiene por qué ser la que juegas) y con qué intensidad. Suave: +10 de familiaridad y +1 de forma a todos. Normal: +20, sin coste. Intensa: +35, pero −1 de forma a todos (no con gestión de vestuario 3 o más) y se cansan antes en la segunda parte. La familiaridad entrenada cuenta ya ese domingo y se queda. Si no eliges, se entrena en normal la táctica que tengas puesta. Tus rivales no ven qué entrenas: es la forma de sorprenderles.'),
        h('p', {}, 'Puedes ver qué táctica usó tu rival la jornada pasada, nunca la de esta semana. Si no guardas alineación, se pone la mejor automática.')),
      Regla('hand', 'Pizarra: formación y roles',
        h('p', {}, 'En «Mi equipo», toca «Formación y roles» para abrir la pizarra. Además de la formación, puedes arrastrar cada ficha a otra zona de su línea para darle un rol (o tocarla y elegirlo). Cada rol tiene varios huecos (por la izquierda, por el centro, más arriba…). El rol es del sitio: si cambias al jugador, el sitio lo mantiene. Pesa poco, como el estadio: cambia el encaje de las tácticas, quién remata, quién se cansa y quién hace faltas.'),
        h('p', {}, h('strong', {}, 'Duelos por zonas'), ': el campo se parte en izquierda, centro y derecha. Atacas más por donde juntas gente y donde el rival tiene pocos defensas o peores, pero lo que cargas en una zona te falta en otra. Acertar o fallar mueve como mucho un 4 % las ocasiones de cada equipo.'),
        h('p', {}, h('strong', {}, 'Altura de la defensa'), ': con tus defensas más arriba tienes hasta un 3 % más de ocasiones, pero dejas espacio a la espalda: el rival gana hasta un 5 % si juega al contraataque o directo, un 3 % con presión alta o equilibrada y solo un 1 % con posesión o autobús. Más atrás, al revés.'),
        h('p', {}, 'Ninguna colocación es buena siempre: depende del rival. La pizarra te dice si te viene bien o mal contra cada formación con la que puede salir y cuántas veces la ha usado en sus últimos partidos. No cuenta qué jugadores pondrá, porque cambian cada semana, y él también puede sorprenderte. Si nadie mueve una ficha, no cambia nada.'),
        h('ul', {}, ['DEF', 'MC', 'DEL'].flatMap((p) => ROLES[p].map((r) => h('li', {}, h('strong', {}, `${r.nombre}${r.defecto ? ' (de serie)' : ''}`), `: ${r.texto}`))))),
      Regla('move-horizontal', 'Estadio, césped y clima',
        h('ul', {},
          h('li', {}, h('strong', {}, 'Estadio'), ' (en Mi equipo › Estadio): ancho, normal o estrecho. El ancho ayuda a la posesión y al contraataque; el estrecho, a la presión alta y al autobús (un 5 % más de ocasiones para el equipo cuya táctica favorece, sea local o visitante). Cuenta en todos tus partidos en casa y le puedes poner nombre (sale en la retransmisión). La primera vez lo eliges cuando quieras; después solo puedes cambiarlo cuando ninguna de tus ligas tenga la temporada en juego.'),
          h('li', {}, h('strong', {}, 'Césped'), ' (en Mi equipo › Estadio, cada semana): altura (corto, normal o alto) y riego (regado, normal o seco). Corto y regado, el balón corre: ayuda a la posesión y al contraataque. Alto y seco, el partido se frena: ayuda a la presión alta y al autobús (un 2,5 % cada uno). Solo cuenta en tus partidos en casa, y el rival no lo ve hasta el partido.'),
          h('li', {}, h('strong', {}, 'Clima'), ': cada domingo, en cada liga, se anuncia desde el lunes en «Mi equipo › Liga», en «Rival del domingo» y afecta a los dos equipos. Lluvia: peor para la posesión y mejor para el contraataque. Calor: todos se cansan antes y sufre la presión alta. Frío: menos goles y mejor para el autobús. Viento: algo menos de goles, peor para la posesión y el juego directo y mejor para el autobús. Depende de la época del año (calor en verano, frío en invierno).'),
          h('li', {}, 'Estadio y césped juntos dan como mucho un 10 % más de ocasiones, y el clima suma o resta otro 5 % como mucho: la pizarra sigue pesando más.'))),
      Regla('users', 'Moral y charla en el vestuario',
        h('ul', {},
          h('li', {}, h('strong', {}, 'Moral'), ' (0-100, empieza en 50 cada temporada y es distinta en cada liga): sube al ganar y baja al perder, más si el rival era mejor o peor que tú, con goleadas y con rachas de tres. Con la moral alta tienes hasta un 15 % más de ocasiones y la presión alta encaja mejor; con la moral por los suelos, al revés.'),
          h('li', {}, h('strong', {}, 'Libreta táctica, Preparación física y Balón parado'), ' (habilidades del míster): la Libreta da hasta un 5 % más de ocasiones por nivel con una táctica dominada (con la familiaridad al 40 % no da nada; al 100 %, todo). La Preparación física hace que todos se cansen menos desde el descanso. Balón parado da un 20 % más de peligro por nivel en tus faltas y córners y un 8 % menos en los del rival.'),
          h('li', {}, h('strong', {}, 'Maestría'), ': la primera habilidad del míster que llega al nivel 5 es su maestría y da un premio extra (por ejemplo, Ataque pasa del 25 al 40 % de ocasiones). Solo puedes tener una, así que elige tu camino. Cantera no tiene. Lo que da cada una está en «Mi equipo › Entrenador», al tocar la habilidad.'),
          h('li', {}, h('strong', {}, 'Puntos para mejorar al míster'), `: 1 cada ${ACIERTOS_POR_PUNTO} aciertos en los retos (Leyenda cuenta doble), 1 por cada racha de ${PUNTOS_POR_RACHA} días seguidos, 1 cada ${JORNADAS_POR_PUNTO} jornadas de liga (ganes, pierdas o descanses; cada domingo cuenta una vez aunque estés en varias ligas), 1 por acertar la quiniela del domingo y ${PUNTOS_TITULO} por ganar la liga. Ganar el partido no da puntos de míster, para que quien va arriba no se escape.`),
          h('li', {}, h('strong', {}, 'Cuándo cuentan las mejoras del míster'), `: ${CUANDO_CUENTA[0].toLowerCase()}${CUANDO_CUENTA.slice(1)}`),
          h('li', {}, h('strong', {}, 'Tope del míster'), ': todo lo que pone el entrenador junto (pizarra, encaje, moral, habilidades, estadio, césped y clima) vale como mucho lo que unos 15 puntos de puntuación. Ayuda mucho, pero los cromos siguen mandando.'),
          h('li', {}, h('strong', {}, 'Diferencia de nivel'), ': con 10 puntos más de puntuación ganas algo más de la mitad de los partidos; con 30 más, casi 9 de cada 10 y la mitad por goleada. Pero con 3 goles de ventaja el que gana levanta el pie: goleadas sí, marcadores de escándalo no.'),
          h('li', {}, h('strong', {}, 'Charla tras el partido'), ': después de cada jornada puedes hablar con tus jugadores una vez, hasta el domingo siguiente a las 19:00, en «Mi equipo › Liga», en «Vestuario» (una tarjeta por liga, con su moral; también al pitido final del directo). Las opciones dependen del resultado: unas son seguras y otras arriesgadas (pueden subir mucho la moral o bajarla). Lo que sale se sabe al elegir.'),
          h('li', {}, h('strong', {}, 'Gestión de vestuario'), ' (habilidad del míster): cada nivel hace que las charlas salgan mejor y que, si salen mal, la moral baje menos. Desde el nivel 2, además, sube la forma de todos.'))),
      Regla('medal', 'Jugador de la semana',
        h('p', {}, 'Tras la jornada del domingo, cada jugador de tu equipo saca una nota. El de mejor nota es tu ', h('strong', {}, 'jugador de la semana'),
          ': se lleva un galón en su carta, llega crecido a la semana siguiente (+2 de forma) y tú te llevas ', h('strong', {}, '1 sobre de regalo'), '. Un gol vale más cuanto más atrás juega quien lo marca, y un cromo modesto que destaca suma un extra.'),
        ComoSeEligeJugadorSemana()),
      Regla('trophy', 'La temporada',
        h('ul', {},
          h('li', {}, 'Quien crea la liga la empieza cuando estéis todos (mínimo 2 equipos, máximo 20).'),
          h('li', {}, 'Se juega a ida y vuelta: con 4 equipos son 6 jornadas. Si sois impares, cada jornada descansa uno.'),
          h('li', {}, 'Victoria 3 puntos, empate 1. Si hay empate a puntos, manda la diferencia de goles y luego los goles a favor.'),
          h('li', {}, 'Si entras con la temporada empezada, arrancas con los puntos del último (sale con asterisco) y juegas desde la jornada siguiente.'),
          h('li', {}, 'Además del campeón hay tres trofeos de equipo: el más goleador, la mejor defensa (menos goles encajados) y la mejor racha sin perder. No hay premios individuales tipo Pichichi o Zamora, porque las alineaciones cambian cada semana.'),
          h('li', {}, 'Al acabar, el campeón y los trofeos entran en el palmarés y quien creó la liga puede empezar otra temporada.')))),
  });
}

/** Botón «?» para la barra superior: verde y relleno para que se vea sobre los focos del fondo. */
export function BotonReglasLiga() {
  return h('button', { class: 'topbar__info', type: 'button', 'aria-label': 'Reglas de la liga', title: 'Reglas de la liga', onclick: abrirReglasLiga }, h('span', { 'aria-hidden': 'true' }, '?'));
}

/** Tarjeta para el pie de Mis ligas. */
export function TarjetaReglasLiga() {
  return h('button', { class: 'reglas-tarjeta', type: 'button', onclick: abrirReglasLiga },
    icon('info', { size: 22 }),
    h('span', {}, h('strong', {}, '¿Cómo funciona la liga?'), h('small', {}, `Una jornada cada domingo a las ${CIERRE_HORA}:00 · equipo con los cromos de la semana y hasta ${MAX_VETERANOS} anteriores`)),
    icon('chevron-right', { size: 20 }));
}
