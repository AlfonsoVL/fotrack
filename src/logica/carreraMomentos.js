// Modo carrera, fase 3 (7 dic, decidido con el usuario): decisiones antes y durante el partido, bajas y forma.
// - Antes (hasta la hora de cierre): estilo de juego (la opción que se usa si no contestas un momento), energía del
//   partido y entrenamiento de la semana; el capitán, además, lanzador y plan B (en el plan del club).
// - Durante: 2 momentos clave por jugador (uno por parte) que se pueden contestar desde que la jornada es la próxima
//   y hasta su minuto en el directo; si no, decide el estilo. El capitán da órdenes en el descanso y en el 75'.
// - Bajas: roja, lesión o 5.ª amarilla (10.ª, 15.ª…) → se pierde el partido siguiente (uno solo, aunque coincidan).
// Funciones puras: las usan el servidor, la demo y la pantalla.

import { hash } from './carreraLiga.js';
import { MOMENTOS_DEFENSIVOS } from './notas.js';

export const MOMENTOS_POR_JUGADOR = 2;
export const MINUTOS_PARTE = [[8, 42], [52, 88]];
export const ORDENES = [{ tramo: 3, minuto: 45, nombre: 'Descanso' }, { tramo: 5, minuto: 75, nombre: 'Minuto 75' }];
export const CICLO_AMARILLAS = 5;

export const ENERGIAS = [
  { id: 'dosificar', nombre: 'Dosificar', texto: 'Rindes 1 menos, pero te cansas menos al final, haces menos faltas y casi no te lesionas.', media: -1, riesgo: 0.6 },
  { id: 'normal', nombre: 'Normal', texto: 'Lo de siempre.', media: 0, riesgo: 1 },
  { id: 'tope', nombre: 'A tope', texto: 'Rindes 2 más, pero te cansas antes, haces más faltas (más tarjetas) y te lesionas con más facilidad.', media: 2, riesgo: 1.6 },
];
export const ENTRENAMIENTOS = [
  { id: 'suave', nombre: 'Suave', texto: 'Llegas fresco: forma −1, pero menos riesgo de lesión.', forma: -1, riesgo: 0.7 },
  { id: 'normal', nombre: 'Normal', texto: 'Forma según la semana.', forma: 0, riesgo: 1 },
  { id: 'fuerte', nombre: 'Forzar', texto: 'Forma +2, pero más riesgo de lesión.', forma: 2, riesgo: 1.5 },
];
export const energiaDe = (id) => ENERGIAS.find((e) => e.id === id) || ENERGIAS[1];
export const entrenamientoDe = (id) => ENTRENAMIENTOS.find((e) => e.id === id) || ENTRENAMIENTOS[1];

