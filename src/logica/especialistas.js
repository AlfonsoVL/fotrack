// Quién tiene cada habilidad especial (5 dic). Solo lo usa el servidor (servicio.js y album.js): con el nombre
// de ~60 futbolistas del catálogo, no debe viajar en el bundle de producción. Los efectos están en especiales.js.
// Criterio del usuario: cada futbolista lleva la habilidad que es su firma (la primera, principal) y como mucho una
// secundaria; no todos los cracks tienen. Los datos se comprobaron en fuentes el 5 dic de 2026 (ver
// db/importar/verificacion_especiales.md); las habilidades sin dato verificado van sin él.
import { EFECTOS, PESO_SECUNDARIA } from './especiales.js';

/** id del futbolista → [[efecto, nombre de la habilidad, dato?], …] (la primera es la principal). */
export const ESPECIALISTAS = {
  // ── Regate y conducción ──
  'lionel-messi': [['regate', 'Regate en espacios reducidos', 'En 2007 le marcó al Getafe un gol calcado al de Maradona a Inglaterra.'],
    ['falta', 'Golpeo de falta', 'Más de 70 goles de falta directa en su carrera: el segundo de la historia en 2026.']],
  'diego-maradona': [['regate', 'Conducción en eslalon', 'El Gol del Siglo (México 86): desde su campo, dejó atrás a cinco ingleses y al portero.']],
  ronaldinho: [['regate', 'Elástica y regate de fantasía', 'En noviembre de 2005 el Bernabéu le aplaudió de pie tras marcar dos goles con el Barça.']],
  'johan-cruyff': [['regate', 'El giro de Cruyff', 'Lo estrenó ante el sueco Jan Olsson en el Mundial de 1974 y hoy lleva su nombre.']],
  'arjen-robben': [['regate', 'Recorte hacia dentro', 'Todos sabían que iba a recortar a su zurda; aun así marcó el gol del título en la final de Champions de 2013.']],
  'vinicius-junior': [['regate', 'Uno contra uno', 'Marcó en las finales de Champions de 2022 y 2024.']],
  iniesta: [['regate', 'Conducción entre líneas'], ['decisivo', 'Gol decisivo', 'Marcó el gol de la final del Mundial 2010 en el minuto 116.']],
  'eden-hazard': [['proteccion', 'Protección de balón', 'El jugador al que más faltas le hicieron en la Premier en sus siete temporadas en el Chelsea (638).']],
  'zinedine-zidane': [['proteccion', 'Control y ruleta'], ['disparo', 'Volea', 'Su volea en la final de Champions de 2002 en Glasgow le dio la Novena al Madrid.']],
  'dennis-bergkamp': [['proteccion', 'Control orientado', 'Bajó con tres toques un pase largo de Frank de Boer y batió a Argentina en el minuto 90 del Mundial 98.']],

  // ── Velocidad ──
  henry: [['velocidad', 'Velocidad al espacio', 'Máximo goleador de la historia del Arsenal, con 228 goles.']],
  'ronaldo-nazario': [['velocidad', 'Regate a toda velocidad', 'Su gol al Compostela (1996), cruzando medio campo entre rivales, dio la vuelta al mundo.']],
  'kylian-mbappe': [['velocidad', 'Arrancada', 'Marcó un hat-trick en la final del Mundial de 2022.']],
  'gareth-bale': [['velocidad', 'Carrera en conducción', 'En la final de Copa de 2014 salió del campo para superar a Bartra y marcó el gol del título.']],
  'paco-gento': [['velocidad', 'Velocidad por banda', '«La Galerna del Cantábrico»: el primero en ganar seis Copas de Europa.']],
  torres: [['velocidad', 'Desmarque al espacio', 'Le ganó la carrera a Lahm y marcó el gol de la final de la Eurocopa 2008.']],
  'george-weah': [['velocidad', 'Carrera de área a área', 'Con el Milan, en 1996, cruzó el campo entero con el balón y marcó al Verona.']],

  // ── Visión y pase ──
  'xavi-hernandez': [['vision', 'Pase y posesión', 'Completó 127 pases ante Irlanda en la Eurocopa 2012, récord en un partido del torneo.']],
  'kevin-de-bruyne': [['vision', 'Pase al hueco', 'Dio 20 asistencias en la Premier 2019-20 e igualó el récord de Henry.']],
  'luka-modric': [['vision', 'Pase con el exterior', 'Balón de Oro 2018, el primero en diez años que no ganaron Messi ni Cristiano.']],
  'toni-kroos': [['vision', 'Precisión en el pase', 'Ganó seis Champions League.']],
  pirlo: [['vision', 'Pase largo', 'Mejor jugador de la final del Mundial 2006, que ganó Italia.'], ['falta', 'Golpeo de falta']],
  laudrup: [['vision', 'Pase sin mirar']],
  'juan-roman-riquelme': [['vision', 'La pausa']],

  // ── Llegada, disparo y definición ──
  'frank-lampard': [['llegada', 'Llegada desde segunda línea', '177 goles en la Premier, récord de un centrocampista; 41 de ellos desde fuera del área.']],
  'michael-ballack': [['llegada', 'Llegada al área']],
  'steven-gerrard': [['disparo', 'Disparo lejano'], ['liderazgo', 'Liderazgo', 'Capitaneó la remontada de Estambul 2005: de 0-3 a campeón de Europa, empezando él la reacción.']],
  'marco-van-basten': [['disparo', 'Volea', 'Su volea imposible ante la URSS decidió la final de la Eurocopa 1988.']],
  rivaldo: [['disparo', 'Chilena', 'Con una chilena en el minuto 89 ante el Valencia (2001) completó un hat-trick y metió al Barça en la Champions.']],
  ibrahimovic: [['disparo', 'Remate acrobático', 'Su chilena a Inglaterra desde unos 30 metros (2012) ganó el premio Puskás.']],
  eusebio: [['disparo', 'Potencia de disparo', 'Máximo goleador del Mundial de 1966, con 9 goles.']],
  'ferenc-puskas': [['disparo', 'Zurda', '84 goles en 85 partidos con Hungría.']],
  'alessandro-del-piero': [['disparo', 'Rosca al palo largo']],
  'gerd-muller': [['remate', 'Instinto en el área', '365 goles en 427 partidos de Bundesliga: sigue siendo el récord.']],
  'hugo-sanchez': [['remate', 'Remate a un toque', 'Marcó 38 goles en la Liga 1989-90, todos al primer toque.']],
  'robert-lewandowski': [['remate', 'Definición', 'Marcó cinco goles en nueve minutos al Wolfsburgo saliendo desde el banquillo (2015).']],
  'erling-haaland': [['remate', 'Remate en el área', 'Marcó 36 goles en la Premier 2022-23, récord de una temporada.']],
  pele: [['remate', 'Olfato de gol', 'El único futbolista con tres Mundiales ganados (1958, 1962 y 1970).']],
  villa: [['remate', 'Definición', 'Máximo goleador de la historia de la selección española, con 59 goles.']],
  'emilio-butragueno': [['remate', 'Regate en el área', 'Le marcó cuatro goles a Dinamarca en el Mundial de 1986.']],
  'raul-gonzalez': [['remate', 'Vaselina'], ['limpio', 'Juego limpio', 'Nunca vio una tarjeta roja en su carrera.']],
  'cristiano-ronaldo': [['cabeza', 'Salto y juego aéreo', 'Remató de cabeza a 2,56 m del suelo ante la Sampdoria (2019), con un salto de 71 cm.'],
    ['remate', 'Definición', 'Máximo goleador de la historia de la Champions League.']],

  // ── Balón parado ──
  'roberto-carlos': [['falta', 'Falta con efecto imposible', 'Su falta a Francia en el Torneo de 1997 salió por fuera de la barrera y se cerró hasta entrar.']],
  'david-beckham': [['centro', 'Centros', 'En la final de Champions de 1999, los dos goles del United llegaron de sus córners.'],
    ['falta', 'Golpeo de falta', 'Su falta en el minuto 93 ante Grecia (2001) clasificó a Inglaterra para el Mundial.']],
  'ronald-koeman': [['falta', 'Lanzamiento de falta', 'Su falta en la prórroga de Wembley 1992 le dio al Barça su primera Copa de Europa.'],
    ['penalti', 'Defensa goleador', 'Con 253 goles, el defensa más goleador de la historia; muchos, de penalti.']],
  'michel-platini': [['falta', 'Golpeo de falta', 'Marcó nueve goles en la Eurocopa de 1984, récord de una edición.']],
  zico: [['falta', 'Rosca a balón parado']],
  hierro: [['penalti', 'Penaltis', 'Siendo defensa, 105 goles en LaLiga y 29 con España: el quinto máximo goleador de la selección.'], ['liderazgo', 'Liderazgo']],
  'jose-luis-chilavert': [['penalti', 'Portero goleador', '62 goles oficiales siendo portero, entre penaltis y faltas.'], ['falta', 'Golpeo de falta']],

  // ── Juego aéreo y decisivos ──
  santillana: [['cabeza', 'Remate de cabeza', 'Con 1,75 m, uno de los mejores cabeceadores de la historia; marcó cuatro goles en el 12-1 a Malta.']],
  'carles-puyol': [['liderazgo', 'Liderazgo y entrega'], ['cabeza', 'Juego aéreo', 'Su cabezazo a Alemania llevó a España a la final del Mundial 2010.']],
  'sergio-ramos': [['decisivo', 'Gol en el descuento', 'Su cabezazo en el 92:48 de la final de Lisboa 2014 forzó la prórroga de la Décima.'], ['cabeza', 'Juego aéreo']],
  'sergio-aguero': [['decisivo', 'Gol en el último minuto', 'Su gol en el 93:20 ante el QPR le dio la Premier 2012 al City.']],
  'didier-drogba': [['decisivo', 'Hombre de finales', 'El único que ha marcado en cuatro finales de FA Cup; además empató la final de Múnich 2012 en el 88.'], ['cabeza', 'Juego aéreo']],

  // ── Defensa ──
  'virgil-van-dijk': [['muro', 'Anticipación', 'Nadie le regateó en toda la Premier 2018-19.']],
  'fabio-cannavaro': [['muro', 'Marcaje y anticipación', 'Balón de Oro 2006, el último defensa en ganarlo.']],
  'n-golo-kante': [['recuperador', 'Recuperación', 'En la Premier 2015-16 fue el que más entradas (175) e intercepciones (156) hizo.']],
  'claude-makelele': [['recuperador', 'Pivote defensivo', 'Su puesto acabó llamándose «el rol Makélélé».']],
  'sergio-busquets': [['recuperador', 'Lectura de juego']],
  'franz-beckenbauer': [['liderazgo', 'Líbero y líder', 'Campeón del mundo como capitán (1974) y como seleccionador (1990).']],
  'javier-zanetti': [['resistencia', 'Resistencia', '858 partidos con el Inter, récord del club.']],
  'lothar-matthaus': [['resistencia', 'Longevidad', '25 partidos en Mundiales: récord hasta que Messi lo superó en 2022.']],
  'alfredo-di-stefano': [['resistencia', 'Todocampista', 'Marcó en cinco finales seguidas de Copa de Europa (1956-1960).']],
  'gary-lineker': [['limpio', 'Juego limpio', 'En toda su carrera no vio ni una tarjeta amarilla.']],
  'philipp-lahm': [['limpio', 'Juego limpio', 'Nunca vio una tarjeta roja, ni con el Bayern ni con Alemania.']],

  // ── Porteros ──
  casillas: [['reflejos', 'Reflejos', 'Le paró con el pie el mano a mano a Robben en la final del Mundial 2010.'],
    ['parapenaltis', 'Parapenaltis', 'Paró dos penaltis a Italia en la tanda de cuartos de la Eurocopa 2008.']],
  'manuel-neuer': [['pies', 'Juego de pies', 'Ante Argelia, en el Mundial 2014, jugó como un líbero más, fuera del área.']],
  'gianluigi-buffon': [['reflejos', 'Colocación', '973 minutos seguidos sin encajar en la Serie A (2016), récord.']],
  'thibaut-courtois': [['reflejos', 'Envergadura', 'Hizo nueve paradas en la final de Champions de 2022, el máximo en una final desde que hay registros (2003-04).']],
  'petr-cech': [['parapenaltis', 'Parapenaltis', 'En la final de Múnich 2012 le paró un penalti a Robben en la prórroga y dos en la tanda.']],
  'peter-schmeichel': [['reflejos', 'Mano a mano']],
  'marc-andre-ter-stegen': [['pies', 'Juego de pies']],
  // ── Lote 3 (20 dic 2026) ──
  'paolo-maldini': [['muro', 'Anticipación', '902 partidos con el Milan, récord del club, y 8 finales de Copa de Europa.']],
  'alessandro-nesta': [['recuperador', 'Entradas al corte']],
  cafu: [['resistencia', 'Recorrido por la banda', 'Récord de Brasil con 142 partidos, 20 de ellos en Mundiales.']],
  'oliver-kahn': [['reflejos', 'Reflejos', 'Único portero elegido mejor jugador de un Mundial (Balón de Oro de 2002).']],
  'dino-zoff': [['reflejos', 'Colocación', '1.142 minutos sin encajar con Italia (1972-74), récord en selecciones.']],
  'edwin-van-der-sar': [['pies', 'Juego de pies'], ['reflejos', 'Imbatibilidad', '1.311 minutos sin encajar en la Premier 2008-09, récord.']],
  dida: [['parapenaltis', 'Parapenaltis', 'Paró tres penaltis en la tanda de la final de Champions de 2003.']],
  'lamine-yamal': [['regate', 'Regate', 'El goleador más joven de la historia de la Eurocopa (2024).']],
  pedri: [['vision', 'Visión de juego']],
  casemiro: [['recuperador', 'Recuperación']],
  'gennaro-gattuso': [['recuperador', 'Presión y recuperación']],
  'paul-scholes': [['disparo', 'Disparo lejano'], ['vision', 'Pase largo']],
  'alan-shearer': [['remate', 'Definición', '260 goles en la Premier, máximo goleador de la historia de la competición.']],
  'jean-pierre-papin': [['disparo', 'Voleas', 'Máximo goleador de la liga francesa cinco temporadas seguidas (1988-92).']],
  'pavel-nedved': [['disparo', 'Disparo con las dos piernas'], ['resistencia', 'Resistencia']],
  'roy-keane': [['liderazgo', 'Liderazgo', 'Capitán del Manchester United de 1997 a 2005.']],
  'bruno-fernandes': [['vision', 'Último pase'], ['penalti', 'Penaltis']],
  'rio-ferdinand': [['muro', 'Anticipación']],
  // ── Lote 4 (21 dic 2026) ──
  'lev-yashin': [['reflejos', 'Reflejos', 'El único portero que ha ganado el Balón de Oro (1963).']],
  'gordon-banks': [['reflejos', 'Paradas imposibles', 'Su parada al cabezazo de Pelé en el Mundial 1970.']],
  'sepp-maier': [['reflejos', 'Reflejos', 'Jugó 442 partidos seguidos de Bundesliga.']],
  'peter-shilton': [['reflejos', 'Colocación', '125 partidos con Inglaterra, récord de su selección.']],
  'samir-handanovic': [['parapenaltis', 'Parapenaltis', 'Paró seis penaltis en la Serie A 2010-11 e igualó el récord de una temporada.']],
  'yassine-bounou': [['parapenaltis', 'Parapenaltis', 'Paró dos penaltis a España en la tanda de octavos del Mundial 2022.']],
  'tim-howard': [['reflejos', 'Reflejos', 'Hizo 16 paradas ante Bélgica en el Mundial 2014, récord en un Mundial.']],
  'david-raya': [['pies', 'Juego de pies']],
  'franco-baresi': [['muro', 'Anticipación'], ['liderazgo', 'Liderazgo']],
  'bobby-moore': [['liderazgo', 'Liderazgo', 'Capitán de Inglaterra, campeona del mundo en 1966.'], ['muro', 'Anticipación']],
  'giacinto-facchetti': [['llegada', 'Lateral goleador', '59 goles en 476 partidos de liga con el Inter.']],
  'nemanja-vidic': [['cabeza', 'Juego aéreo'], ['muro', 'Anticipación']],
  'kalidou-koulibaly': [['muro', 'Anticipación']],
  'bobby-charlton': [['disparo', 'Disparo lejano']],
  'johan-neeskens': [['recuperador', 'Presión'], ['penalti', 'Penaltis']],
  'paul-breitner': [['decisivo', 'Goles en finales', 'Marcó en las finales de los Mundiales de 1974 y 1982.']],
  'federico-valverde': [['resistencia', 'Recorrido'], ['disparo', 'Disparo lejano']],
  'jude-bellingham': [['llegada', 'Llegada al área']],
  'marek-hamsik': [['llegada', 'Llegada', 'Máximo goleador de la historia del Napoli hasta 2020.']],
  'miralem-pjanic': [['falta', 'Faltas directas']],
  garrincha: [['regate', 'Regate']],
  'raymond-kopa': [['regate', 'Regate'], ['vision', 'Visión de juego']],
  'luca-toni': [['remate', 'Definición', 'Bota de Oro de 2006 con 31 goles, el primer italiano en ganarla.']],
  'antonio-di-natale': [['remate', 'Definición', 'Máximo goleador de la Serie A en 2009-10 y 2010-11.']],
  // ── Lote 5 (21 dic 2026) ──
  'yann-sommer': [['reflejos', 'Reflejos', 'Hizo 19 paradas en un partido contra el Bayern en 2022, récord de la Bundesliga.']],
  'francesco-toldo': [['parapenaltis', 'Parapenaltis', 'Paró tres penaltis a Países Bajos en la semifinal de la Eurocopa 2000.']],
  'ricardo-zamora': [['reflejos', 'Reflejos', 'El trofeo al portero menos goleado de la liga lleva su nombre.']],
  'jaap-stam': [['muro', 'Anticipación']],
  'carlos-alberto-torres': [['liderazgo', 'Liderazgo', 'Capitán del Brasil campeón del mundo en 1970.'], ['llegada', 'Subida al ataque']],
  'andreas-brehme': [['penalti', 'Penaltis', 'Marcó de penalti el gol que dio a Alemania el Mundial 1990.'], ['centro', 'Centros']],
  'elias-figueroa': [['muro', 'Anticipación']],
  'kieran-trippier': [['centro', 'Centros'], ['falta', 'Faltas']],
  'didi': [['falta', 'Folha seca', 'Inventó la «folha seca», la falta que cae de golpe.'], ['vision', 'Pase largo']],
  'gianni-rivera': [['vision', 'Último pase']],
  'michael-carrick': [['vision', 'Pase']],
  'paolo-rossi': [['remate', 'Oportunismo', 'Seis goles y máximo goleador del Mundial 1982.']],
  'sandor-kocsis': [['cabeza', 'Cabeza de Oro', 'Máximo goleador del Mundial 1954.']],
  'youssef-en-nesyri': [['cabeza', 'Salto', 'Saltó 2,78 m para su gol a Portugal en el Mundial 2022.']],
  'adriano': [['disparo', 'Disparo']],
  'edin-dzeko': [['remate', 'Remate'], ['cabeza', 'Juego aéreo']],
  'nico-williams': [['regate', 'Desborde'], ['velocidad', 'Velocidad']],
  'antonio-rudiger': [['muro', 'Anticipación']],
  // ── Lote 6 (21 dic 2026) ──
  'giorgi-mamardashvili': [['reflejos', 'Reflejos', 'Fue el portero con más paradas de la fase de grupos de la Eurocopa 2024: 20.']],
  'geronimo-rulli': [['parapenaltis', 'Tandas de penaltis', 'Paró el penalti de De Gea en la tanda de la final de la Europa League 2021.']],
  'shay-given': [['reflejos', 'Reflejos']],
  'ubaldo-fillol': [['reflejos', 'Reflejos', 'Elegido mejor portero del Mundial 1978.']],
  'rinat-dasayev': [['reflejos', 'Reflejos', 'Mejor portero del mundo de 1988 para la IFFHS.']],
  'thomas-ravelli': [['parapenaltis', 'Parapenaltis', 'Paró dos penaltis a Rumanía en la tanda de cuartos del Mundial 1994.']],
  'yerry-mina': [['cabeza', 'Juego aéreo', 'Tres goles de cabeza en el Mundial 2018.']],
  'jamie-carragher': [['muro', 'Anticipación']],
  'alessandro-costacurta': [['muro', 'Anticipación']],
  'berti-vogts': [['recuperador', 'Marcaje', 'Marcó a Cruyff en la final del Mundial 1974.']],
  'nilton-santos': [['llegada', 'Subida al ataque']],
  'gary-neville': [['centro', 'Centros']],
  'gavi': [['recuperador', 'Presión']],
  'gilberto-silva': [['recuperador', 'Recuperación']],
  'rodrigo-de-paul': [['resistencia', 'Despliegue']],
  'javier-pastore': [['vision', 'Último pase']],
  'glenn-hoddle': [['vision', 'Pase largo']],
  'falcao': [['vision', 'Visión de juego']],
  'bryan-robson': [['liderazgo', 'Liderazgo'], ['llegada', 'Llegada al área']],
  'brahim-diaz': [['regate', 'Regate en corto']],
  'hakan-sukur': [['cabeza', 'Juego aéreo']],
  'dimitar-berbatov': [['proteccion', 'Control y protección']],
  'uwe-seeler': [['remate', 'Definición']],
  'rob-rensenbrink': [['regate', 'Regate']],
};

/** Habilidades de un futbolista para enseñar: [{ efecto, nombre, dato, principal, icono, efectoNombre, texto }] o []. */
export function especialesDe(id) {
  return (ESPECIALISTAS[id] || []).map(([efecto, nombre, dato], i) => ({
    efecto, nombre, dato: dato || null, principal: i === 0,
    icono: EFECTOS[efecto].icono, efectoNombre: EFECTOS[efecto].nombre, texto: EFECTOS[efecto].texto,
  }));
}
/** Para la simulación: [[efecto, peso]] (principal 1, secundaria 0,5) o undefined. */
export function espSimulacion(id) {
  const l = ESPECIALISTAS[id];
  return l ? l.map(([efecto], i) => [efecto, i === 0 ? 1 : PESO_SECUNDARIA]) : undefined;
}
