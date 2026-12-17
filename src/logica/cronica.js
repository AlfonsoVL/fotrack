// Crónica del partido (5 dic 2026, a petición del usuario: «para que no se vean partidos iguales»).
// Antes la crónica empezaba siempre con una de tres frases («Partido muy disputado que se decidió en el tramo final»…):
// en 5.000 partidos salían 145 crónicas distintas y 778 goleadas de 3 o más se contaban como «partido muy disputado».
// Ahora se arma como la previa (previa.js): una apertura según lo que pasó (paliza, goleada, victoria clara o corta, gol
// en los últimos minutos, remontada, empate a cero, con goles o en el último suspiro), hasta dos detalles (hat-trick,
// doblete, gol tempranero, festival, portería a cero, dominio sin premio, portero héroe, la madera), las incidencias
// (expulsión, gol de falta, penalti parado, gol del suplente), la pizarra, la moral y a veces un cierre.
// Determinista por semilla, con un azar propio: no toca el sorteo del partido, así que el resultado no cambia.
import { tactica, ventajaTactica } from './manager.js';

function hash(texto) {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i += 1) { h ^= texto.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function azar(semilla) {
  let a = semilla >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const rellenar = (frase, v) => frase.replace(/\{(\w+)\}/g, (_, k) => (v[k] ?? ''));
const mayus = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t);

// ── Aperturas: {G} gana, {P} pierde, {L} local, {V} visitante, {RG}-{RP} marcador del que gana, {RL}-{RV} el del partido,
//    {D} diferencia, {GOL} autor del gol decisivo y {MIN} su minuto ──
export const APERTURA = {
  paliza: [
    '{G} pasó por encima de {P}: {M} y pudo ser alguno más.',
    'Exhibición de {G}, que le endosó un {M} a {P} sin despeinarse.',
    'Noche para olvidar de {P}. {G} le hizo {RG} goles y se marchó con la sensación de haber jugado solo.',
    'Lo de {G} fue un vendaval: {M} y un partido que estaba visto para sentencia mucho antes del final.',
    '{G} firmó un {M} de los que se recuerdan. {P} nunca encontró la manera de frenar la sangría.',
    'Paliza en toda regla: {G} goleó {M} a {P}, que acabó pidiendo la hora.',
    'Ni un respiro. {G} arrolló a {P} ({M}) en un partido sin historia.',
    'Recital de {G}, que le metió {RG} a {P} y dejó el marcador en un {M} escandaloso.',
  ],
  goleada: [
    'Goleada de {G}, que despachó a {P} por {M}.',
    '{G} no tuvo piedad: {M} a {P} y tres puntos sin sufrir.',
    'Partido cómodo para {G}, que se impuso {M} con autoridad.',
    '{G} fue muy superior y lo reflejó en el marcador: {M}.',
    'Tarde plácida para {G}. El {M} a {P} no admite discusión.',
    '{P} aguantó lo que pudo, pero {G} acabó firmando un {M} contundente.',
    'Tres goles de diferencia y ninguna duda: {G} ganó {M} a {P}.',
    'Mandó {G} de principio a fin y se llevó el partido por {M}.',
  ],
  clara: [
    '{G} ganó {M} a {P} sin pasar demasiados apuros.',
    'Victoria seria de {G}, que se impuso {M} con oficio.',
    '{G} hizo los deberes: {M} a {P} y a pensar en la siguiente.',
    'Dos goles de ventaja reflejan bien lo que fue el partido: {G} {RG}, {P} {RP}.',
    '{G} controló el encuentro y lo cerró con un {M} merecido.',
    'Sin brillar, pero sin sufrir: {G} venció {M} a {P}.',
    '{P} lo intentó, pero {G} tuvo más pegada y ganó {M}.',
    'Triunfo con autoridad de {G} ({M}) en un partido que dominó casi siempre.',
  ],
  corta: [
    '{G} ganó por la mínima ({M}) en un partido muy trabado.',
    'Un gol de {GOL} en el {MIN}\' bastó para que {G} se llevara el {M}.',
    'Victoria corta pero valiosa de {G}, que tumbó {M} a {P}.',
    'Partido de detalles que cayó del lado de {G}: {M}.',
    '{G} supo sufrir y se llevó un {M} trabajado ante {P}.',
    'Poco fútbol y mucha lucha. {G} acertó una vez más que {P} y ganó {M}.',
    '{P} vendió cara su derrota, pero {G} se impuso {M}.',
    'Tres puntos sufridos para {G}, que ganó {M} gracias al gol de {GOL}.',
  ],
  agonica: [
    '¡Final de infarto! {GOL} marcó en el {MIN}\' y le dio a {G} un {M} agónico.',
    '{G} lo ganó cuando ya nadie lo esperaba: gol de {GOL} en el {MIN}\' y {M}.',
    'Cuando el partido moría, apareció {GOL} ({MIN}\') para dar la victoria a {G}: {M}.',
    'Golpe en el último suspiro. {GOL} silenció a {P} en el {MIN}\' y {G} ganó {M}.',
    '{P} ya firmaba el punto, pero {GOL} marcó en el {MIN}\' y el partido acabó {M} para {G}.',
    'Partido de los que no se olvidan: el gol de {GOL} en el {MIN}\' decidió el {M} a favor de {G}.',
    'Hubo que esperar hasta el {MIN}\' para ver el gol decisivo de {GOL}. {G} ganó {M}.',
  ],
  remontada: [
    '¡Remontada! {G} se vio por detrás, pero le dio la vuelta y ganó {M} a {P}.',
    '{G} empezó perdiendo y acabó ganando {M}: carácter de equipo grande.',
    '{P} se adelantó, pero {G} no se rindió y remontó hasta el {M}.',
    'Le dio la vuelta al marcador {G}, que acabó ganando {M} un partido que se le había puesto cuesta arriba.',
    'Remontada de las que dan moral: {G} se vio por debajo y acabó ganando {M} a {P}.',
    '{P} acarició la victoria, pero {G} reaccionó a tiempo y se llevó el {M}.',
    'Nadie daba un duro por {G} cuando iba por detrás. Acabó ganando {M}.',
  ],
  empateCero: [
    'Empate sin goles entre {L} y {V}: mucho respeto y pocas ocasiones.',
    'Ni {L} ni {V} encontraron el camino del gol. 0-0 y reparto de puntos.',
    'Partido cerrado y sin goles. {L} y {V} se anularon y firmaron el 0-0.',
    'Las defensas ganaron la partida: 0-0 entre {L} y {V}.',
    'Pocas alegrías para la grada: {L} y {V} empataron a cero.',
    'Un 0-0 de los que se olvidan pronto. Ninguno arriesgó lo suficiente.',
    'Mucho centro del campo y poca pólvora: {L} y {V} no pasaron del 0-0.',
    'Empate a cero que sabe a poco a los dos. {L} y {V} se quedaron sin premio.',
  ],
  empate: [
    'Reparto de puntos entre {L} y {V}: {RL}-{RV} en un partido abierto.',
    '{L} y {V} empataron a {RL} en un duelo con alternativas para los dos.',
    'Ni para ti ni para mí. {L} y {V} firmaron un {RL}-{RV} justo.',
    'Partido igualado que terminó en tablas: {RL}-{RV} entre {L} y {V}.',
    'Golpe por golpe. {L} y {V} se repartieron los puntos ({RL}-{RV}).',
    'Empate a {RL} que deja un sabor agridulce a {L} y a {V}.',
    '{L} y {V} se buscaron, se encontraron y acabaron {RL}-{RV}.',
    'Ninguno quiso perder y ninguno supo ganar: {RL}-{RV} entre {L} y {V}.',
  ],
  empateAgonico: [
    '¡Empate en el último suspiro! {GOL} igualó en el {MIN}\' y dejó el {RL}-{RV} entre {L} y {V}.',
    '{E} ya tenía la victoria en el bolsillo, pero {GOL} empató en el {MIN}\': {RL}-{RV}.',
    'Cuando el partido parecía decidido, {GOL} marcó en el {MIN}\' y {L} y {V} acabaron {RL}-{RV}.',
    'Jarro de agua fría para {E}: gol de {GOL} en el {MIN}\' y empate a {RL}.',
    'Punto rescatado en el {MIN}\'. {GOL} firmó el {RL}-{RV} final cuando ya nadie lo esperaba.',
  ],
};
// Coletilla de victoria a domicilio (a veces)
const FUERA = [
  'Tres puntos que valen oro lejos de casa.',
  '{G} asaltó el campo de {P}.',
  'Victoria a domicilio de las que hacen equipo.',
  'La grada de {P} se fue a casa en silencio.',
];

// ── Detalles: {A} autor, {N} goles, {MIN} minuto, {E} equipo ──
const DETALLE = {
  hattrick: [
    '{A} se fue a casa con el balón: hat-trick.',
    'Tarde mágica de {A}, autor de {N} goles.',
    '{A} firmó un hat-trick de los que se enmarcan.',
    'El nombre propio fue {A}, con {N} goles.',
    '{A} estaba en estado de gracia y lo demostró con {N} goles.',
  ],
  doblete: [
    '{A} hizo un doblete.',
    'Dos goles de {A}, que está en racha.',
    '{A} marcó por partida doble.',
    'Doblete de {A}, el más listo del área.',
    '{A} se apuntó dos goles.',
  ],
  tempranero: [
    'El partido empezó a toda velocidad: {A} marcó en el {MIN}\'.',
    'Nada más empezar, {A} ya había hecho el primero ({MIN}\').',
    'Gol tempranero de {A} en el {MIN}\' que cambió los planes de todos.',
    'No había pasado ni un suspiro cuando {A} abrió el marcador ({MIN}\').',
  ],
  festival: [
    'Festival de goles para el espectador: {N} en total.',
    'Las defensas se tomaron el día libre: {N} goles.',
    'Partido loco, de ida y vuelta, con {N} goles.',
    'Un partido para los amantes del gol: {N} tantos.',
  ],
  ceroGana: [
    '{E} dejó su portería a cero.',
    'Atrás, {E} no concedió nada: portería a cero.',
    'La defensa de {E} fue un muro.',
    '{E} terminó sin encajar, que también cuenta.',
  ],
  dominio: [
    '{E} tuvo más el balón, pero no le sirvió de nada.',
    '{E} mereció algo más: dominó, pero no acertó.',
    'A {E} le sobró posesión y le faltó pegada.',
    '{E} chutó más que su rival, pero el fútbol es de quien acierta.',
  ],
  heroe: [
    '{A} se vistió de héroe con {N} paradas.',
    'Gran tarde de {A} bajo palos: {N} paradas.',
    '{A} sostuvo a los suyos con {N} intervenciones.',
    'Si no fue peor, fue por {A}, que hizo {N} paradas.',
  ],
  madera: [
    'La madera se alió con el rival de {E}: {N} tiros al palo.',
    '{E} se topó {N} veces con el palo.',
    'Los postes negaron a {E} hasta {N} veces.',
  ],
};

// ── Incidencias ──
const INCIDENCIA = {
  // Árbitro y público (6 dic)
  tarjetero: ['{R} no perdonó una: {N} tarjetas.', 'Tarde de tarjetas: {R} enseñó {N}.', 'Con {R} en el silbato, {N} tarjetas: el que apretaba, la veía.'],
  permisivo: ['{R} dejó jugar: {F} faltas y {NT}.', 'Árbitro de manga ancha: {R} pitó {F} faltas y {NT}.', 'Se pudo apretar sin miedo: {R} pitó {F} faltas y {NT}.'],
  empuja: ['Con la grada llena ({P} espectadores), {L} apretó hasta el final.', 'El estadio empujó en el último cuarto de hora: {P} gargantas con {L}.', '{P} espectadores llevaron en volandas a {L} en el tramo final.'],
  silencia: ['{V} silenció a {P} espectadores.', 'Ni con {P} espectadores en contra se arrugó {V}.', 'Ante {P} espectadores, {V} se llevó el partido.'],
  vacia: ['Ante una grada casi vacía, {L} no encontró empuje.', 'Con medio estadio vacío, {L} echó de menos a su gente.'],
  // Lesiones (6 dic)
  lesion: ['{A} se lesionó en el {MIN}\' y {E} tuvo que tirar del banquillo.', 'Mala suerte para {E}: {A} se retiró lesionado en el {MIN}\'.', 'La lesión de {A} ({MIN}\') obligó a {E} a gastar un cambio.'],
  lesionSin: ['{A} se lesionó en el {MIN}\' y, sin cambios, {E} acabó con uno menos.', 'Sin cambios que hacer, la lesión de {A} ({MIN}\') dejó a {E} con uno menos.'],
  // Marcaje al hombre (6 dic)
  seco: ['{M} secó a {O}: ni lo olió.', 'Marcaje de los de antes: {M} anuló a {O}.', '{O} no pudo con la sombra de {M} en todo el partido.', 'El míster de {E} acertó: {M} dejó a {O} sin rematar.'],
  escapa: ['{O} se le escapó a {M} y marcó.', 'Ni el marcaje de {M} frenó a {O}.', '{M} se pegó a {O}, pero no pudo evitar su gol.'],
  marcajeRoja: ['El marcaje a {O} le costó caro a {E}: {M} acabó expulsado.', '{M} persiguió tanto a {O} que acabó en la calle.'],
  // Plan B (6 dic): {E} pasó a {T} en el {MIN}'
  planBien: ['En el {MIN}\', {E} sacó el plan B ({T}) y le salió bien.', 'El plan B de {E} funcionó: {T} desde el {MIN}\'.', 'Desde el {MIN}\', con {T}, el partido giró a favor de {E}.'],
  planMal: ['El plan B de {E} ({T}, desde el {MIN}\') le salió caro.', 'El plan B de {E} no funcionó: con {T} desde el {MIN}\', el rival encontró premio.', 'En el {MIN}\', {E} sacó el plan B ({T}), pero el rival lo aprovechó.'],
  // La orden del capitán en directo (modo carrera): mismo número de frases que el plan B, para no mover las tiradas
  capitanBien: ['En el {MIN}\', el capitán de {E} apostó por {T} y le salió bien.', 'La orden del capitán de {E} funcionó: {T} desde el {MIN}\'.', 'Desde el {MIN}\', con {T} por orden del capitán, el partido giró a favor de {E}.'],
  capitanMal: ['La orden del capitán de {E} ({T}, desde el {MIN}\') le salió cara.', 'La orden del capitán de {E} no funcionó: con {T} desde el {MIN}\', el rival encontró premio.', 'En el {MIN}\', el capitán de {E} apostó por {T}, pero el rival lo aprovechó.'],
  capitanNada: ['El capitán de {E} mandó jugar {T} desde el {MIN}\', sin que cambiara nada.', 'Ni la orden del capitán de {E} ({T}, desde el {MIN}\') movió el marcador.', 'En el {MIN}\', el capitán de {E} pidió {T}; el marcador no se movió.'],
  planNada: ['{E} probó con {T} desde el {MIN}\', sin que cambiara nada.', 'Ni el plan B de {E} ({T}, desde el {MIN}\') movió el marcador.', '{E} sacó el plan B en el {MIN}\' ({T}); el marcador no se movió.'],
  // Cambios del míster por el marcador (6 dic): si salieron bien o mal
  arriesgoBien: ['{E} se fue arriba con {A} en el {MIN}\' y le salió bien.', 'El cambio ofensivo de {E} ({A}, en el {MIN}\') dio resultado.', '{E} lo arriesgó todo con {A} en el {MIN}\' y encontró premio.'],
  arriesgoMal: ['{E} lo arriesgó todo con {A} en el {MIN}\' y a la contra le cayó otro.', 'El cambio ofensivo de {E} en el {MIN}\' dejó huecos atrás y lo pagó.', '{E} se volcó con {A} en el {MIN}\', pero el que marcó fue el rival.'],
  arriesgoNada: ['{E} metió a {A} en el {MIN}\' para buscar el gol, sin premio.', 'Ni con {A}, que entró en el {MIN}\' para atacar, encontró {E} el gol.', '{E} se fue arriba con {A} en el {MIN}\', pero no le alcanzó.'],
  cerroBien: ['{E} cerró el partido con {A} en el {MIN}\' y ya no pasó nada.', 'Con {A} en el campo desde el {MIN}\', {E} echó el cerrojo.', 'El cambio defensivo de {E} ({A}, en el {MIN}\') hizo su trabajo.'],
  cerroMal: ['{E} quiso amarrar el resultado con {A} en el {MIN}\', pero no le salió.', 'El cambio defensivo de {E} en el {MIN}\' no sirvió: le marcaron igual.', '{E} se encerró con {A} desde el {MIN}\' y lo pagó.'],
  expulsion: [
    'La expulsión de {A} ({MOT}) en el {MIN}\' dejó a {E} con uno menos.',
    '{A} vio la roja en el {MIN}\' ({MOT}) y {E} tuvo que jugar con diez.',
    'En el {MIN}\', {A} se fue a la calle por {MOT}: {E}, con diez.',
    'Todo cambió en el {MIN}\': roja para {A} por {MOT}.',
  ],
  falta: [
    '{A} la clavó de falta directa en el {MIN}\'{X}.',
    'Golazo de falta de {A} en el {MIN}\'{X}.',
    'En el {MIN}\', {A} puso la falta donde no llegaba nadie{X}.',
    '{A} sacó la escuadra a pasear con una falta en el {MIN}\'{X}.',
  ],
  faltaEspecialista: [': es su especialidad', ', marca de la casa', ', como tantas veces'],
  penalti: [
    '{P} le paró un penalti a {A} en el {MIN}\'{X}.',
    'En el {MIN}\', {P} adivinó el penalti de {A}{X}.',
    '{A} falló un penalti en el {MIN}\': {P} se lo detuvo{X}.',
    'Penalti en el {MIN}\' y paradón de {P} a {A}{X}.',
  ],
  parapenaltis: [', como buen parapenaltis', ': no es casualidad', ', otra vez'],
  suplente: [
    '{A} salió del banquillo y marcó en el {MIN}\'.',
    'El cambio funcionó: {A} entró y marcó en el {MIN}\'.',
    'Revulsivo de lujo: {A}, recién entrado, marcó en el {MIN}\'.',
    '{A} solo necesitó unos minutos para marcar ({MIN}\').',
  ],
};

// ── Pizarra y moral ──
const SALE_MAL = {
  presion: ['quiso presionar, pero las piernas no llegaban', 'quiso apretar arriba y se quedó sin fuelle'],
  posesion: ['quiso tener el balón, pero le faltó quien lo moviera', 'quiso mandar con la pelota, pero no la supo mover'],
  autobus: ['se encerró atrás, pero la defensa hacía aguas', 'aparcó el autobús, pero se le colaban por todas partes'],
  contra: ['esperó para salir a la contra, pero arriba no había pólvora', 'esperó su momento a la contra, pero no tenía con quién correr'],
};
const PIZARRA = {
  // Juego directo (17 dic): fuera del círculo; la frase depende de su encaje (la delantera)
  directo: [
    '{E} jugó directo, buscando a sus delanteros con balones largos.',
    '{E} se saltó el centro del campo y mandó el balón arriba siempre que pudo.',
    'Pelotazo y a correr: {E} apostó por el juego directo.',
  ],
  directoBien: [
    '{E} jugó directo y arriba lo ganaba todo: sus delanteros convirtieron cada balón largo en peligro.',
    'Los balones largos de {E} encontraron siempre a alguien: con esa delantera, el juego directo era un arma.',
    '{E} mandó el balón arriba una y otra vez, y sus delanteros los peleaban todos.',
  ],
  directoMal: [
    '{E} jugó directo, pero arriba no había nadie para ganar esos balones largos.',
    'Los pelotazos de {E} morían en la defensa rival: faltaba delantera para jugar así.',
    '{E} buscó a sus delanteros con balones largos, pero no los aguantaban.',
  ],
  equilibrada: [
    '{E} salió con un planteamiento equilibrado: sin ganar ni perder la pizarra.',
    '{E} apostó por el equilibrio y la pizarra quedó en tablas.',
    'El planteamiento equilibrado de {E} no ganó ni perdió la batalla táctica.',
  ],
  iguales: [
    'Los dos salieron con {T} y se anularon.',
    'Mismo plan en los dos banquillos, {T}, y la pizarra quedó en tablas.',
    'Duelo de espejos: {T} contra {T}.',
  ],
  neutras: [
    '{TL} de {L} y {TV} de {V} se neutralizaron.',
    'En la pizarra, {TL} de {L} y {TV} de {V} se anularon.',
    'Ni {TL} de {L} ni {TV} de {V} desequilibraron.',
  ],
  gana: [
    'La pizarra la ganó {G}: {TG} desarmó {TP} de {P}{X}.',
    '{G} ganó la partida táctica: {TG} pudo con {TP}{X}.',
    'El planteamiento le salió redondo a {G}: {TG} desactivó {TP} de {P}{X}.',
    'Batalla táctica para {G}: su {TGS} se comió {TP} de {P}{X}.',
    'Desde la pizarra ya ganaba {G}: {TG} contra {TP} de {P}{X}.',
  ],
  medida: [', con un once hecho a su medida', ', con los jugadores ideales para ello', ', y con el once perfecto para hacerlo'],
  aFavorMal: [
    '{G} tenía la pizarra a favor, pero {MAL}.',
    'A {G} le favorecía la pizarra, pero {MAL}.',
  ],
};
const MORAL = {
  alta: ['{E} salió con la moral por las nubes.', '{E} llegaba en una nube y se notó.', '{E} llegaba con la confianza a tope.'],
  baja: ['{E} llegaba con la moral por los suelos.', 'A {E} le pesó la mala racha.', '{E} salió con la cabeza baja.'],
};
const CIERRE = {
  gana: ['{G} sigue sumando.', 'Tres puntos para {G} y a mirar hacia arriba.', 'A {P} le toca levantarse.', '{G} se va a dormir contento.', 'Lección aprendida para {P}.'],
  empate: ['Un punto para cada uno.', 'Todo queda abierto para la próxima.', 'Ninguno se va contento del todo.', 'Toca seguir trabajando a los dos.'],
};

/**
 * d = { local, visitante: { nombre, tactica, encaje, moral }, golesL, golesV, goles (ordenados, { minuto, equipo, autor, jugada }),
 *       hechos, estadisticas, expulsion, golFalta, faltaEspecialista, penaltiParado, parapenaltis, golSup }.
 * Devuelve el texto (sin la línea del terreno, que añade liga.js).
 */
export function cronicaPartido(d, semilla) {
  const r = azar(hash(`${semilla}|cronica`));
  const una = (lista, v) => rellenar(lista[Math.floor(r() * lista.length)], v);
  const { local, visitante, golesL, golesV, goles = [], hechos = [], estadisticas } = d;
  const lado = golesL > golesV ? 'local' : golesV > golesL ? 'visitante' : null;
  const G = lado === 'local' ? local : lado === 'visitante' ? visitante : null;
  const P = lado === 'local' ? visitante : lado === 'visitante' ? local : null;
  const diff = Math.abs(golesL - golesV);
  const v = { L: local.nombre, V: visitante.nombre, RL: golesL, RV: golesV, G: G?.nombre, P: P?.nombre,
    RG: Math.max(golesL, golesV), RP: Math.min(golesL, golesV), D: diff, M: `${golesL}-${golesV}` }; // marcador como en la cabecera: local-visitante

  // Momentos del marcador
  let perdio = false; let a = 0; let b = 0; let decisivo = null;
  for (const g of goles) {
    if (g.equipo === 'local') a += 1; else b += 1;
    if (lado && (lado === 'local' ? a < b : b < a)) perdio = true;
    // Gol decisivo: el que puso al ganador por delante para siempre
    if (lado && g.equipo === lado && (lado === 'local' ? a - b : b - a) === 1) decisivo = g;
  }
  const ultimo = goles[goles.length - 1];
  const partes = [];

  // Apertura
  let tipo;
  if (!lado) tipo = golesL === 0 ? 'empateCero' : (ultimo && ultimo.minuto >= 80 ? 'empateAgonico' : 'empate');
  else if (perdio) tipo = 'remontada';
  else if (diff === 1 && decisivo && decisivo.minuto >= 80) tipo = 'agonica';
  else tipo = diff >= 4 ? 'paliza' : diff === 3 ? 'goleada' : diff === 2 ? 'clara' : 'corta';
  if (decisivo) Object.assign(v, { GOL: decisivo.autor, MIN: decisivo.minuto });
  if (tipo === 'empateAgonico') Object.assign(v, { GOL: ultimo.autor, MIN: ultimo.minuto, E: (ultimo.equipo === 'local' ? visitante : local).nombre });
  partes.push(una(APERTURA[tipo], v));
  if (lado === 'visitante' && tipo !== 'remontada' && r() < 0.45) partes.push(una(FUERA, v));

  // Detalles (hasta dos, en orden de interés)
  const detalles = [];
  const porAutor = {};
  for (const g of goles) { const k = `${g.equipo}|${g.autor}`; porAutor[k] = (porAutor[k] || 0) + 1; }
  const [maxAutor, maxN] = Object.entries(porAutor).sort((x, y) => y[1] - x[1])[0] || [];
  const autorDe = (k) => k.split('|').slice(1).join('|');
  if (maxN >= 3) detalles.push(una(DETALLE.hattrick, { A: autorDe(maxAutor), N: maxN }));
  else if (maxN === 2 && tipo !== 'agonica') detalles.push(una(DETALLE.doblete, { A: autorDe(maxAutor) }));
  if (goles[0] && goles[0].minuto <= 5) detalles.push(una(DETALLE.tempranero, { A: goles[0].autor, MIN: goles[0].minuto }));
  if (golesL + golesV >= 6) detalles.push(una(DETALLE.festival, { N: golesL + golesV }));
  if (lado && v.RP === 0 && diff <= 2 && tipo !== 'agonica') detalles.push(una(DETALLE.ceroGana, { E: G.nombre }));
  if (lado && estadisticas) {
    const iP = lado === 'local' ? 1 : 0;
    if ((estadisticas.posesion?.[iP] ?? 0) >= 58 || (estadisticas.tiros?.[iP] ?? 0) >= (estadisticas.tiros?.[1 - iP] ?? 0) + 4) detalles.push(una(DETALLE.dominio, { E: P.nombre }));
  }
  const paradas = {};
  for (const h of hechos) if (h.tipo === 'parada' && h.portero) paradas[h.portero] = (paradas[h.portero] || 0) + 1;
  const [heroe, nParadas] = Object.entries(paradas).sort((x, y) => y[1] - x[1])[0] || [];
  if (nParadas >= 4) detalles.push(una(DETALLE.heroe, { A: heroe, N: nParadas }));
  for (const t of ['local', 'visitante']) {
    const n = hechos.filter((h) => h.tipo === 'palo' && h.equipo === t).length;
    if (n >= 2) detalles.push(una(DETALLE.madera, { E: (t === 'local' ? local : visitante).nombre, N: n }));
  }
  partes.push(...detalles.slice(0, 2));

  // Incidencias
  if (d.expulsion) {
    const e = d.expulsion;
    partes.push(una(INCIDENCIA.expulsion, { A: e.autor, MOT: e.motivo, MIN: e.minuto, E: (e.equipo === 'local' ? local : visitante).nombre }));
  }
  if (d.golFalta) {
    const x = d.faltaEspecialista ? una(INCIDENCIA.faltaEspecialista, {}) : '';
    partes.push(una(INCIDENCIA.falta, { A: d.golFalta.autor, MIN: d.golFalta.minuto, X: x }));
  }
  if (d.penaltiParado) {
    const x = d.parapenaltis ? una(INCIDENCIA.parapenaltis, {}) : '';
    partes.push(una(INCIDENCIA.penalti, { A: d.penaltiParado.autor, P: d.penaltiParado.portero, MIN: d.penaltiParado.minuto, X: x }));
  }
  // El gol del suplente, salvo que ya sea el gol del que habla la apertura
  if (d.golSup && !(v.GOL === d.golSup.autor && v.MIN === d.golSup.minuto)) partes.push(una(INCIDENCIA.suplente, { A: d.golSup.autor, MIN: d.golSup.minuto }));

  // El cambio del míster por el marcador (6 dic): el primero, si cambió el dibujo, y si salió bien o mal
  // El plan B (6 dic): el primero que se puso, si salió bien, mal o no cambió nada
  const plan = hechos.find((h) => h.tipo === 'tactica');
  if (plan) {
    const tras = (l) => goles.filter((g) => g.equipo === l && g.minuto > plan.minuto).length;
    const a2 = tras(plan.equipo); const b2 = tras(plan.equipo === 'local' ? 'visitante' : 'local');
    const pre = plan.cuando === 'capitan' ? 'capitan' : 'plan';
    partes.push(una(INCIDENCIA[pre + (a2 > b2 ? 'Bien' : b2 > a2 ? 'Mal' : 'Nada')],
      { E: (plan.equipo === 'local' ? local : visitante).nombre, T: tactica(plan.a).con, MIN: plan.minuto }));
  }
  const tactico = !plan && hechos.find((h) => h.tipo === 'cambio' && h.dibujo);
  if (tactico && !(d.golSup && d.golSup.autor === tactico.entra && partes.some((x) => x.includes(tactico.entra))) && r() < 0.7) {
    const tras = (lado2) => goles.filter((g) => g.equipo === lado2 && g.minuto > tactico.minuto).length;
    const rivalDe = tactico.equipo === 'local' ? 'visitante' : 'local';
    const ataca = tactico.motivo === 'arriesgar' || tactico.motivo === 'a por el partido';
    const clave = ataca ? (tras(tactico.equipo) ? 'arriesgoBien' : tras(rivalDe) ? 'arriesgoMal' : 'arriesgoNada') : (tras(rivalDe) ? 'cerroMal' : 'cerroBien');
    partes.push(una(INCIDENCIA[clave], { E: (tactico.equipo === 'local' ? local : visitante).nombre, A: tactico.entra, MIN: tactico.minuto }));
  }

  // Lesiones (6 dic): la primera (siempre si dejó al equipo con uno menos)
  const lesion = (d.lesiones || [])[0];
  if (lesion && (lesion.sinCambio || r() < 0.7)) {
    partes.push(una(INCIDENCIA[lesion.sinCambio ? 'lesionSin' : 'lesion'], { A: lesion.autor, MIN: lesion.minuto, E: (lesion.equipo === 'local' ? local : visitante).nombre }));
  }

  // Marcaje al hombre (6 dic): el primero que se notó (gol del marcado, marcado sin tiros o marcador expulsado)
  for (const m of d.marcajes || []) {
    const vars = { M: m.marcador, O: m.objetivo, E: (m.equipo === 'local' ? local : visitante).nombre };
    const clave = m.roja ? 'marcajeRoja' : m.goles ? 'escapa' : m.tiros <= 1 ? 'seco' : null;
    if (clave && !partes.some((x) => x.includes(m.objetivo) && x.includes(m.marcador)) && r() < 0.75) { partes.push(una(INCIDENCIA[clave], vars)); break; }
  }

  // Árbitro y público (6 dic): solo si se notaron
  const nTarjetas = hechos.filter((h) => h.tipo === 'amarilla' || h.tipo === 'roja').length;
  const nFaltas = (estadisticas?.faltas?.[0] || 0) + (estadisticas?.faltas?.[1] || 0);
  if (d.arbitro?.estilo === 'tarjetero' && nTarjetas >= 6 && r() < 0.7) partes.push(una(INCIDENCIA.tarjetero, { R: d.arbitro.nombre, N: nTarjetas }));
  else if (d.arbitro?.estilo === 'permisivo' && nTarjetas <= 2 && nFaltas >= 16 && r() < 0.7) {
    partes.push(una(INCIDENCIA.permisivo, { R: d.arbitro.nombre, F: nFaltas, NT: nTarjetas === 0 ? 'ninguna tarjeta' : nTarjetas === 1 ? 'una sola tarjeta' : `solo ${nTarjetas} tarjetas` }));
  }
  if (d.publico && r() < 0.7) {
    const P = String(d.publico.total).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const tarde = lado === 'local' && ((decisivo && decisivo.minuto >= 76) || tipo === 'remontada' || goles.some((g) => g.equipo === 'local' && g.minuto >= 76));
    if (d.publico.ocupacion >= 0.9 && tarde) partes.push(una(INCIDENCIA.empuja, { ...v, P }));
    else if (d.publico.ocupacion >= 0.85 && lado === 'visitante') partes.push(una(INCIDENCIA.silencia, { ...v, P }));
    else if (d.publico.ocupacion <= 0.25 && lado !== 'local') partes.push(una(INCIDENCIA.vacia, { ...v, P }));
  }

  // Pizarra y moral
  partes.push(...lineaPizarra(local, visitante, una, r));
  for (const e of [local, visitante]) {
    if (e.moral == null) continue;
    if (e.moral >= 80) partes.push(una(MORAL.alta, { E: e.nombre }));
    else if (e.moral <= 20) partes.push(una(MORAL.baja, { E: e.nombre }));
  }
  // Cierre, a veces
  if (partes.length < 5 && r() < 0.35) partes.push(una(lado ? CIERRE.gana : CIERRE.empate, v));
  return partes.filter(Boolean).map((t) => mayus(t.trim())).join(' ');
}

function lineaPizarra(local, visitante, una, r) {
  if (!local.tactica && !visitante.tactica) return [];
  const tl = tactica(local.tactica); const tv = tactica(visitante.tactica);
  const ve = ventajaTactica(tl.id, tv.id);
  const mal = (e) => { const l = SALE_MAL[tactica(e.tactica).id]; return l ? l[Math.floor(r() * l.length)] : null; };
  const out = [];
  const dir = tl.id === 'directo' && tv.id !== 'directo' ? local : tv.id === 'directo' && tl.id !== 'directo' ? visitante : null;
  if (dir) {
    const enc = dir.encaje ?? 50;
    out.push(una(enc >= 65 ? PIZARRA.directoBien : enc < 40 ? PIZARRA.directoMal : PIZARRA.directo, { E: dir.nombre }));
  } else if (ve === 0) {
    const eq = tl.id === 'equilibrada' ? local : tv.id === 'equilibrada' ? visitante : null;
    if (eq && tl.id !== tv.id) out.push(una(PIZARRA.equilibrada, { E: eq.nombre }));
    else if (tl.id === tv.id) out.push(una(PIZARRA.iguales, { T: tl.con }));
    else out.push(una(PIZARRA.neutras, { TL: tl.con, TV: tv.con, L: local.nombre, V: visitante.nombre }));
  } else {
    const [g, p] = ve > 0 ? [local, visitante] : [visitante, local];
    const tg = tactica(g.tactica); const tp = tactica(p.tactica);
    if ((g.encaje ?? 50) < 40 && mal(g)) out.push(una(PIZARRA.aFavorMal, { G: g.nombre, MAL: mal(g) }));
    else {
      const x = (g.encaje ?? 50) >= 80 ? una(PIZARRA.medida, {}) : '';
      out.push(una(PIZARRA.gana, { G: g.nombre, P: p.nombre, TG: tg.con, TGS: tg.con.replace(/^(el|la) /, ''), TP: tp.con, X: x }));
    }
  }
  for (const e of [local, visitante]) {
    const ganador = ve !== 0 && e === (ve > 0 ? local : visitante);
    const m = e.encaje != null && e.encaje < 40 && !ganador ? mal(e) : null;
    if (m) out.push(`${e.nombre} ${m}.`);
  }
  return out;
}