// Tipos de momento por demarcación. `p`: probabilidades base de cada resultado con nivel igualado (d = 0) y lo que
// mueve cada una el nivel del jugador frente al rival (d de −1 a 1). Lo que no suma va a `resto`.
// `asistencia`: si acaba en gol lo marca un compañero ({c} en la frase); con `con: 'DEL'`, un delantero. `remata`: los
// atributos de ese compañero que cuentan también en la jugada (el centro, su cabeza; el balón largo, su velocidad y su
// regate). `contra`: si sale mal queda expuesto y lo tapa el mediocentro defensivo ({cubre}).
export const TIPOS = {
  remate: {
    nombre: 'Mano a mano', texto: 'Te quedas solo delante del portero.', atributo: 'tiro', icono: 'goal',
    opciones: [
      { id: 'ajustar', nombre: 'Ajustar al palo', texto: 'Seguro: el portero llega a muchas.', p: { gol: [0.3, 0.1], parada: [0.42, 0] }, resto: 'fuera' },
      { id: 'picar', nombre: 'Picarla', texto: 'Con clase: o golazo o se va fuera.', p: { gol: [0.32, 0.12], parada: [0.15, 0] }, resto: 'fuera' },
      { id: 'regatear', nombre: 'Regatear al portero', texto: 'Arriesgado: si sale, a puerta vacía.', p: { gol: [0.32, 0.14], fuera: [0.1, 0] }, resto: 'nada', atributo: ['regate', 'velocidad'] },
    ],
  },
  pase: {
    nombre: 'Pase decisivo', texto: 'Recibes entre líneas con espacio.', atributo: 'pase', icono: 'share-2',
    opciones: [
      { id: 'filtrado', nombre: 'Pase filtrado', texto: 'Al hueco: puede dejar solo a un compañero… o regalar la contra.', p: { gol: [0.24, 0.1], gol_rival: [0.07, -0.03] }, resto: 'nada', asistencia: true, atributo: 'vision' },
      { id: 'asegurar', nombre: 'Asegurar', texto: 'Pase al pie: casi nunca sale mal, casi nunca es gol.', p: { gol: [0.1, 0.05] }, resto: 'nada', asistencia: true },
      { id: 'lejano', nombre: 'Chutar desde lejos', texto: 'Si la enganchas…', p: { gol: [0.15, 0.08], parada: [0.4, 0] }, resto: 'fuera', atributo: 'tiro' },
    ],
  },
  banda: {
    nombre: 'Uno contra uno en banda', texto: 'Te encaras con tu lateral.', atributo: ['regate', 'velocidad'], icono: 'move-right',
    opciones: [
      { id: 'regatear', nombre: 'Regatear y tirar', texto: 'Te la juegas tú.', p: { gol: [0.18, 0.1], fuera: [0.18, 0] }, resto: 'nada' },
      { id: 'centrar', nombre: 'Centrar', texto: 'Al área, a ver quién remata.', p: { gol: [0.18, 0.08], parada: [0.25, 0] }, resto: 'nada', asistencia: true, con: 'DEL', atributo: 'pase', remata: ['cabeza'] },
      { id: 'atras', nombre: 'Pase atrás', texto: 'Para el que llega: menos goles, nunca pierdes el balón.', p: { gol: [0.14, 0.05] }, resto: 'nada', asistencia: true, atributo: 'pase' },
    ],
  },
  corte: {
    nombre: 'El rival se va solo', texto: 'Un delantero rival te encara.', atributo: 'entrada', icono: 'shield',
    opciones: [
      { id: 'temporizar', nombre: 'Temporizar', texto: 'Aguantas sin tirarte: te puede ganar, pero sin tarjeta.', p: { nada: [0.76, 0.1] }, resto: 'gol_rival', atributo: 'colocacion' },
      { id: 'entrada', nombre: 'Entrada al balón', texto: 'Si llegas, robo limpio; si no, amarilla o gol.', p: { nada: [0.62, 0.15], amarilla: [0.16, 0] }, resto: 'gol_rival' },
      { id: 'tactica', nombre: 'Falta táctica', texto: 'Cortas seguro… y te llevas la amarilla.', p: { amarilla: [0.9, 0], nada: [0.06, 0] }, resto: 'gol_rival' },
    ],
  },
  salida: {
    nombre: 'Mano a mano en contra', texto: 'Un delantero se planta solo ante ti.', atributo: 'porteria', icono: 'hand',
    opciones: [
      { id: 'aguantar', nombre: 'Aguantar en la línea', texto: 'Esperas su tiro: reflejos.', p: { atajada: [0.72, 0.12] }, resto: 'gol_rival' },
      { id: 'salir', nombre: 'Salir a sus pies', texto: 'Le tapas el ángulo: o se la quitas o te regatea.', p: { atajada: [0.7, 0.18] }, resto: 'gol_rival' },
      { id: 'achicar', nombre: 'Achicar y abrirte', texto: 'Le obligas a decidir rápido.', p: { atajada: [0.74, 0.1] }, resto: 'gol_rival' },
    ],
  },
  // ── Más situaciones por posición (25 dic, a petición del usuario) ──
  aereo: {
    nombre: 'Centro al área', texto: 'Cuelgan un balón en tu área pequeña.', atributo: 'porteria', icono: 'hand',
    opciones: [
      { id: 'atajar', nombre: 'Salir a atajarla', texto: 'Si llegas, se acabó el peligro; si no, portería vacía.', p: { atajada: [0.71, 0.16] }, resto: 'gol_rival' },
      { id: 'punos', nombre: 'Despejar de puños', texto: 'Menos bonito y más seguro entre tanta gente: cuenta el físico.', p: { nada: [0.73, 0.12] }, resto: 'gol_rival', atributo: ['porteria', 'fisico'] },
      { id: 'quedarse', nombre: 'Quedarte bajo palos', texto: 'Esperas el remate bien colocado.', p: { atajada: [0.73, 0.1] }, resto: 'gol_rival', atributo: ['porteria', 'colocacion'] },
    ],
  },
  saque: {
    nombre: 'Saque rápido', texto: 'Tienes el balón en las manos y el rival está descolocado.', atributo: 'pase', icono: 'move-horizontal',
    opciones: [
      { id: 'largo', nombre: 'En largo', texto: 'Si es rápido, puede plantarse solo.', p: { gol: [0.09, 0.05], parada: [0.2, 0] }, resto: 'nada', asistencia: true, con: 'DEL', remata: ['velocidad'] },
      { id: 'corto', nombre: 'En corto', texto: 'Salís jugando desde atrás… con algo de riesgo.', p: { gol: [0.07, 0.04], gol_rival: [0.02, -0.02] }, resto: 'nada', asistencia: true },
      { id: 'calmar', nombre: 'Calmar el juego', texto: 'Ni frío ni calor: el equipo respira.', p: {}, resto: 'nada' },
    ],
  },
  corner: {
    nombre: 'Córner a favor', texto: 'Vais a sacar un córner. Si subes, el mediocentro defensivo se queda cubriendo.', atributo: 'cabeza', icono: 'corner-up-right',
    opciones: [
      { id: 'primero', nombre: 'Subir al primer palo', texto: 'Te adelantas a todos: cabeza y velocidad.', p: { gol: [0.17, 0.09], parada: [0.2, 0], gol_rival: [0.05, 0] }, resto: 'fuera', atributo: ['cabeza', 'velocidad'], contra: true },
      { id: 'segundo', nombre: 'Subir al segundo palo', texto: 'Esperas el balón pasado: cabeza.', p: { gol: [0.17, 0.09], parada: [0.14, 0], gol_rival: [0.05, 0] }, resto: 'fuera', contra: true },
      { id: 'bloquear', nombre: 'Subir a bloquear', texto: 'Le quitas la marca a un compañero para que remate solo: físico.', p: { gol: [0.16, 0.07], gol_rival: [0.05, 0] }, resto: 'nada', asistencia: true, con: 'DEL', atributo: 'fisico', contra: true },
      { id: 'atras', nombre: 'Quedarte atrás', texto: 'No hay gol tuyo, pero tampoco susto: ayudas a frenar la contra.', p: {}, resto: 'nada', atributo: 'colocacion' },
    ],
  },
  iniciar: {
    nombre: 'Sacar el balón', texto: 'Tienes el balón atrás y levantas la cabeza.', atributo: 'pase', icono: 'route',
    opciones: [
      { id: 'jugada', nombre: 'Sacarla jugada', texto: 'Rompes líneas con el balón. Si la pierdes, contra.', p: { gol: [0.12, 0.06], gol_rival: [0.04, -0.03] }, resto: 'nada', asistencia: true, atributo: ['pase', 'regate'] },
      { id: 'largo', nombre: 'Largo al delantero', texto: 'Tu pase y, sobre todo, la velocidad y el regate de tu delantero.', p: { gol: [0.11, 0.09], parada: [0.18, 0] }, resto: 'nada', asistencia: true, con: 'DEL', remata: ['velocidad', 'regate'] },
      { id: 'banda', nombre: 'Abrir a la banda', texto: 'El pase fácil: nunca la pierdes.', p: { gol: [0.06, 0.03] }, resto: 'nada', asistencia: true },
    ],
  },
  cobertura: {
    nombre: 'Cubrir al central', texto: 'Córner vuestro, lo despejan y salen a la contra. El central había subido: el último eres tú.', atributo: 'colocacion', icono: 'shield',
    opciones: [
      { id: 'aguantar', nombre: 'Esperar ayuda', texto: 'Retrocedes sin tirarte hasta que vuelvan los tuyos.', p: { nada: [0.76, 0.1] }, resto: 'gol_rival' },
      { id: 'anticipar', nombre: 'Anticiparte', texto: 'Sales al corte: o la robas o se va solo.', p: { nada: [0.74, 0.16] }, resto: 'gol_rival', atributo: ['entrada', 'velocidad'] },
      { id: 'tactica', nombre: 'Falta táctica', texto: 'Cortas la contra… y te llevas la amarilla.', p: { amarilla: [0.9, 0], nada: [0.06, 0] }, resto: 'gol_rival', atributo: 'entrada' },
    ],
  },
  robo: {
    nombre: 'Robo en el medio', texto: 'Acabas de robarla y el rival está abierto.', atributo: 'vision', icono: 'magnet',
    opciones: [
      { id: 'lanzar', nombre: 'Lanzar la contra', texto: 'Pase al espacio: cuenta también la velocidad del que corre.', p: { gol: [0.15, 0.08], gol_rival: [0.03, -0.02] }, resto: 'nada', asistencia: true, con: 'DEL', remata: ['velocidad'] },
      { id: 'conducir', nombre: 'Conducir', texto: 'Te la llevas tú con potencia y pruebas.', p: { gol: [0.12, 0.07], parada: [0.25, 0] }, resto: 'fuera', atributo: ['fisico', 'tiro'] },
      { id: 'asegurar', nombre: 'Asegurar', texto: 'Pase al pie y a empezar de nuevo.', p: { gol: [0.08, 0.04] }, resto: 'nada', asistencia: true, atributo: 'pase' },
    ],
  },
  marca: {
    nombre: 'Te encara el extremo', texto: 'El extremo rival viene a por ti con el balón.', atributo: 'colocacion', icono: 'shield',
    opciones: [
      { id: 'aguantar', nombre: 'Aguantarle', texto: 'No te tiras: esperas a que se equivoque.', p: { nada: [0.77, 0.1] }, resto: 'gol_rival' },
      { id: 'entrar', nombre: 'Meter el pie', texto: 'Si llegas, robo limpio; si no, amarilla o peligro.', p: { nada: [0.62, 0.15], amarilla: [0.16, 0] }, resto: 'gol_rival', atributo: 'entrada' },
      { id: 'fuera', nombre: 'Llevarle hacia fuera', texto: 'Le cierras por dentro y le corres hasta la línea.', p: { nada: [0.76, 0.14] }, resto: 'gol_rival', atributo: 'velocidad' },
    ],
  },
  doblar: {
    nombre: 'Doblar al extremo', texto: 'Tu extremo tiene el balón y hay sitio por fuera.', atributo: ['velocidad', 'pase'], icono: 'corner-up-right',
    opciones: [
      { id: 'centrar', nombre: 'Doblar y centrar', texto: 'Llegas a la línea y la pones: cuenta la cabeza del que remata. Dejas tu espalda libre.', p: { gol: [0.2, 0.09], parada: [0.22, 0], gol_rival: [0.03, 0] }, resto: 'nada', asistencia: true, con: 'DEL', remata: ['cabeza'], contra: true },
      { id: 'atras', nombre: 'Doblar y pase atrás', texto: 'Para el que llega de cara.', p: { gol: [0.16, 0.06], gol_rival: [0.02, 0] }, resto: 'nada', asistencia: true, contra: true },
      { id: 'dentro', nombre: 'Meterte y tirar', texto: 'Te cuelas por dentro y pruebas tú.', p: { gol: [0.14, 0.09], parada: [0.33, 0] }, resto: 'fuera', atributo: ['velocidad', 'tiro'] },
    ],
  },
  llegada: {
    nombre: 'Llegada desde atrás', texto: 'El balón queda suelto en la frontal y llegas de cara.', atributo: 'tiro', icono: 'target',
    opciones: [
      { id: 'primeras', nombre: 'De primeras', texto: 'Sin pensarlo: o golazo o a la grada.', p: { gol: [0.2, 0.11], parada: [0.25, 0] }, resto: 'fuera' },
      { id: 'controlar', nombre: 'Controlar y tirar', texto: 'Te haces el hueco con un regate.', p: { gol: [0.18, 0.1], parada: [0.32, 0] }, resto: 'nada', atributo: ['regate', 'tiro'] },
      { id: 'dejar', nombre: 'Dejarla pasar', texto: 'Has visto que detrás viene otro solo.', p: { gol: [0.18, 0.08] }, resto: 'nada', asistencia: true, atributo: 'vision' },
    ],
  },
  falta: {
    nombre: 'Falta en la frontal', texto: 'Falta al borde del área y pides el balón.', atributo: 'tiro', icono: 'brick-wall',
    opciones: [
      { id: 'barrera', nombre: 'Sobre la barrera', texto: 'A la escuadra, si baja a tiempo.', p: { gol: [0.17, 0.1], parada: [0.25, 0] }, resto: 'fuera' },
      { id: 'portero', nombre: 'Al palo del portero', texto: 'Fuerte y con sorpresa: cuesta que se vaya fuera.', p: { gol: [0.16, 0.08], parada: [0.55, 0] }, resto: 'fuera' },
      { id: 'corto', nombre: 'En corto', texto: 'Jugada ensayada: el pase tiene que ser perfecto.', p: { gol: [0.16, 0.08] }, resto: 'nada', asistencia: true, atributo: ['pase', 'vision'] },
    ],
  },
  espacio: {
    nombre: 'Contra con espacio', texto: 'Sales lanzado por tu banda con medio campo por delante.', atributo: 'velocidad', icono: 'wind',
    opciones: [
      { id: 'correr', nombre: 'Correr hasta el área', texto: 'A ver quién te coge.', p: { gol: [0.2, 0.11], parada: [0.3, 0] }, resto: 'nada' },
      { id: 'dentro', nombre: 'Meterte y tirar', texto: 'Recortas hacia dentro y buscas el palo largo.', p: { gol: [0.19, 0.1], parada: [0.32, 0] }, resto: 'fuera', atributo: 'tiro' },
      { id: 'segundo', nombre: 'Pase al segundo palo', texto: 'Para el delantero que llega a empujarla.', p: { gol: [0.19, 0.08] }, resto: 'nada', asistencia: true, con: 'DEL', atributo: 'pase', remata: ['velocidad'] },
    ],
  },
  area: {
    nombre: 'Centro al área', texto: 'Te llega un buen centro entre los centrales.', atributo: 'cabeza', icono: 'goal',
    opciones: [
      { id: 'cabezazo', nombre: 'Cabezazo', texto: 'Ganas la posición y la picas abajo.', p: { gol: [0.27, 0.12], parada: [0.32, 0] }, resto: 'fuera' },
      { id: 'volea', nombre: 'Volea', texto: 'Espectacular… si le das bien.', p: { gol: [0.26, 0.14], parada: [0.15, 0] }, resto: 'fuera', atributo: 'tiro' },
      { id: 'cara', nombre: 'Dejarla de cara', texto: 'La bajas para el que llega.', p: { gol: [0.24, 0.08] }, resto: 'nada', asistencia: true, atributo: ['cabeza', 'vision'] },
    ],
  },
  espaldas: {
    nombre: 'De espaldas con el central', texto: 'Recibes de espaldas con el central encima.', atributo: 'fisico', icono: 'rotate-ccw',
    opciones: [
      { id: 'girar', nombre: 'Girarte y tirar', texto: 'Media vuelta: si le ganas, te quedas solo.', p: { gol: [0.24, 0.13], parada: [0.2, 0] }, resto: 'nada', atributo: ['regate', 'tiro'] },
      { id: 'aguantar', nombre: 'Aguantar y descargar', texto: 'Cuerpo y pase para el que viene.', p: { gol: [0.22, 0.09] }, resto: 'nada', asistencia: true },
      { id: 'falta', nombre: 'Buscar la falta', texto: 'Metes el cuerpo y que pite: la tira un compañero.', p: { gol: [0.2, 0.07], parada: [0.3, 0] }, resto: 'nada', asistencia: true, atributo: ['fisico', 'velocidad'] },
    ],
  },
};
// Situaciones de cada demarcación (25 dic): se van alternando (`tipoRotado`). La primera es la de siempre: vale para
// las decisiones y estilos guardados antes.
export const TIPOS_DE = {
  POR: ['salida', 'aereo', 'saque'], DFC: ['corte', 'corner', 'iniciar'], LAT: ['banda', 'marca', 'doblar'], MCD: ['corte', 'robo', 'cobertura'],
  MC: ['pase', 'llegada'], MCO: ['pase', 'falta'], EXT: ['banda', 'espacio'], DC: ['remate', 'area', 'espaldas'],
};
export const tiposDe = (posicion) => TIPOS_DE[posicion] || TIPOS_DE.MC;
/**
 * Qué situación toca en esa parte de esa jornada: las de la posición van en rueda, así que las dos partes de un partido
 * nunca repiten y de un partido a otro cambian. El orden de la rueda es distinto para cada jugador.
 */
