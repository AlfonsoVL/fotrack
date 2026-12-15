// Modo carrera, fase 3 (7 dic, decidido con el usuario): decisiones antes y durante el partido, bajas y forma.
// - Antes (hasta la hora de cierre): estilo de juego (la opción que se usa si no contestas un momento), energía del
//   partido y entrenamiento de la semana; el capitán, además, lanzador y plan B (en el plan del club).
// - Durante: 2 momentos clave por jugador (uno por parte) que se pueden contestar desde que la jornada es la próxima
//   y hasta su minuto en el directo; si no, decide el estilo. El capitán da órdenes en el descanso y en el 75'.
// - Bajas: roja, lesión o 5.ª amarilla (10.ª, 15.ª…) → se pierde el partido siguiente (uno solo, aunque coincidan).
// Funciones puras: las usan el servidor, la demo y la pantalla.

import { hash } from './carreraLiga.js';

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
      { id: 'centrar', nombre: 'Centrar', texto: 'Al área, a ver quién remata.', p: { gol: [0.18, 0.08], parada: [0.25, 0] }, resto: 'nada', asistencia: true, atributo: 'pase', cabeza: true },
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
};
export const TIPO_DE = { POR: 'salida', DFC: 'corte', MCD: 'corte', LAT: 'banda', EXT: 'banda', MC: 'pase', MCO: 'pase', DC: 'remate' };
export const tipoDe = (posicion) => TIPOS[TIPO_DE[posicion] || 'pase'];
export const estiloValido = (posicion, estilo) => {
  const t = tipoDe(posicion);
  return t.opciones.some((o) => o.id === estilo) ? estilo : t.opciones[0].id;
};
export const opcionValida = (tipo, opcion) => (TIPOS[tipo]?.opciones.some((o) => o.id === opcion) ? opcion : null);

/**
 * Los momentos de una jornada para el club: 2 por jugador (todos los de la plantilla: si no juega, no cuentan),
 * repartidos en cada parte para que no coincidan. → [{ id, ref, parte, minuto, tipo }]
 */
export function momentosJornada(semilla, numero, humanos) {
  const out = [];
  [0, 1].forEach((parte) => {
    const [desde, hasta] = MINUTOS_PARTE[parte];
    const orden = [...humanos].sort((a, b) => hash(`${semilla}|${numero}|${parte}|${a.ref}`) - hash(`${semilla}|${numero}|${parte}|${b.ref}`));
    const paso = (hasta - desde) / Math.max(1, orden.length);
    orden.forEach((x, i) => {
      const minuto = Math.min(hasta, desde + Math.floor(paso * i + (hash(`${semilla}|${numero}|${x.ref}|m${parte}`) % Math.max(1, Math.floor(paso)))));
      out.push({ id: `${numero}-${x.ref}-${parte + 1}`, ref: x.ref, parte: parte + 1, minuto, tipo: TIPO_DE[x.posicion] || 'pase' });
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
    out.push({ id: `${numero}-${x.ref}-x`, ref: x.ref, parte: 2, minuto: min, tipo: x.tipo || TIPO_DE[x.posicion] || 'pase', extra: true });
  }
  return out.sort((a, b) => a.minuto - b.minuto);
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
export const GOLES_MOMENTO = { remate: 0.31, pase: 0.2, banda: 0.18, corte: 0.22, salida: 0.27 };
export const DEFENSIVOS = new Set(['corte', 'salida']);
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
};

/**
 * Resuelve un momento: el azar es el mismo para las tres opciones (así se pueden comparar); la opción y el nivel del
 * jugador (su atributo frente a la media del rival) mueven las probabilidades. → { resultado, frase, autorGol? }
 */
export function resolverMomento(m, opcion, { semilla, atributos, mediaRival, escala = 1, nombre, companeros = [], cabezaRemate = null }) {
  const tipo = TIPOS[m.tipo]; const op = tipo.opciones.find((o) => o.id === opcion) || tipo.opciones[0];
  // El atributo de la opción (o la media de dos: regatear usa regate y velocidad); en el centro cuenta también la
  // cabeza del que remata (`cabezaRemate`)
  const clave = op.atributo || tipo.atributo;
  const lista = Array.isArray(clave) ? clave : [clave];
  let attr = lista.reduce((t, k) => t + (atributos?.[k] ?? 60), 0) / lista.length;
  if (op.cabeza && cabezaRemate != null) attr = (attr * 2 + cabezaRemate) / 3;
  const d = Math.max(-1, Math.min(1, (attr - (mediaRival ?? 65)) / 15));
  const x = hash(`${semilla}|${m.id}|azar`) / 4294967296;
  // Lo bueno y lo malo (goles) se escalan; lo que sobra va a lo neutro de esa opción
  const goles = new Set(['gol', 'gol_rival']);
  let acum = 0; let resultado = op.resto;
  for (const [res, [base, mueve]] of Object.entries(op.p)) {
    const pr = Math.max(0, base + mueve * d) * (goles.has(res) ? escala : 1);
    acum += pr;
    if (x < acum) { resultado = res; break; }
  }
  // El gol que se escapa por la escala se queda en nada (o atajada/parada si la opción no tiene nada)
  if (resultado === 'gol_rival' && op.resto === 'gol_rival' && escala < 1) {
    const sobra = 1 - acum; // la parte de «resto»
    if (x >= acum + sobra * escala) resultado = m.tipo === 'salida' ? 'atajada' : 'nada';
  }
  const comp = op.asistencia && companeros.length ? companeros[hash(`${semilla}|${m.id}|c`) % companeros.length] : null;
  const plantilla = TXT[m.tipo]?.[op.id]?.[resultado] || TXT[m.tipo]?.[op.id]?.nada || '{j} lo intenta';
  const frase = plantilla.replace('{j}', nombre).replace('{c}', comp || 'un compañero');
  return { resultado, frase, ...(resultado === 'gol' && comp ? { autorGol: comp } : {}) };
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