export function tipoRotado(semilla, numero, ref, posicion, parte) {
  const lista = [...tiposDe(posicion)].sort((a, b) => hash(`${semilla}|rueda|${ref}|${a}`) - hash(`${semilla}|rueda|${ref}|${b}`));
  const n = lista.length; const k = 2 * (numero - 1);
  return lista[(k + (n % 2 ? 0 : Math.floor(k / n)) + parte) % n];
}
/**
 * Estilo (qué se hace si no contestas): uno por situación. En la base va en el texto de siempre, «remate:picar|area:volea»;
 * los guardados antes del 25 dic son solo la opción («picar») y valen para la primera situación de la posición.
 */
export function estiloDe(guardado, tipo, posicion) {
  const ops = TIPOS[tipo].opciones; const txt = String(guardado || '');
  const id = txt.includes(':') ? txt.split('|').map((x) => x.split(':')).find(([t]) => t === tipo)?.[1] : tiposDe(posicion)[0] === tipo ? txt : null;
  return ops.some((o) => o.id === id) ? id : ops[0].id;
}
export const estilosDe = (guardado, posicion) => Object.fromEntries(tiposDe(posicion).map((t) => [t, estiloDe(guardado, t, posicion)]));
/** El texto que se guarda al cambiar el estilo de una situación (null si no es de su posición o no existe la opción). */
export function conEstilo(guardado, posicion, tipo, opcion) {
  if (!tiposDe(posicion).includes(tipo) || !opcionValida(tipo, opcion)) return null;
  return Object.entries({ ...estilosDe(guardado, posicion), [tipo]: opcion }).map(([t, o]) => `${t}:${o}`).join('|');
}
export const opcionValida = (tipo, opcion) => (TIPOS[tipo]?.opciones.some((o) => o.id === opcion) ? opcion : null);

/**
 * Los momentos de una jornada para el club: 2 por jugador (todos los de la plantilla: si no juega, no cuentan),
 * repartidos en cada parte para que no coincidan. → [{ id, ref, posicion, parte, minuto, tipo, tras? }]
 * Si a un central le toca el córner, en esa parte un mediocentro defensivo le cubre: su momento es «Cubrir al central»,
 * uno o dos minutos después, y lleva en `tras` el id del córner (25 dic, idea del usuario).
 */
export function momentosJornada(semilla, numero, humanos) {
  const out = [];
  const cubren = new Set(); // cada mediocentro defensivo cubre como mucho una vez por partido
  const rota = (x, parte) => tipoRotado(semilla, numero, x.ref, x.posicion, parte);
  const pareja = [new Map(), new Map()]; // por parte: ref del mediocentro → ref del central que sube
  [0, 1].forEach((parte) => {
    for (const c of humanos.filter((x) => x.posicion === 'DFC' && rota(x, parte) === 'corner')) {
      const m = humanos.filter((x) => x.posicion === 'MCD' && !cubren.has(x.ref)).sort((a, b) => hash(`${semilla}|${numero}|cubre|${a.ref}`) - hash(`${semilla}|${numero}|cubre|${b.ref}`))[0];
      if (m) { cubren.add(m.ref); pareja[parte].set(m.ref, c.ref); }
    }
  });
  const tipoDeParte = (x, parte) => {
    if (pareja[parte].has(x.ref)) return 'cobertura';
    const t = rota(x, parte);
    if (!cubren.has(x.ref)) return t;
    // Ya cubre en la otra parte: aquí, otra cosa
    return t !== 'cobertura' ? t : tiposDe(x.posicion).filter((y) => y !== 'cobertura')[numero % 2];
  };
  [0, 1].forEach((parte) => {
    const [desde, hasta] = MINUTOS_PARTE[parte];
    const orden = [...humanos].sort((a, b) => hash(`${semilla}|${numero}|${parte}|${a.ref}`) - hash(`${semilla}|${numero}|${parte}|${b.ref}`));
    // El que cubre va justo detrás de su central
    for (const [mcd, dfc] of pareja[parte]) {
      const [x] = orden.splice(orden.findIndex((y) => y.ref === mcd), 1);
      orden.splice(orden.findIndex((y) => y.ref === dfc) + 1, 0, x);
    }
    const minutos = new Map();
    const paso = (hasta - desde) / Math.max(1, orden.length);
    orden.forEach((x, i) => {
      let minuto = Math.min(hasta, desde + Math.floor(paso * i + (hash(`${semilla}|${numero}|${x.ref}|m${parte}`) % Math.max(1, Math.floor(paso)))));
      const central = pareja[parte].get(x.ref);
      if (central) minuto = Math.min(minuto, minutos.get(central) + 2);
      minutos.set(x.ref, minuto);
      out.push({ id: `${numero}-${x.ref}-${parte + 1}`, ref: x.ref, posicion: x.posicion, parte: parte + 1, minuto, tipo: tipoDeParte(x, parte),
        ...(central ? { tras: `${numero}-${central}-${parte + 1}` } : {}) });
    });
  });
  return out.sort((a, b) => a.minuto - b.minuto);
}

/**
 * Momentos extra (15 dic, a petición del usuario: «para darle aliciente a los que están conectados, pero si hay muchos
 * conectados no, para no romper el flujo»). En el descanso del directo se mira quién de la plantilla está mirando el
 * partido: con pocos conectados, algunos de ellos reciben un 3.er momento en la segunda parte. Los que no están no
 * pierden nada (siguen con sus 2). Cuántos, según los conectados: 1 → 1, 2 → 2, 3 → 3, 4 → 2, 5 → 1, 6 o más → 0.
 * Se decide una sola vez y se guarda con el partido; los extras usan la misma escala que los demás momentos y no
 * cambian lo que el motor quita por ellos, así que la primera parte no cambia y el marcador apenas se mueve.
 */
export const EXTRA = { decide: 45, desde: 55, hasta: 86, margen: 6, separa: 3, maximo: 3, hastaConectados: 5 };
export const extrasPorConectados = (n) => Math.max(0, Math.min(n, EXTRA.maximo, EXTRA.hastaConectados + 1 - n));
/** `conectados`: [{ ref, tipo | posicion }] de los que miran y juegan; `minuto`: el del directo al decidirlo. */
export function momentosExtra(semilla, numero, momentos, conectados, minuto = EXTRA.decide) {
  const n = extrasPorConectados(conectados.length);
  const elegidos = [...conectados].sort((a, b) => hash(`${semilla}|${numero}|x|${a.ref}`) - hash(`${semilla}|${numero}|x|${b.ref}`)).slice(0, n);
  const ocupados = momentos.map((m) => m.minuto);
  const out = [];
  for (const x of elegidos) {
    // Lejos de los demás momentos si se puede (3 minutos); con la plantilla llena, más cerca, nunca en el mismo minuto
    let libres = [];
    for (let sep = EXTRA.separa; sep >= 1 && !libres.length; sep -= 1) {
      for (let m = Math.max(EXTRA.desde, minuto + EXTRA.margen); m <= EXTRA.hasta; m += 1) if (ocupados.every((o) => Math.abs(o - m) >= sep)) libres.push(m);
    }
    if (!libres.length) break;
    const min = libres[hash(`${semilla}|${numero}|${x.ref}|xm`) % libres.length];
    ocupados.push(min);
    out.push({ id: `${numero}-${x.ref}-x`, ref: x.ref, parte: 2, minuto: min, ...(x.posicion ? { posicion: x.posicion } : {}), tipo: x.tipo || tiposDe(x.posicion)[0], extra: true });
  }
  return out.sort((a, b) => a.minuto - b.minuto);
}
/** Situación del momento extra: una de su posición que no le haya salido ya en el partido (o la primera que tuvo). */
export function tipoExtra(momentos, ref) {
  const suyos = momentos.filter((m) => m.ref === ref); const pos = suyos[0]?.posicion;
  const libres = pos ? tiposDe(pos).filter((t) => !suyos.some((m) => m.tipo === t)) : [];
  return libres[0] || suyos[0]?.tipo;
}
/** Todos los momentos de un partido pendiente: los de siempre y los extra, si los hay. */
export const todosMomentos = (pend) => [...(pend?.momentos || []), ...(pend?.extras?.momentos || [])].sort((a, b) => a.minuto - b.minuto);

/**
 * Escala de los momentos (para que con 16 jugadores no llueva gol): con hasta 10 momentos cada uno pesa entero; con
 * más, se reparte. Y el motor genera menos ocasiones propias cuantos más momentos hay (los momentos son ocasiones).
 */
// Goles que vale de media cada momento (nivel igualado): los de ataque son ocasiones propias y los de defensa,
// ocasiones del rival. Por cada lado, los momentos valen como mucho `TOPE_LADO` goles (con muchos jugadores, cada
// uno pesa menos) y el motor quita eso de lo que genera cada equipo: así los momentos no inflan el marcador ni
// castigan tener muchos defensas; lo que mueve el resultado es acertar la decisión y el nivel del jugador.
// Los que pueden acabar en gol del rival a la contra (córner, doblar, sacarla jugada…) van algo por debajo de lo que dan, y
// los de defensa algo por encima, para compensarlo (`node tools/carrera_momentos.mjs`).
export const GOLES_MOMENTO = { remate: 0.31, pase: 0.2, banda: 0.18, corte: 0.22, salida: 0.27,
  aereo: 0.3, saque: 0.03, corner: 0.08, iniciar: 0.07, cobertura: 0.24, robo: 0.1, marca: 0.3, doblar: 0.15, llegada: 0.19, falta: 0.16, espacio: 0.19, area: 0.26, espaldas: 0.22 };
export const DEFENSIVOS = MOMENTOS_DEFENSIVOS;
const GOLES_PARTIDO = 1.45;
const TOPE_LADO = 0.6;
export function escalasMomentos(momentos) {
  const suma = (def) => momentos.filter((m) => DEFENSIVOS.has(m.tipo) === def).reduce((t, m) => t + (GOLES_MOMENTO[m.tipo] || 0.2), 0);
  const sa = suma(false); const sd = suma(true);
  return { ataque: sa > TOPE_LADO ? TOPE_LADO / sa : 1, defensa: sd > TOPE_LADO ? TOPE_LADO / sd : 1, sa, sd };
}
export const escalaDe = (escalas, tipo) => (DEFENSIVOS.has(tipo) ? escalas.defensa : escalas.ataque);
export function factorGolesMotor(momentos, lado) {
  const e = escalasMomentos(momentos);
  const propio = 1 - (e.sa * e.ataque) / GOLES_PARTIDO; const rival = 1 - (e.sd * e.defensa) / GOLES_PARTIDO;
  return lado === 'local' ? { local: propio, visitante: rival } : { local: rival, visitante: propio };
}

const TXT = {
  remate: {
    ajustar: { gol: '¡{j} se queda solo y la ajusta al palo! Gol', parada: '{j} la ajusta al palo, pero el portero vuela', fuera: '{j} quiere ajustarla y se le va por poco' },
    picar: { gol: '¡Qué clase! {j} la pica por encima del portero', parada: '{j} intenta picarla y el portero la atrapa', fuera: '{j} la pica… y se va por encima del larguero' },
    regatear: { gol: '¡{j} regatea al portero y marca a puerta vacía!', fuera: '{j} regatea al portero, pero se queda sin ángulo y la manda fuera', nada: '{j} intenta regatear al portero y este se la quita' },
  },
  pase: {
    filtrado: { gol: '¡Pase filtrado de {j} y {c} marca!', gol_rival: '{j} intenta el pase filtrado, lo cortan y {rival} marca a la contra', nada: '{j} intenta el pase filtrado, pero lo corta la defensa' },
    asegurar: { gol: '{j} asegura el pase, {c} combina y marca', nada: '{j} asegura el pase: el equipo sigue con el balón' },
    lejano: { gol: '¡Zapatazo de {j} desde fuera del área!', parada: '{j} prueba desde lejos y el portero la saca', fuera: '{j} chuta desde lejos y se va alta' },
  },
  banda: {
    regatear: { gol: '¡{j} deja sentado a su lateral y marca!', fuera: '{j} se va de su par, pero el tiro sale desviado', nada: '{j} intenta el regate y le roban el balón' },
    centrar: { gol: '¡Centro de {j} y {c} la remata a gol!', parada: '{j} pone el centro, remata {c} y para el portero', nada: 'El centro de {j} lo despeja la defensa' },
    atras: { gol: '{j} la pone atrás y {c} llega para marcar', nada: '{j} la da atrás para que el equipo siga atacando' },
  },
  corte: {
    temporizar: { nada: '{j} temporiza, aguanta y le gana el duelo a {rival}', gol_rival: '{j} temporiza, pero {rival} se le va y marca' },
    entrada: { nada: '¡Entrada perfecta de {j}: robo limpio!', amarilla: '{j} llega tarde a la entrada', gol_rival: '{j} se tira al suelo, {rival} le esquiva y marca' },
    tactica: { amarilla: '{j} corta la contra con falta táctica', nada: '{j} le agarra justo a tiempo y el árbitro no la pita', gol_rival: '{j} intenta la falta, no llega y {rival} marca' },
  },
  salida: {
    aguantar: { atajada: '¡Paradón de {j} a {rival} en el mano a mano!', gol_rival: '{rival} gana el mano a mano a {j}' },
    salir: { atajada: '¡{j} sale a los pies de {rival} y se la quita!', gol_rival: '{j} sale a por él, pero {rival} le regatea y marca' },
    achicar: { atajada: '{j} achica el espacio y {rival} la manda a sus manos', gol_rival: '{j} achica, pero {rival} la cruza a gol' },
  },
  aereo: {
    atajar: { atajada: '{j} sale por alto y se la quita de la cabeza a {rival}', gol_rival: '{j} sale a por el centro, no llega y {rival} marca de cabeza' },
    punos: { nada: '{j} despeja de puños entre una nube de jugadores', gol_rival: '{j} despeja mal de puños y {rival} marca en el rechace' },
    quedarse: { atajada: '{j} se queda bajo palos y le saca el cabezazo a {rival}', gol_rival: '{j} se queda bajo palos, pero el cabezazo de {rival} entra' },
  },
  saque: {
    largo: { gol: '¡Saque largo de {j}, {c} gana la carrera y marca!', parada: 'Saque largo de {j}, {c} se planta en el área y para el portero', nada: '{j} saca en largo, pero la defensa llega antes' },
    corto: { gol: '{j} saca en corto, el equipo la mueve y {c} marca', gol_rival: '{j} saca en corto, la roban arriba y {rival} marca', nada: '{j} saca en corto y el equipo sale jugando' },
    calmar: { nada: '{j} se queda el balón y calma el partido' },
  },
  corner: {
    primero: { gol: '¡{j} se adelanta en el primer palo y marca de cabeza!', parada: '{j} la peina en el primer palo y para el portero', fuera: '{j} remata en el primer palo y se va fuera', gol_rival: '{j} había subido al córner: contra rápida y {rival} marca sin que llegue {cubre}' },
    segundo: { gol: '¡{j} aparece en el segundo palo y marca de cabeza!', parada: 'Cabezazo de {j} en el segundo palo y paradón', fuera: '{j} cabecea en el segundo palo y se va alta', gol_rival: '{j} había subido al córner: contra rápida y {rival} marca sin que llegue {cubre}' },
    bloquear: { gol: '¡{j} bloquea a su par y {c} remata solo el córner! Gol', nada: '{j} bloquea en el córner, pero despeja la defensa', gol_rival: '{j} había subido al córner: contra rápida y {rival} marca sin que llegue {cubre}' },
    atras: { nada: '{j} no sube al córner y se queda vigilando' },
  },
  iniciar: {
    jugada: { gol: '¡{j} rompe líneas con el balón, combina y {c} marca!', gol_rival: '{j} la pierde sacándola jugada y {rival} no perdona', nada: '{j} la saca jugada y el equipo avanza' },
    largo: { gol: '¡Balón largo de {j}, {c} se va de su marca y marca!', parada: 'Balón largo de {j}, {c} gana la espalda y para el portero', nada: 'Balón largo de {j}, pero la defensa se anticipa a {c}' },
    banda: { gol: '{j} abre a la banda, llega el centro y {c} marca', nada: '{j} abre a la banda y el equipo sigue con el balón' },
  },
  cobertura: {
    aguantar: { nada: '{j} cubre al central, aguanta a {rival} y frena la contra', gol_rival: '{j} se queda solo atrás y {rival} acaba marcando a la contra' },
    anticipar: { nada: '¡{j} se anticipa a {rival} y corta la contra!', gol_rival: '{j} sale al corte, no llega y {rival} marca a la contra' },
    tactica: { amarilla: '{j} corta la contra con falta táctica', nada: '{j} agarra a {rival} y el árbitro no lo ve', gol_rival: '{j} busca la falta, no llega y {rival} marca a la contra' },
  },
  robo: {
    lanzar: { gol: '¡{j} roba, lanza la contra y {c} marca!', gol_rival: '{j} roba y arriesga el pase, la pierde y {rival} marca', nada: '{j} roba y lanza la contra, pero el pase se va largo' },
    conducir: { gol: '¡{j} roba, conduce hasta la frontal y marca!', parada: '{j} roba, conduce, chuta y para el portero', fuera: '{j} roba, conduce y la manda fuera' },
    asegurar: { gol: '{j} roba y asegura, la jugada sigue y {c} marca', nada: '{j} roba y asegura el balón' },
  },
  marca: {
    aguantar: { nada: '{j} aguanta a {rival} y le quita el balón', gol_rival: '{rival} se va de {j} por la banda y marca' },
    entrar: { nada: '¡{j} mete el pie y se la roba a {rival}!', amarilla: '{j} llega tarde y se lleva por delante a {rival}', gol_rival: '{j} mete el pie, {rival} le regatea y marca' },
    fuera: { nada: '{j} lleva a {rival} hacia fuera y el balón se pierde por la línea', gol_rival: '{rival} le gana la carrera a {j} y marca' },
  },
  doblar: {
    centrar: { gol: '¡{j} dobla por fuera, centra y {c} marca!', parada: '{j} dobla y centra, remata {c} y para el portero', gol_rival: '{j} había subido a doblar: contra a su espalda y {rival} marca', nada: '{j} dobla y centra, pero despeja la defensa' },
    atras: { gol: '¡{j} dobla, la pone atrás y {c} marca!', gol_rival: '{j} había subido a doblar: contra a su espalda y {rival} marca', nada: '{j} dobla y la pone atrás, pero no llega nadie' },
    dentro: { gol: '¡{j} se mete por dentro y la cruza a gol!', parada: '{j} se mete por dentro, chuta y para el portero', fuera: '{j} se mete por dentro y el tiro se va fuera' },
  },
  llegada: {
    primeras: { gol: '¡{j} llega desde atrás y la engancha de primeras! Golazo', parada: '{j} le pega de primeras y vuela el portero', fuera: '{j} le pega de primeras y la manda a la grada' },
    controlar: { gol: '¡{j} controla en la frontal, se hace hueco y marca!', parada: '{j} controla, tira y para el portero', nada: '{j} controla, pero le tapan el tiro' },
    dejar: { gol: '¡{j} la deja pasar y {c}, solo, marca!', nada: '{j} la deja pasar, pero no llega nadie' },
  },
  falta: {
    barrera: { gol: '¡Falta de {j} por encima de la barrera y a la escuadra!', parada: '{j} salva la barrera y el portero la saca', fuera: 'La falta de {j} salva la barrera, pero se va alta' },
    portero: { gol: '¡{j} sorprende al portero por su palo! Gol de falta', parada: '{j} busca el palo del portero, que estaba atento', fuera: 'La falta de {j} se va lamiendo el palo' },
    corto: { gol: '¡Falta ensayada: {j} la toca en corto y {c} marca!', nada: '{j} la juega en corto y el rival lo tenía estudiado' },
  },
  espacio: {
    correr: { gol: '¡{j} se va en velocidad y marca!', parada: '{j} llega en carrera al área y para el portero', nada: '{j} corre la banda, pero el lateral le alcanza' },
    dentro: { gol: '¡{j} recorta hacia dentro y la clava en el palo largo!', parada: '{j} recorta, chuta y para el portero', fuera: '{j} recorta hacia dentro y la manda fuera' },
    segundo: { gol: '¡Contra de {j}, pase al segundo palo y {c} la empuja!', nada: '{j} busca el segundo palo, pero corta la defensa' },
  },
  area: {
    cabezazo: { gol: '¡Cabezazo de {j} a la red!', parada: 'Cabezazo de {j} y paradón', fuera: '{j} cabecea el centro y se va fuera por poco' },
    volea: { gol: '¡Qué volea de {j}! Golazo', parada: 'Volea de {j} y el portero la saca', fuera: '{j} prueba la volea y la manda a las nubes' },
    cara: { gol: '¡{j} la deja de cara y {c} marca!', nada: '{j} la baja de cara, pero se la quitan a {c}' },
  },
  espaldas: {
    girar: { gol: '¡{j} se gira, deja atrás al central y marca!', parada: '{j} se gira, chuta y para el portero', nada: '{j} intenta girarse y el central no le deja' },
    aguantar: { gol: '¡{j} aguanta al central, descarga y {c} marca!', nada: '{j} aguanta de espaldas y el equipo gana metros' },
    falta: { gol: '¡A {j} le hacen falta en la frontal y {c} la clava!', parada: '{j} saca una falta peligrosa, la tira {c} y para el portero', nada: '{j} busca la falta, pero el árbitro dice que siga' },
  },
};

/** Lo que vale un compañero en un atributo (los automáticos solo tienen ataque, creación…). */
const valorDe = (x, k) => x?.carrera?.[k] ?? x?.atributos?.[k === 'colocacion' || k === 'entrada' ? 'defensa' : 'ataque'] ?? 60;
const nivel = (attr, rival) => Math.max(-1, Math.min(1, (attr - (rival ?? 65)) / 15));
/**
 * Resuelve un momento: el azar es el mismo para todas las opciones (así se pueden comparar); la opción y el nivel del
 * jugador (su atributo frente a la media del rival) mueven las probabilidades.
 * `companeros`: los de medio campo y ataque que están en el once ({ nombre, pos, carrera?, atributos }); `cubre`: el
 * mediocentro que tapa la contra si el jugador sube (`contra`); `sinContra`: la contra la decide él en su momento;
 * `ayuda`: el central se quedó atrás. → { resultado, frase, autorGol?, citados: [{ nombre, linea }] }
 */
export const AYUDA_CENTRAL = 0.12;
export function resolverMomento(m, opcion, { semilla, atributos, mediaRival, escala = 1, nombre, companeros = [], cubre = null, sinContra = false, ayuda = null }) {
  const tipo = TIPOS[m.tipo]; const op = tipo.opciones.find((o) => o.id === opcion) || tipo.opciones[0];
  const delanteros = op.con ? companeros.filter((x) => x.pos === op.con) : [];
  const lista2 = delanteros.length ? delanteros : companeros;
  const comp = op.asistencia && lista2.length ? lista2[hash(`${semilla}|${m.id}|c`) % lista2.length] : null;
  // El atributo de la opción (o la media de dos: regatear usa regate y velocidad); si remata o corre un compañero,
  // cuenta también lo suyo (`remata`): un tercio, y la mitad si son dos atributos (el balón largo)
  const clave = op.atributo || tipo.atributo;
  const lista = Array.isArray(clave) ? clave : [clave];
  let attr = lista.reduce((t, k) => t + (atributos?.[k] ?? 60), 0) / lista.length;
  if (op.remata && comp) {
    const suyo = op.remata.reduce((t, k) => t + valorDe(comp, k), 0) / op.remata.length; const peso = op.remata.length > 1 ? 1 / 2 : 1 / 3;
    attr = attr * (1 - peso) + suyo * peso;
  }
  const d = nivel(attr, mediaRival);
  const x = hash(`${semilla}|${m.id}|azar`) / 4294967296;
  // Lo bueno y lo malo (goles) se escalan; lo que sobra va a lo neutro de esa opción
  const goles = new Set(['gol', 'gol_rival']);
  let acum = 0; let resultado = op.resto;
  for (const [res, [base, mueve]] of Object.entries(op.p)) {
    let pr = Math.max(0, base + mueve * d);
    if (res === 'gol_rival' && op.contra) pr = sinContra ? 0 : Math.max(0, base * (1 - 0.6 * nivel(cubre ? valorDe(cubre, 'colocacion') : 60, mediaRival)));
    if (res === 'nada' && ayuda) pr += AYUDA_CENTRAL;
    acum += pr * (goles.has(res) ? escala : 1);
    if (x < acum) { resultado = res; break; }
  }
  // El gol que se escapa por la escala se queda en nada (o atajada/parada si la opción no tiene nada)
  if (resultado === 'gol_rival' && op.resto === 'gol_rival' && escala < 1) {
    const sobra = 1 - acum; // la parte de «resto»
    if (x >= acum + sobra * escala) resultado = op.p.atajada ? 'atajada' : 'nada';
  }
  const plantilla = TXT[m.tipo]?.[op.id]?.[resultado] || TXT[m.tipo]?.[op.id]?.nada || '{j} lo intenta';
  // `citados`: los compañeros que nombra la frase, para cambiarlos por otro si en ese minuto ya no está en el campo (lo mira el motor)
  const frase = plantilla.replace('{j}', nombre).replace('{c}', comp?.nombre || 'un compañero').replace('{cubre}', cubre?.nombre || 'nadie')
    + (ayuda && resultado === 'nada' ? `, con la ayuda de ${ayuda}` : '');
  const citados = [...(comp && plantilla.includes('{c}') ? [{ nombre: comp.nombre, linea: comp.pos }] : []), ...(cubre && plantilla.includes('{cubre}') ? [{ nombre: cubre.nombre, linea: cubre.pos }] : [])];
  return { resultado, frase, ...(resultado === 'gol' && comp ? { autorGol: comp.nombre } : {}), ...(citados.length ? { citados } : {}) };
}

/** Bajas para la jornada `numero` por lo que pasó en la anterior: roja, lesión o una amarilla que llega a 5, 10, 15… */
export function bajasCarrera(partidosClub, numero) {
  const out = new Map();
  const previo = partidosClub.find((p) => p.jornada === numero - 1);
  if (!previo) return out;
  const lado = previo.local === 'club' ? 'local' : 'visitante';
  const ref = (x) => (typeof x.id === 'string' && x.id.startsWith('h:') ? x.id.slice(2) : null);
  for (const x of previo.hechos || []) {
    if (x.equipo !== lado || !ref(x)) continue;
    if (x.tipo === 'roja' && !out.has(ref(x))) out.set(ref(x), 'roja');
    if (x.tipo === 'lesion' && !out.has(ref(x))) out.set(ref(x), 'lesion');
  }
  const antes = amarillasCarrera(partidosClub.filter((p) => p.jornada < numero - 1));
  const ahora = amarillasCarrera(partidosClub.filter((p) => p.jornada <= numero - 1));
  for (const [r, n] of ahora) {
    if (Math.floor(n / CICLO_AMARILLAS) > Math.floor((antes.get(r) || 0) / CICLO_AMARILLAS) && !out.has(r)) out.set(r, 'amarillas');
  }
  return out;
}
/** Amarillas de cada jugador del club en esos partidos (ref → n). */
export function amarillasCarrera(partidosClub) {
  const out = new Map();
  for (const p of partidosClub) {
    const lado = p.local === 'club' ? 'local' : 'visitante';
    for (const x of p.hechos || []) {
      if (x.tipo !== 'amarilla' || x.equipo !== lado || typeof x.id !== 'string' || !x.id.startsWith('h:')) continue;
      out.set(x.id.slice(2), (out.get(x.id.slice(2)) || 0) + 1);
    }
  }
  return out;
}

/** Forma del jugador para una jornada: −2 a +2 por la semana (fija por semilla) + el entrenamiento. */
export function formaCarrera(semilla, numero, ref, entrenamiento) {
  return (hash(`${semilla}|forma|${numero}|${ref}`) % 5) - 2 + entrenamientoDe(entrenamiento).forma;
}
/** Riesgo de lesión muscular (multiplicador): energía, entrenamiento y forma baja. */
export const riesgoLesion = (energia, entrenamiento, forma) => energiaDe(energia).riesgo * entrenamientoDe(entrenamiento).riesgo * (forma < 0 ? 1.3 : 1);

/** Minuto del partido en directo (0-90) según la hora; null antes de empezar. */
export const minutoDirecto = (inicio, ahora, duracionMs) => (ahora < inicio ? null : Math.min(90, Math.floor(((ahora - inicio) / duracionMs) * 90)));
/** Hora (ms) a la que llega el minuto `m` del directo. */
export const horaMinuto = (inicio, m, duracionMs) => inicio + (m / 90) * duracionMs;
