// Ligas de amigos: emparejamientos por jornada, simulación de partidos y clasificación. Puras.
// Cada domingo a las 20:00 (cierre de la semana) se juega una jornada: cada equipo contra otro de
// la liga (todos contra todos en rotación; con número impar, uno descansa). El resultado sale de una
// fórmula con algo de azar, siempre igual para la misma liga, semana y equipos (semilla fija).
// Además de la puntuación cuentan la táctica de cada uno (piedra-papel-tijera) y las habilidades
// del entrenador (ataque, defensa, contraataque).

import { mediaFuera } from './posiciones.js';
import { tactica, ventajaTactica, cumplePlanB, LIBRETA, FISICO, BALON_MISTER, dominio, nivelHabilidad, ocasionesMaestria } from './manager.js';
import { factorMoral } from './moral.js';
import { cronicaPartido } from './cronica.js';
import { elegirMvp } from './notas.js';
import { describirAcciones } from './acciones.js';
import { ponerAsistencias } from './asistencias.js';
import { narrarJugadas } from './narracion.js';
import { factorCondiciones, cansancioClima, lineaCondiciones, condicionesLimpias, estiloArbitro } from './condiciones.js';
import { sitioColocacion, efectoColocacion } from './colocacion.js';
import { nivelEspecial as esp, nivelEspecial as nivelEsp, mult, TOPE_ESPECIALES } from './especiales.js';

export function hash(texto) {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i += 1) { h ^= texto.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function azar(semilla) {
  let a = semilla;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function poisson(lambda, r) {
  const L = Math.exp(-lambda); let k = 0; let p = 1;
  do { k += 1; p *= r(); } while (p > L && k < 9);
  return k - 1;
}

/** Parejas de la jornada n (0, 1, 2…) con el método del círculo. miembros = [id] en orden de llegada. */
export function emparejar(miembros, n) {
  const lista = [...miembros];
  if (lista.length < 2) return { partidos: [], descansa: lista[0] || null };
  if (lista.length % 2) lista.push(null);
  const fijo = lista[0];
  const resto = lista.slice(1);
  const giro = n % resto.length;
  const rotado = [...resto.slice(resto.length - giro), ...resto.slice(0, resto.length - giro)];
  const ronda = [fijo, ...rotado];
  const partidos = [];
  let descansa = null;
  for (let i = 0; i < ronda.length / 2; i += 1) {
    const a = ronda[i]; const b = ronda[ronda.length - 1 - i];
    if (a === null || b === null) { descansa = a ?? b; continue; }
    partidos.push(n % 2 ? [b, a] : [a, b]);
  }
  return { partidos, descansa };
}

/**
 * Multiplicador de la pizarra según el encaje táctico (0-1) del equipo (3 dic):
 * ganar el cruce ×0,95-1,15 con encaje bajo (< 40 %: puede salir mal) y ×1,15-1,40 con encaje alto;
 * perderlo ×0,80-0,90; neutral ×0,95-1,05.
 */
export function factorPizarra(ventaja, encaje = 0.5) {
  const e = Math.max(0, Math.min(1, encaje));
  if (ventaja > 0) return e < 0.4 ? 0.95 + 0.5 * e : 1.15 + (0.25 * (e - 0.4)) / 0.6;
  if (ventaja < 0) return 0.8 + 0.1 * e;
  return 0.95 + 0.1 * e;
}

/**
 * Juego directo (17 dic, a petición del usuario: una táctica para quien tiene una delantera de mucha media). No gana ni
 * pierde la pizarra: sus ocasiones van de ×0,90 (encaje 0) a ×1,15 (encaje 100), ×1,05 contra la presión (se la salta
 * con un balón largo) y ×0,90 contra el autobús (no hay espacio a la espalda); a cambio pierde el balón antes y el rival
 * genera un 6 % más. Simulado (3.000 partidos por cruce contra un rival típico con cada táctica): con dos delanteros de
 * 95 iguala a la mejor táctica de ese once (1,43 puntos por partido), con uno de 92 se queda en 1,37 y con uno de 86, 1,26.
 */
export const JUEGO_DIRECTO = { base: 0.9, sube: 0.25, presion: 1.05, autobus: 0.9, rival: 1.06 };
export function factorDirecto(encaje = 50, tacticaRival = null) {
  const e = Math.max(0, Math.min(1, (encaje ?? 50) / 100));
  const t = tactica(tacticaRival).id;
  return (JUEGO_DIRECTO.base + JUEGO_DIRECTO.sube * e) * (t === 'presion' ? JUEGO_DIRECTO.presion : t === 'autobus' ? JUEGO_DIRECTO.autobus : 1);
}

// Roles de la pizarra (4 dic): cuánto remata cada rol (sobre el peso de su posición), quién hace más faltas
// y quién se cansa antes. El lateral que sube deja hueco: un 2 % más de ocasiones para el rival por cada uno.
const ROL_TIRO = { referencia: 1.25, falso9: 0.7, llegador: 1.5, pivote: 0.5, lateral: 1.6 };
const ROL_FALTA = { pivote: 1.5 };
const ROL_CANSA = new Set(['llegador', 'lateral']);
const HUECO_LATERAL = 0.02;

/**
 * Tope del modo mánager (4 dic, tras revisar 60.000 partidos): todo lo del míster junto (pizarra, encaje, moral,
 * habilidades, estadio, césped y clima) no puede dar más ventaja que unos +15 de puntuación con equipos de ~100
 * (λ propia / λ del rival ≈ 1,86). Compresión suave en escala logarítmica (tanh): las ventajas pequeñas casi no
 * cambian y las grandes se acercan al tope sin pasarlo. Se conserva la media geométrica (el ritmo del partido).
 * Antes, un míster con habilidades medias, la pizarra ganada y su campo en casa ganaba como con +20 de puntuación y,
 * con todo a favor, 9 de cada 10 partidos contra un equipo igual en cromos.
 */
export const MAX_VENTAJA_MISTER = 1.86;
export function topeMister(fL, fV) {
  const tope = Math.log(MAX_VENTAJA_MISTER);
  const x = Math.log(fL / fV);
  const xc = tope * Math.tanh(x / tope);
  const g = Math.sqrt(fL * fV);
  return [g * Math.exp(xc / 2), g * Math.exp(-xc / 2)];
}

/**
 * Partido preparado (26 dic, amistosos.js): quien el viernes ensayó contra la táctica que su rival saca el domingo genera
 * un poco más; si el rival cambia (también con su plan B), nada. Medido con los 34 equipos reales del 20 dic
 * (12.000 partidos por equipo): acertar da +0,04 puntos ese domingo, menos que un nivel del míster (+0,05), y como 3 de
 * cada 4 repiten táctica, ensayar la última del rival deja +0,03 de media.
 */
export const PARTIDO_PREPARADO = 0.05;

/** Multiplicador de ocasiones de un equipo frente a otro por táctica (con su encaje), moral, habilidades y, si se dan, estadio, césped y clima. */
export function factorOcasiones(e, rival, condiciones = null) {
  const nivel = (id) => nivelHabilidad(e.habilidades, id); // con la maestría del míster (24 dic)
  const v = ventajaTactica(e.tactica, rival.tactica);
  let f = tactica(e.tactica).id === 'directo' ? factorDirecto(e.encaje, rival.tactica) : factorPizarra(v, (e.encaje ?? 50) / 100);
  if (tactica(rival.tactica).id === 'directo') f *= JUEGO_DIRECTO.rival;
  f *= Math.sqrt(tactica(e.tactica).ritmo * tactica(rival.tactica).ritmo);
  f *= factorMoral(e.moral);
  f *= 1 + 0.05 * nivel('ataque');
  f *= 1 - 0.05 * nivelHabilidad(rival.habilidades, 'defensa');
  f *= 1 + LIBRETA * nivel('libreta') * dominio(e.familiaridad); // Libreta táctica (22 dic): según lo que domina la táctica
  if (['presion', 'posesion'].includes(tactica(rival.tactica).id)) f *= 1 + 0.06 * nivel('contra');
  f *= ocasionesMaestria(e.habilidades);
  f *= factorCondiciones(tactica(e.tactica).id, condiciones);
  if (e.ensayada && e.ensayada === tactica(rival.tactica).id) f *= 1 + PARTIDO_PREPARADO; // mientras el rival juegue con ella
  f *= 1 + HUECO_LATERAL * (rival.jugadores || []).filter((j) => j.rol === 'lateral').length;
  return f;
}

// La crónica (y lo que cuenta cuando una táctica sale mal) vive en cronica.js desde el 5 dic.

// ── Partido (3 dic, versión 2) ──
// Se juega en seis tramos de 15 minutos. En cada tramo:
//  · la fuerza de cada equipo es su puntuación (media + lo que aporta la química, `aporteQuimica`) más lo que han cambiado sus jugadores
//    desde el inicio (desgaste y cambios) y menos 12 por cada expulsado;
//  · se sortean goles (Poisson con la λ de antes repartida en los seis tramos), ocasiones falladas y faltas.
// Desgaste: desde el descanso cada jugador pierde de 1 a 3 puntos por tramo (uno más si llega en mala forma
// o ya tiene amarilla y se contiene). Cambios del míster al empezar los tramos 61-75 y 76-90 (CAMBIOS_MISTER; el
// portero solo por otro portero). Como mucho tantos cambios como suplentes.
// Faltas: unas 1,6 por tramo y equipo (más con presión o contraataque, menos con posesión; más si va perdiendo
// al final). Quién la hace: defensas ×3, medios ×2, delanteros ×1, portero ×0,2 (los amonestados, menos).
// Intensidad = azar × 0,9 + dureza del puesto (DEF 0,08, MC 0,04) + presión 0,05 + cansancio + último tramo
// 0,05 − 0,2 si ya tiene amarilla (y la hace con menos frecuencia). ≥ 0,80 es tarjeta: «falta táctica», «entrada a
// destiempo» o «entrada dura»; de las tarjetas, un 1 % (1,5 % si está cansado; ROJAS) es roja directa por entrada temeraria,
// y la segunda amarilla también es roja. Calibrado (4.000 partidos de 80 contra 80): 2,9 goles, 3,7 amarillas,
// unas 0,15 rojas y 21 faltas por partido. El expulsado no se sustituye y se pierde la siguiente jornada de esa liga (servicio.js).

// Goles según la diferencia de puntuación (4 dic, revisado con el usuario): λ = 1,35·(ratio^EXPONENTE) (+0,15 en casa),
// como mucho lambdaMax por partido; con 3 goles de ventaja el que gana marca a ×relaja3 y con 4 o más, a ×relaja4.
export const GOLES = { exponente: 2.5, lambdaMax: 4.5, relaja3: 0.6, relaja4: 0.35, relaja5: 0.15 };
// Energía del partido (modo carrera, fase 3): a tope hace más faltas y más fuertes; dosificando, menos (el desgaste
// está en el bucle de los tramos). Sin energía (liga de cromos), nada.
export const ENERGIA = { tope: { faltas: 1.4, intensidad: 0.04 }, dosificar: { faltas: 0.8, intensidad: -0.03 } };
const TRAMOS = [[1, 15], [16, 30], [31, 45], [46, 60], [61, 75], [76, 90]];
// Reparto de los goles por tramo (6 dic, revisión de las acciones: antes salían planos, un 17 % en cada tramo, también
// con equipos agotados): más al final, con la misma media total (los pesos suman 6)
export const PESO_TRAMO = [0.86, 0.94, 1, 0.96, 1.06, 1.18];
// Cansancio en la segunda parte: el equipo con más desgaste medio que el rival le concede más (±2,5 % por punto,
// como mucho ±12 %). Así cuentan el entrenamiento intenso, el calor, la presión sin piernas, la resistencia y los cambios.
export const CANSANCIO_RIVAL = { porPunto: 0.025, tope: 0.12 };
// Cambios del míster (6 dic; hombre por hombre desde el 30 dic, a petición del usuario: «es muy raro que un delantero se
// cambie por un defensa; debería ser así si se cumple el plan B»). Al empezar los tramos 61-75 y 76-90, siempre por
// alguien de la misma línea (si no lo hay en el banquillo, no se cambia; solo una lesión mete a otro):
//  0. Plan B: el único cambio que mueve el dibujo. Al activarse, y solo si la táctica nueva pide gente en una línea
//     (`LINEA_PLAN_B`), entra uno de esa línea por uno de otra: sin perder más de `pierde` de media, nunca en contra del marcador (perdiendo no
//     se quita a alguien más adelantado, ganando no se mete), dejando siempre un
//     dibujo que existe (`MINIMO_LINEA`) y una vez por partido. Con contraataque o equilibrada, ninguno.
//  1. Plan según el marcador (`planMister`): perdiendo, «arriesgar», y empatando en el 76', «a por el partido» (uno de
//     la misma línea que ataque más y no sea peor); ganando por 1-2, «cerrar», y empatando con autobús o con uno menos,
//     «amarrar» (uno que defienda más y no sea peor); ganando de 3 o más, «descanso» (rota a un titular). +4 % por
//     nivel de ataque o defensa del míster; las expulsiones empujan a arriesgar o a cerrar.
//  2. Amonestado: sin ir perdiendo, se le cambia (50 % en el 76', 30 % en el 61').
//  3. Cansancio: el más fundido con un suplente mejor ahora, con probabilidad 12 % por punto de desgaste por encima de 5
//     (como mucho 90 %); sin chispa (mala forma y +3), al menos 35 %.
// El cambio de dibujo del plan B cambia el riesgo de lo que queda, a medias porque ya cuenta la táctica nueva (`dibujo`):
// alguien más adelantado, ×1,15 ocasiones propias y ×1,12 al rival; más atrasado, ×0,82 y ×0,88.
export const CAMBIOS_MISTER = {
  arriesgar: { propio: 1.15, rival: 1.12 },
  cerrar: { propio: 0.82, rival: 0.88 },
  dibujo: 0.5,
  pierde: 6, // lo que puede bajar la media en ese sitio al cambiar el dibujo con el plan B
  perfil: 3, // cuánto más tiene que atacar (o defender) el que entra por el marcador
  maximo: 3, // cambios por equipo en los partidos de 7 (una lesión puede gastar uno más si queda alguien)
  cansancio: { desde: 5, porPunto: 0.12, tope: 0.9 },
  fundido: 12, // desgaste desde el que sale por cansancio también quien ha marcado o asistido
  amonestado: 0.5,
};
/** La línea que refuerza cada táctica al entrar como plan B (lo mismo que pide su encaje en manager.js). */
export const LINEA_PLAN_B = { presion: 'DEL', directo: 'DEL', posesion: 'MC', autobus: 'DEF' };
/** Los que tienen que quedar en cada línea tras cambiar el dibujo (los mínimos de las formaciones de 7 y de 11). */
const MINIMO_LINEA = { 7: { DEF: 2, MC: 1, DEL: 1 }, 11: { DEF: 3, MC: 3, DEL: 1 } };
// Afición (6 dic, a petición del usuario): los espectadores de la previa empujan al local. Con la ocupación o (0-1),
// la λ del local ×(1 + 0,10·(o − 0,4)) (grada casi vacía ×0,97, llena ×1,06) y, en el 76-90 si no va ganando,
// además ×(1 + 0,08·o): el estadio aprieta al final. Sin público en las condiciones (pruebas), nada.
export const AFICION = { peso: 0.1, media: 0.4, final: 0.08 };
// Marcaje al hombre (6 dic, a petición del usuario): el marcador elegido se pega al mejor jugador de campo del rival
// (el de más media) mientras los dos estén en el campo, si es una estrella clara (ver abajo). Lo bien que marca (eficacia) sale de su defensa: 90 o más → 1,
// 65 → 0,5, 50 o menos → 0,2 (un delantero apenas molesta). Al marcado, con eficacia 1: remata ×0,55 y sus habilidades
// especiales cuentan la mitad; su equipo genera ×0,97 (con menos eficacia, proporcionalmente menos). Al marcador:
// remata ×0,5, hace ×1,8 faltas con +0,04 de intensidad (más tarjetas) y se cansa 1 punto más en los tramos 46-60 y
// 76-90. Si cambian al marcador por uno de su línea, el que entra sigue el marcaje; si sale el marcado (o hay roja), se acaba.
// Desde el 17 dic (Cruyff hizo tres a Nazo tras quitar el míster a Van Dijk en el 63' para arriesgar): el míster no quita
// al marcador en un cambio de dibujo, y un marcado sin habilidad especial no hace más de 2 goles de jugada mientras le marcan.
export const MARCAJE = { tiro: 0.55, especiales: 0.5, rival: 0.97, tiroMarcador: 0.5, faltas: 1.8, intensidad: 0.04, desgaste: 1, destaca: 3, maxGolesSinEspecial: 2 };
export const eficaciaMarcaje = (j) => Math.min(1, Math.max(0.2, ((j?.atributos?.defensa ?? 60) - 40) / 50));
const conEficacia = (f, e) => 1 - (1 - f) * e;
// Lesiones (6 dic, a petición del usuario): al final de cada tramo. Por cada entrada dura o temeraria que recibe un
// equipo (las que acaban en tarjeta por «entrada dura» o roja directa), un 10 % de que se lesione uno de sus jugadores de
// campo (más los que más atacan). Además, lesiones musculares: cada jugador, 0,05 % por tramo y, desde el descanso,
// +0,08 % por punto de desgaste por encima de 3 (resistencia, la mitad; el portero, ×0,3). Así pesan el entrenamiento
// intenso, el calor, la presión sin piernas y el marcaje. El lesionado sale: entra un suplente (si es portero, el
// portero del banquillo o, si no hay, uno de campo bajo palos; a un jugador de campo, el portero suplente solo si no queda otro)
// y gasta un cambio; sin cambios, su equipo se queda con
// uno menos (−12 de fuerza, como una roja, sin sanción). No dura más allá del partido.
export const LESION = { base: 0.0005, porDesgaste: 0.0008, desdeDesgaste: 3, entrada: 0.1, portero: 0.3 };
const LINEA = { POR: 0, DEF: 1, MC: 2, DEL: 3 };
const ROL_DEFECTO = { POR: 'portero', DEF: 'central', MC: 'mixto', DEL: 'referencia' };
const AGRESIVIDAD = { presion: 1.25, contra: 1.12, autobus: 1.05, posesion: 0.85 };
const DUREZA = { DEF: 0.08, MC: 0.04, DEL: 0, POR: 0 };
// Portero ×0,02 (6 dic, a petición del usuario: con solo 2 cambios casi nunca hay portero suplente, así que su
// expulsión tiene que ser casi imposible; antes ×0,2). Además, el portero nunca ve la roja directa ni la segunda amarilla.
const PESO_FALTA = { DEF: 3, MC: 2, DEL: 1, POR: 0.02 };
const PESO_TIRO = { DEL: 3, MC: 1.6, DEF: 0.6, POR: 0 };
export const UMBRAL_TARJETA = 0.8;
// Rojas (6 dic, a petición del usuario: «demasiadas»; había roja en el 15 % de los partidos, 21 % con árbitro
// tarjetero): roja directa en el 1 % de las tarjetas (1,5 % si está cansado; antes 2 y 3 %) y el amonestado se
// contiene más (hace faltas ×0,3 en vez de ×0,4 y −0,25 de intensidad en vez de −0,2).
export const ROJAS = { temeraria: 0.01, temerariaCansado: 0.015, pesoAmonestado: 0.3, frenoAmonestado: 0.25, inicio: [0.3, 0.75] };
// Tras la primera jornada real (6 dic, a petición del usuario: una roja directa en el 10' y un partido con 11 amarillas):
// en los primeros minutos el árbitro casi no saca la roja directa (`ROJAS.inicio`: ×0,3 en el 1-15' y ×0,75 en el 16-30',
// que es ×0,3 hasta el 20' y normal después, de media) y, como en la realidad, compensa cuando el partido ya va cargado
// de tarjetas (`COMPENSA`: desde la 6.ª entre los dos equipos, cada una sube 0,05 el listón, como mucho 0,2).
export const COMPENSA = { desde: 6, porTarjeta: 0.05, tope: 0.2 };

// ── Balón parado (4 dic, decidido con el usuario) ──
// Parte de los goles esperados de cada equipo sale de jugadas a balón parado, sin cambiar el total medio:
// jugada 79 %, penaltis (0,10·λ lanzamientos: unos 0,3 por partido; se marcan del 65 al 90 % según el lanzador), faltas directas peligrosas
// (0,22·λ, entran del 5 al 15 %) y goles de córner (0,11·λ, de cabeza: defensas y delanteros sobre todo).
// El lanzador lo elige el míster (Mi equipo) o, si no, el mejor a balón parado (60 % creación + 40 % ataque).
export const BALON_PARADO = { jugada: 0.79, penaltis: 0.1, faltas: 0.22, corners: 0.11 };
const PESO_CABEZA = { DEF: 3, DEL: 2.5, MC: 1, POR: 0 };
/** Calidad a balón parado de un jugador (0-99): 60 % creación + 40 % ataque. */
export const valorBalonParado = (j) => Math.round(0.6 * (j?.atributos?.creacion ?? j?.creacion ?? j?.ataque ?? 60) + 0.4 * (j?.atributos?.ataque ?? j?.ataque ?? 60));
/** De 0 a 1: 70 o menos → 0; 95 o más → 1. */
const calidadLanzador = (j) => Math.max(0, Math.min(1, (valorBalonParado(j) - 70) / 25));
/** Lanzador automático de una lista de jugadores (sin el portero): el de más valor a balón parado. */
export function lanzadorAuto(jugadores = [], tipo = null) {
  // Habilidades especiales (5 dic): el especialista va primero (en penaltis, el de penaltis; en faltas, el de faltas;
  // sin tipo, cualquiera de los dos); un portero solo tira si es especialista
  const nivel = (j) => (tipo ? esp(j, tipo) : Math.max(esp(j, 'falta'), esp(j, 'penalti')));
  // Con tipo, el especialista tira siempre (el principal antes que el secundario); sin tipo, +30 de balón parado
  const clave = (j) => (tipo ? 1000 * nivel(j) : 30 * nivel(j) * (j.pos === 'POR' ? 2 : 1)) + valorBalonParado(j);
  return [...jugadores].filter((j) => j && !j.cantera && (j.pos !== 'POR' || nivel(j) > 0))
    .sort((a, b) => clave(b) - clave(a))[0] || null;
}

/**
 * equipo = { id, nombre, puntuacion, tactica?, encaje? (0-100), moral? (0-100), habilidades?, jugadores: [{ id?, nombre, pos, ataque, media, forma? }],
 *            suplentes?: [{ id?, nombre, pos, ataque, media, forma? }] }
 * (`pos` del jugador = el sitio que ocupa; `posNatural` = la suya, si juega fuera de su sitio).
 */
export function simularPartido(local, visitante, semilla, condiciones = null) {
  const r = azar(hash(`${semilla}|v2`));
  const ocupados = new Set();
  const minutoLibre = (desde, hasta) => {
    let m; let n = 0;
    do { m = desde + Math.floor(r() * (hasta - desde + 1)); n += 1; } while (ocupados.has(m) && n < 40);
    ocupados.add(m); return m;
  };
  // Minutos coherentes (4 dic, revisión de partidos): quien entra de suplente no hace nada antes de entrar, y la roja
  // va después de todo lo que hizo ese jugador en el tramo (sin esto, en un 15 % de los partidos salía un gol o una
  // tarjeta fuera de orden). Por lado y nombre: dos equipos pueden tener al mismo futbolista.
  const entrada = new Map(); const ultimo = new Map();
  const clave = (lado, nombre) => `${lado}|${nombre}`;
  const minutoDe = (quienes, desde, hasta, { tras = false } = {}) => {
    let lo = desde;
    for (const [lado, nombre] of quienes) {
      const k = clave(lado, nombre);
      if (entrada.has(k)) lo = Math.max(lo, entrada.get(k) + 1);
      if (tras && ultimo.has(k)) lo = Math.max(lo, ultimo.get(k) + 1);
    }
    const m = minutoLibre(Math.min(lo, hasta), hasta);
    for (const [lado, nombre] of quienes) { const k = clave(lado, nombre); ultimo.set(k, Math.max(ultimo.get(k) || 0, m)); }
    return m;
  };
  // Con 3 o más goles de ventaja, el que gana levanta el pie (4 dic): cada gol más solo entra con probabilidad
  // relaja3 / relaja4 / relaja5 (goleadas sí, marcadores de 10-0 no). Se mira antes de cada gol, no por tramo.
  const levantaPie = (t, rival) => { const v = t.goles - rival.goles; const p = v >= 5 ? GOLES.relaja5 : v >= 4 ? GOLES.relaja4 : v >= 3 ? GOLES.relaja3 : 1; return p < 1 && r() >= p; };
  const elegir = (lista, peso) => {
    const total = lista.reduce((t, j) => t + peso(j), 0);
    if (!lista.length || total <= 0) return null;
    let x = r() * total;
    return lista.find((j) => (x -= peso(j)) <= 0) || lista[lista.length - 1];
  };
  const preparar = (e, lado) => ({
    e, lado, base: Math.max(20, e.puntuacion || 60),
    campo: (e.jugadores || []).map((j, i) => ({ ...j, col: sitioColocacion(e.formacion, i, j.zona), sitio: j.pos, valor: j.media || 60, inicial: j.media || 60, amarillas: 0, desgaste: 0 })),
    banquillo: (e.suplentes || []).filter(Boolean).map((j) => ({ ...j })),
    expulsados: 0, bajas: 0, golpes: [], cambios: 0, propio: 1, alRival: 1, faltas: 0, tarjetas: 0, fallos: 0, paradas: 0, goles: 0,
  });
  const L = preparar(local, 'local');
  const V = preparar(visitante, 'visitante');
  const enJuego = (t) => t.campo.filter((j) => !j.expulsado && !j.lesionado);
  // Marcaje al hombre (6 dic): quién marca a quién (se anuncia antes del pitido)
  // Se pone sin saber el once del rival (6 dic): solo se activa si el rival tiene una estrella clara (su mejor jugador de
  // campo saca al segundo `MARCAJE.destaca` de media o tiene habilidad especial); si no, el marcador juega libre.
  for (const [t, rival] of [[L, V], [V, L]]) {
    const m = t.e.marcaje && t.campo.find((j) => j.id === t.e.marcaje && j.sitio !== 'POR');
    if (!m) continue;
    const [obj, segundo] = rival.campo.filter((j) => j.sitio !== 'POR' && !j.cantera).sort((a, b) => (b.media || 0) - (a.media || 0) || (b.ataque || 0) - (a.ataque || 0));
    const estrella = obj && ((obj.media || 0) >= (segundo?.media || 0) + MARCAJE.destaca || (obj.esp || []).length > 0);
    if (estrella) t.marcaje = { marcador: m, objetivo: obj, eficacia: eficaciaMarcaje(m) };
    else t.libre = m;
  }
  const rivalDe = (t) => (t === L ? V : L);
  const fuera = (j) => j.expulsado || j.lesionado;
  const marcaActiva = (t) => !!t.marcaje && !fuera(t.marcaje.marcador) && t.campo.includes(t.marcaje.marcador)
    && !fuera(t.marcaje.objetivo) && rivalDe(t).campo.includes(t.marcaje.objetivo);
  const marcado = (j, t) => marcaActiva(rivalDe(t)) && rivalDe(t).marcaje.objetivo === j;
  const marcando = (j, t) => marcaActiva(t) && t.marcaje.marcador === j;
  const fuerza = (t) => {
    const n = Math.max(1, t.campo.length);
    return Math.max(20, t.base + t.campo.reduce((s, j) => s + (j.expulsado || j.lesionado ? 0 : j.valor - j.inicial), 0) / n - 12 * (t.expulsados + t.bajas));
  };
  const porteroDe = (t) => enJuego(t).find((j) => j.sitio === 'POR')?.nombre || 'el portero';
  const hechos = [];
  const goles = [];
  for (const t of [L, V]) {
    if (t.marcaje) hechos.push({ minuto: 0, equipo: t.lado, tipo: 'marcaje', autor: t.marcaje.marcador.nombre, id: t.marcaje.marcador.id || null, objetivo: t.marcaje.objetivo.nombre });
    else if (t.libre) hechos.push({ minuto: 0, equipo: t.lado, tipo: 'marcaje', autor: t.libre.nombre, id: t.libre.id || null, libre: true });
    if (t.e.ensayada && t.e.ensayada === tactica(rivalDe(t).e.tactica).id) hechos.push({ minuto: 0, equipo: t.lado, tipo: 'ensayo', tactica: t.e.ensayada });
  }
  let [fL, fV] = topeMister(factorOcasiones(local, visitante, condiciones), factorOcasiones(visitante, local, condiciones));
  const calor = cansancioClima(condiciones); // con calor, un punto más de desgaste por tramo
  // Árbitro y público (6 dic): sin árbitro, el normal (no cambia nada); sin público, sin efecto
  const arb = estiloArbitro(condiciones?.arbitro?.estilo);
  const ocupacion = condiciones?.espectadores > 0 && condiciones?.aforo > 0 ? Math.min(1, condiciones.espectadores / condiciones.aforo) : null;
  const aficion = (tramo) => (ocupacion == null ? 1
    : (1 + AFICION.peso * (ocupacion - AFICION.media)) * (tramo === 5 && L.goles <= V.goles ? 1 + AFICION.final * ocupacion : 1));

  // Suplente fuera de su sitio (5 dic): la media que tendría en ese puesto con sus atributos (logica/posiciones.js);
  // las fichas viejas sin atributos, −10 como antes
  const valorEnSitio = (s, sitio, rol = null, tactica = null) => (s.pos === sitio ? s.media
    : s.atributos ? mediaFuera({ atributos: s.atributos, media: s.media, pos: s.pos, sitio, rol, tactica, especiales: s.esp, puestos: s.puestos }).media : s.media - 10);
  // Cambios del míster (6 dic): plan según el marcador, amonestados y cansancio (ver CAMBIOS_MISTER)
  const de11 = (t) => (t.e.jugadores || []).length > 7;
  const quedanCambios = (t, lesion = false) => t.cambios < Math.min((t.e.suplentes || []).filter(Boolean).length, de11(t) || lesion ? Infinity : CAMBIOS_MISTER.maximo) && t.banquillo.length;
  function hacerCambio(t, tit, s, motivo, desde, hasta, dibujo = false) {
    const linea = dibujo && s.pos !== 'POR' && LINEA[s.pos] !== LINEA[tit.sitio]; // cambio de dibujo: el que entra juega en su puesto
    const sitio = linea ? s.pos : tit.sitio;
    const rol = linea ? ROL_DEFECTO[sitio] : tit.rol;
    const nuevo = { ...s, sitio, rol, zona: linea ? null : tit.zona, col: linea && tit.col ? { x: tit.col.x0, x0: tit.col.x0, alto: 0 } : tit.col, valor: valorEnSitio(s, sitio, rol, t.e.tactica), inicial: tit.inicial, amarillas: 0, desgaste: 0, entro: true };
    t.campo[t.campo.indexOf(tit)] = nuevo;
    // El que entra por el marcador, si es de su línea, sigue el marcaje (con su eficacia)
    if (t.marcaje && t.marcaje.marcador === tit && !linea) Object.assign(t.marcaje, { marcador: nuevo, eficacia: eficaciaMarcaje(nuevo) });
    t.banquillo.splice(t.banquillo.indexOf(s), 1);
    t.cambios += 1;
    if (linea) {
      const efecto = LINEA[s.pos] > LINEA[tit.sitio] ? CAMBIOS_MISTER.arriesgar : CAMBIOS_MISTER.cerrar;
      const peso = CAMBIOS_MISTER.dibujo; // la táctica nueva ya cuenta: que no se disparen juntos
      t.propio *= efecto.propio ** peso; t.alRival *= efecto.rival ** peso;
    }
    const minutoCambio = minutoLibre(desde, hasta);
    entrada.set(clave(t.lado, s.nombre), minutoCambio);
    hechos.push({ minuto: minutoCambio, equipo: t.lado, tipo: 'cambio', entra: s.nombre, sale: tit.nombre, id: s.id || null, saleId: tit.id || null, motivo,
      ...(linea ? { dibujo: `${tit.sitio}>${s.pos}` } : {}) });
  }
  // Momentos clave del modo carrera (fase 3): jugadas ya resueltas fuera del motor (decisión del jugador + su azar) que
  // se añaden al final de su tramo, sin tirar del azar del partido: lo anterior sale igual y cambia lo que viene después.
  // Si el jugador ya no está en el campo en su minuto (cambiado, expulsado, lesionado) o aún no ha entrado, no cuenta.
  function momentos(t, rival, tramo) {
    for (const m of (t.e.momentos || []).filter((x) => x.tramo === tramo)) {
      const j = t.campo.find((x) => x.nombre === m.nombre);
      const entro = entrada.get(clave(t.lado, m.nombre));
      const fueraYa = hechos.some((x) => x.equipo === t.lado && x.minuto <= m.minuto && ((x.tipo === 'cambio' && x.sale === m.nombre) || ((x.tipo === 'roja' || x.tipo === 'lesion') && x.autor === m.nombre)));
      if (!j || fueraYa || (entro != null && entro >= m.minuto)) continue;
      // El rival que aparece en la jugada (sin tirar del azar del partido)
      const rivalJugada = (enJuego(rival).filter((x) => x.sitio === 'DEL' || x.sitio === 'MC')[hash(`${semilla}|${m.minuto}|r`) % Math.max(1, enJuego(rival).filter((x) => x.sitio === 'DEL' || x.sitio === 'MC').length)] || enJuego(rival)[0])?.nombre || 'el rival';
      // El compañero que nombra la jugada, si ya no está en el campo (cambio, roja o lesión), es otro de su línea
      let frase = m.frase; let autorGol = m.autorGol;
      for (const c of m.citados || []) {
        const estan = enJuego(t).filter((x) => (entrada.get(clave(t.lado, x.nombre)) ?? 0) < m.minuto);
        if (estan.some((x) => x.nombre === c.nombre)) continue;
        const otros = estan.filter((x) => x !== j && x.sitio !== 'POR'); const linea = otros.filter((x) => x.sitio === c.linea);
        const otro = (linea.length ? linea : otros)[hash(`${semilla}|${m.minuto}|c`) % Math.max(1, (linea.length ? linea : otros).length)]?.nombre;
        if (!otro) continue;
        frase = frase.replace(c.nombre, otro); if (autorGol === c.nombre) autorGol = otro;
      }
      const base = { minuto: m.minuto, frase: frase.replace('{rival}', rivalJugada), momento: { tipo: m.tipo, opcion: m.opcion, ref: m.ref, resultado: m.resultado } };
      const elegirSin = (lista, sem) => (lista.length ? lista[hash(`${sem}`) % lista.length] : null);
      if (m.resultado === 'gol') {
        const autor = autorGol ? (enJuego(t).find((x) => x.nombre === autorGol) || j) : j;
        t.goles += 1;
        goles.push({ ...base, equipo: t.lado, autor: autor.nombre, id: autor.id || null, jugada: 'momento', ...(autor !== j ? { asistencia: j.nombre } : {}) });
      } else if (m.resultado === 'gol_rival') {
        const ata = elegirSin(enJuego(rival).filter((x) => x.sitio === 'DEL' || x.sitio === 'MC'), `${semilla}|${m.minuto}|r`) || enJuego(rival)[0];
        rival.goles += 1;
        goles.push({ ...base, frase: frase.replace('{rival}', ata?.nombre || rivalJugada), equipo: rival.lado, autor: ata?.nombre || 'un rival', id: ata?.id || null, jugada: 'momento' });
      } else if (m.resultado === 'parada' || m.resultado === 'fuera') {
        t.fallos += 1; if (m.resultado === 'parada') t.paradas += 1;
        hechos.push({ ...base, equipo: t.lado, tipo: m.resultado, autor: j.nombre, ...(m.resultado === 'parada' ? { portero: porteroDe(rival) } : {}) });
      } else if (m.resultado === 'atajada') { // el portero humano para el mano a mano del rival
        const ata = elegirSin(enJuego(rival).filter((x) => x.sitio === 'DEL'), `${semilla}|${m.minuto}|a`) || enJuego(rival)[0];
        rival.fallos += 1; rival.paradas += 1;
        hechos.push({ ...base, frase: frase.replace('{rival}', ata?.nombre || 'el delantero'), equipo: rival.lado, tipo: 'parada', autor: ata?.nombre || 'un rival', portero: j.nombre });
      } else if (m.resultado === 'amarilla') {
        if (j.amarillas) { hechos.push({ ...base, frase: `${j.nombre} no se atreve a frenarle: ya tiene amarilla`, equipo: t.lado, tipo: 'momento', autor: j.nombre }); continue; }
        j.amarillas += 1; t.tarjetas += 1; t.faltas += 1;
        hechos.push({ ...base, equipo: t.lado, tipo: 'amarilla', autor: j.nombre, id: j.id || null, motivo: 'falta táctica' });
      } else {
        hechos.push({ ...base, equipo: t.lado, tipo: 'momento', autor: j.nombre });
      }
    }
  }
  /** Mejor pareja (titular, suplente) según `nota` (null = no vale). */
  function pareja(t, nota) {
    let mejor = null;
    for (const tit of enJuego(t)) {
      for (const s of t.banquillo) {
        if ((tit.sitio === 'POR') !== (s.pos === 'POR')) continue;
        const gana = valorEnSitio(s, tit.sitio, tit.rol, t.e.tactica) - tit.valor;
        // Un canterano no quita del campo a nadie mejor (28 dic): sin esto, un cambio de dibujo metía a uno de 60 por uno de 90
        if (s.cantera && gana < 0) continue;
        const n = nota(tit, s, gana);
        // En los partidos de 11, a igualdad de línea se prefiere la misma demarcación (lateral por lateral)
        const orden = n == null ? null : n + (tit.etiqueta && tit.etiqueta === s.etiqueta ? 0.5 : 0);
        if (n != null && (!mejor || orden > mejor.orden)) mejor = { tit, s, n, orden };
      }
    }
    return mejor;
  }
  /** Qué quiere hacer el míster según el marcador, su táctica, sus habilidades y las expulsiones. → { tipo, p } o null. */
  function planMister(t, rival, tramo) {
    const dif = t.goles - rival.goles; const tac = tactica(t.e.tactica).id; const h = t.e.habilidades || {};
    const ataque = 0.04 * (h.ataque || 0); const defensa = 0.04 * (h.defensa || 0);
    const menos = (t.expulsados + t.bajas) - (rival.expulsados + rival.bajas); // > 0: con uno menos que el rival
    const final = tramo === 5;
    if (dif < 0) {
      let p = final ? (dif <= -3 ? 0.3 : 0.8) : (dif <= -2 ? 0.55 : 0.3);
      if (tac === 'autobus') p -= 0.15;
      if (tac === 'presion' || tac === 'contra') p += 0.1;
      if (menos < 0) p += 0.15;
      return { tipo: 'arriesgar', p: p + ataque };
    }
    if (dif === 0) {
      if (!final) return null;
      if (tac === 'autobus' || menos > 0) return { tipo: 'amarrar', p: (t.lado === 'visitante' ? 0.45 : 0.25) + (menos > 0 ? 0.2 : 0) + defensa };
      return { tipo: 'a por el partido', p: (tac === 'equilibrada' ? 0.2 : 0.3) + (menos < 0 ? 0.2 : 0) + ataque };
    }
    if (dif >= 3) return { tipo: 'descanso', p: final ? 0.6 : 0.35 };
    let p = final ? ({ autobus: 0.85, contra: 0.5, equilibrada: 0.45 }[tac] ?? 0.35) : (tac === 'autobus' && dif === 1 ? 0.3 : 0);
    if (dif === 2) p *= 0.7;
    if (menos > 0 && p) p += 0.2;
    return p > 0 ? { tipo: 'cerrar', p: p + defensa } : null;
  }
  const decisivo = (t, tit) => goles.some((g) => g.equipo === t.lado && (g.autor === tit.nombre || g.asistencia === tit.nombre));
  // A quién no toca el míster por su cuenta (19 dic): al que aún tiene un momento clave por jugar (modo carrera: se
  // quedaba sin él sin explicación) y, salvo amonestado, al que ha entrado desde el banquillo («no estaba fino» a los 15').
  const citado = (t, tit, desde) => (t.e.citas || []).some((c) => c.nombre === tit.nombre && c.minuto >= desde);
  /** El cambio que acompaña al plan B recién puesto: uno de la línea que pide la táctica nueva por uno de otra. */
  function cambioPlanB(t, rival, tramo, desde) {
    const pide = LINEA_PLAN_B[t.planB.a];
    if (!pide || !quedanCambios(t)) return;
    const dif = Math.sign(t.goles - rival.goles);
    const minimo = MINIMO_LINEA[de11(t) ? 11 : 7];
    const cuantos = (linea) => enJuego(t).filter((j) => j.sitio === linea).length;
    let mejor = null;
    for (const s of t.banquillo.filter((x) => x.pos === pide && !x.cantera)) {
      for (const tit of enJuego(t)) {
        if (tit.sitio === 'POR' || tit.sitio === pide || cuantos(tit.sitio) <= minimo[tit.sitio]) continue;
        if (dif && Math.sign(LINEA[pide] - LINEA[tit.sitio]) === dif) continue; // perdiendo no se echa atrás; ganando no se va arriba
        if (tit.entro || citado(t, tit, desde) || marcando(tit, t) || (decisivo(t, tit) && tit.desgaste < CAMBIOS_MISTER.fundido)) continue;
        const gana = s.media - tit.valor;
        if (gana < -CAMBIOS_MISTER.pierde) continue;
        const n = gana + 2 * tit.amarillas;
        if (!mejor || n > mejor.n) mejor = { tit, s, n };
      }
    }
    // Justo después de cambiar la táctica
    if (mejor) hacerCambio(t, mejor.tit, mejor.s, 'plan B', t.planB.minuto, t.planB.minuto + 1, true);
  }
  function cambiar(t, rival, tramo, desde, hasta) {
    if (t.planBHecho === tramo) cambioPlanB(t, rival, tramo, desde);
    if (!quedanCambios(t)) return;
    const plan = planMister(t, rival, tramo);
    if (plan && r() < plan.p) {
      const sube = plan.tipo === 'arriesgar' || plan.tipo === 'a por el partido';
      const baja = plan.tipo === 'cerrar' || plan.tipo === 'amarrar';
      const p = pareja(t, (tit, s, gana) => {
        if (tit.sitio === 'POR' || tit.entro || citado(t, tit, desde)) return null;
        if (s.pos !== tit.sitio) return null; // hombre por hombre (30 dic)
        if (sube) return gana >= 0 && (s.ataque || 0) >= (tit.ataque || 0) + CAMBIOS_MISTER.perfil && !(decisivo(t, tit) && tit.desgaste < CAMBIOS_MISTER.fundido) ? tit.desgaste : null;
        if (baja) return gana >= 0 && (s.atributos?.defensa ?? 0) >= (tit.atributos?.defensa ?? 0) + CAMBIOS_MISTER.perfil ? tit.desgaste + 3 * tit.amarillas : null;
        return gana >= -8 ? tit.desgaste + 4 * tit.amarillas + (tit.media || 60) / 20 : null; // descanso
      });
      if (p) hacerCambio(t, p.tit, p.s, plan.tipo, desde, desde + 1); // pegado a la decisión: el motivo cuadra con el marcador de ese minuto
    }
    // Amonestado: si no va perdiendo, se le protege antes de que vea la segunda
    if (quedanCambios(t) && t.goles >= rival.goles) {
      const p = pareja(t, (tit, s, gana) => (tit.amarillas && !citado(t, tit, desde) && gana >= -6 && s.pos === tit.sitio ? tit.desgaste + gana : null));
      if (p && r() < Math.min(1, CAMBIOS_MISTER.amonestado * (tramo === 5 ? 1 : 0.6) * arb.protege)) hacerCambio(t, p.tit, p.s, p.tit.desgaste >= 6 ? 'amonestado y cansado' : 'amonestado', desde, hasta);
    }
    // Cansancio (o un titular sin chispa): cuanto más desgaste, más probable
    // (al portero no se le cambia por cansancio ni por «no estar fino», 19 dic: solo por lesión, roja o amonestado)
    while (quedanCambios(t)) {
      // Quien ha marcado o ha dado un gol no sale por cansancio salvo que esté fundido de verdad (19 dic, aviso del
      // usuario: marcó, fue el mejor del partido y le cambiaron «porque no estaba fino»), y nunca por «sin chispa».
      const p = pareja(t, (tit, s, gana) => (gana >= 1 && s.pos === tit.sitio && tit.sitio !== 'POR' && !tit.entro && !citado(t, tit, desde) && !(decisivo(t, tit) && tit.desgaste < CAMBIOS_MISTER.fundido) ? tit.desgaste + gana / 10 : null));
      if (!p) return;
      const c = CAMBIOS_MISTER.cansancio;
      const sinChispa = (p.tit.forma || 0) < 0 && p.n >= 3 && !decisivo(t, p.tit);
      const prob = Math.min(c.tope, Math.max(sinChispa ? 0.35 : 0, c.porPunto * (p.tit.desgaste - c.desde)));
      if (r() >= prob) return;
      hacerCambio(t, p.tit, p.s, p.tit.amarillas && p.tit.desgaste >= 6 ? 'amonestado y cansado' : sinChispa ? 'sin chispa' : 'cansado', desde, hasta);
    }
  }
  // Portero expulsado (6 dic, visto en el ensayo de la primera jornada: el equipo se quedaba sin nadie bajo palos):
  // si quedan cambios y hay portero en el banquillo, entra él por el jugador de campo más fundido; si no, se pone los
  // guantes el de campo con más portería (rinde como portero, con lo que eso supone: como mucho 25 menos que antes).
  function sinPortero(t, minuto, hasta) {
    const campo = enJuego(t).filter((j) => j.sitio !== 'POR');
    if (!campo.length) return;
    const suplente = quedanCambios(t) ? t.banquillo.find((s) => s.pos === 'POR') : null;
    if (suplente) {
      const sale = [...campo].sort((a, b) => (a.valor - a.inicial) - (b.valor - b.inicial) || a.valor - b.valor)[0];
      const m = minutoDe([[t.lado, sale.nombre]], Math.min(minuto, hasta), hasta, { tras: true });
      hacerCambio(t, sale, suplente, 'portero', m, m);
      const nuevo = t.campo.find((j) => j.entro && j.nombre === suplente.nombre);
      if (nuevo) Object.assign(nuevo, { sitio: 'POR', rol: 'portero', zona: null, col: null, valor: suplente.media || nuevo.valor });
      return;
    }
    const j = [...campo].sort((a, b) => (b.atributos?.porteria ?? 0) - (a.atributos?.porteria ?? 0) || a.valor - b.valor)[0];
    j.valor = Math.max(j.valor - 25, Math.min(j.valor, valorEnSitio(j, 'POR', 'portero', t.e.tactica)));
    j.sitio = 'POR'; j.rol = 'portero';
    hechos.push({ minuto, equipo: t.lado, tipo: 'guantes', autor: j.nombre, id: j.id || null });
  }
  // Lesiones (6 dic): ver LESION
  function lesiones(t, tramo, desde, hasta) {
    const golpes = t.golpes; t.golpes = [];
    const casos = [];
    for (const g of golpes) {
      if (r() >= LESION.entrada) continue;
      const v = elegir(enJuego(t).filter((j) => j.sitio !== 'POR' && !casos.some((c) => c.j === j)), (j) => j.ataque || 50);
      if (v) casos.push({ j: v, causa: 'entrada', desde: g });
    }
    for (const j of enJuego(t)) {
      if (casos.some((c) => c.j === j)) continue;
      const extra = tramo >= 3 ? LESION.porDesgaste * Math.max(0, (j.desgaste || 0) - LESION.desdeDesgaste) * (esp(j, 'resistencia') ? 0.5 : 1) : 0;
      if (r() < (LESION.base + extra) * (j.sitio === 'POR' ? LESION.portero : 1) * (j.riesgoLesion ?? 1)) casos.push({ j, causa: 'muscular', desde });
    }
    // Primero el minuto de cada una y luego, por orden, quién entra (el banquillo se gasta en orden)
    for (const c of casos) c.minuto = minutoDe([[t.lado, c.j.nombre]], Math.min(hasta, Math.max(desde, c.desde)), hasta, { tras: true });
    for (const c of casos.sort((a, b) => a.minuto - b.minuto)) {
      const { j, minuto } = c;
      // Quién entra: el de su línea que más rinda en su sitio (bajo palos, el portero del banquillo si lo hay)
      // (el canterano no tiene esa preferencia: solo entra antes que un cromo de otra línea si ahí rinde más)
      const linea = (s) => (LINEA[s.pos] === LINEA[j.sitio] && !s.cantera ? 1 : 0);
      // (un portero suplente solo sale al campo si no queda nadie más: antes que jugar con uno menos)
      const util = (x) => (x.pos === 'POR' && j.sitio !== 'POR' ? 0 : 1);
      const s = quedanCambios(t, true) ? [...t.banquillo]
        .sort((a, b) => linea(b) - linea(a) || util(b) - util(a) || valorEnSitio(b, j.sitio, j.rol, t.e.tactica) - valorEnSitio(a, j.sitio, j.rol, t.e.tactica))[0] : null;
      // Sin cambios: la lesión va después del último cambio del míster (que los gastó al empezar el tramo)
      // (igual si entra el portero de jugador de campo: que no parezca que quedaba otro suplente)
      const porDeCampo = !!s && s.pos === 'POR' && j.sitio !== 'POR';
      const cuando = s && !porDeCampo ? minuto : Math.max(minuto, ...hechos.filter((h) => h.tipo === 'cambio' && h.equipo === t.lado).map((h) => h.minuto));
      hechos.push({ minuto: cuando, equipo: t.lado, tipo: 'lesion', autor: j.nombre, id: j.id || null, causa: c.causa, ...(s ? {} : { sinCambio: true }) });
      if (s) {
        hacerCambio(t, j, s, 'lesion', cuando, cuando);
        // El portero suplente de jugador de campo (era el único que quedaba): la narración lo cuenta (19 dic)
        if (porDeCampo) { const c = hechos.find((h) => h.tipo === 'cambio' && h.equipo === t.lado && h.entra === s.nombre); if (c) c.deCampo = true; }
      }
      else { j.lesionado = true; t.bajas += 1; }
    }
  }
  function falta(t, rival, tramo, desde, hasta) {
    const lista = enJuego(t);
    const autor = elegir(lista, (j) => (PESO_FALTA[j.sitio] || 1) * (ROL_FALTA[j.rol] || 1) * (j.amarillas ? ROJAS.pesoAmonestado : 1) * (1 + j.desgaste / 12) * mult(-0.6, esp(j, 'limpio'))
      * (marcando(j, t) ? MARCAJE.faltas : 1) * (ENERGIA[j.energia]?.faltas ?? 1));
    if (!autor) return;
    t.faltas += 1;
    const cansado = autor.desgaste >= 5 ? 0.06 : 0;
    const intensidad = r() * 0.9 + (DUREZA[autor.sitio] || 0) + (tactica(t.e.tactica).id === 'presion' ? 0.05 : 0)
      + cansado + (tramo === 5 ? 0.05 : 0) - (autor.amarillas ? ROJAS.frenoAmonestado : 0) - 0.15 * esp(autor, 'limpio') + (marcando(autor, t) ? MARCAJE.intensidad : 0)
      + (ENERGIA[autor.energia]?.intensidad ?? 0);
    const marca = marcando(autor, t) ? t.marcaje.objetivo.nombre : null;
    const cargado = Math.min(COMPENSA.tope, Math.max(0, t.tarjetas + rival.tarjetas - COMPENSA.desde + 1) * COMPENSA.porTarjeta);
    if (intensidad < UMBRAL_TARJETA + arb.umbral + cargado) return;
    if (autor.sitio === 'POR' && autor.amarillas) return; // el portero amonestado no se juega la segunda
    t.tarjetas += 1;
    const temeraria = autor.sitio !== 'POR' && r() < (cansado ? ROJAS.temerariaCansado : ROJAS.temeraria) * arb.temeraria * (ROJAS.inicio[tramo] ?? 1);
    const minuto = minutoDe([[t.lado, autor.nombre]], desde, hasta, { tras: temeraria || !!autor.amarillas });
    const motivo = intensidad < 0.88 ? 'falta táctica' : intensidad < 0.95 ? 'entrada a destiempo' : 'entrada dura';
    if (temeraria || motivo === 'entrada dura') rival.golpes.push(minuto); // puede lesionar al rival (lesiones, al final del tramo)
    if (temeraria || autor.amarillas) {
      autor.expulsado = true; t.expulsados += 1;
      hechos.push({ minuto, equipo: t.lado, tipo: 'roja', autor: autor.nombre, id: autor.id || null, motivo: temeraria ? 'entrada temeraria' : 'segunda amarilla', ...(marca ? { marca } : {}) });
      if (autor.sitio === 'POR') sinPortero(t, minuto, hasta);
    } else {
      autor.amarillas += 1;
      hechos.push({ minuto, equipo: t.lado, tipo: 'amarilla', autor: autor.nombre, id: autor.id || null, motivo, ...(marca ? { marca } : {}) });
    }
  }
  // Quién remata más por su habilidad especial (5 dic): sin especialistas, los pesos de siempre
  const tiroEspecial = (j, tramo) => mult(0.15, esp(j, 'regate')) * mult(0.3, esp(j, 'disparo')) * mult(0.5, esp(j, 'remate'))
    * mult(j.sitio === 'MC' ? 0.6 : 0.2, esp(j, 'llegada')) * (tramo === 5 ? mult(0.5, esp(j, 'decisivo')) : 1);
  function ocasiones(t, rival, lambda, desde, hasta, tramo) {
    const tiradores = enJuego(t).filter((j) => j.sitio !== 'POR');
    const peso = (j) => (PESO_TIRO[j.sitio] || 1) * (ROL_TIRO[j.rol] || 1) * (j.ataque || 50) * (j.valor / Math.max(1, j.inicial)) * tiroEspecial(j, tramo)
      * (marcado(j, t) ? conEficacia(MARCAJE.tiro, rivalDe(t).marcaje.eficacia) : 1) * (marcando(j, t) ? MARCAJE.tiroMarcador : 1);
    const nGoles = poisson(lambda * BALON_PARADO.jugada, r);
    for (let i = 0; i < nGoles; i += 1) {
      if (levantaPie(t, rival)) continue;
      let autor = elegir(tiradores, peso);
      // Hat-trick con marcaje al hombre (17 dic): mientras le marcan, sin habilidad especial no pasa de dos goles de jugada;
      // el tercero lo marca otro (el gol no se pierde: se lo quitan a él, no al equipo)
      if (autor && marcado(autor, t) && !(autor.esp || []).length
        && goles.filter((g) => g.equipo === t.lado && g.autor === autor.nombre).length >= MARCAJE.maxGolesSinEspecial) {
        autor = elegir(tiradores.filter((j) => j !== autor), peso) || autor;
      }
      t.goles += 1;
      goles.push({ minuto: autor ? minutoDe([[t.lado, autor.nombre]], desde, hasta) : minutoLibre(desde, hasta), equipo: t.lado, autor: autor?.nombre || 'un canterano', id: autor?.id || null });
    }
    const nFallos = poisson(Math.min(1.5, lambda * 1.1 + 0.07), r);
    for (let i = 0; i < nFallos; i += 1) {
      const x = r();
      // El portero rival decide cuántos de esos tiros son paradas (6 dic: antes, el 55 % con cualquier portero)
      const meta = enJuego(rival).find((j) => j.sitio === 'POR');
      const pParada = 0.45 + 0.2 * Math.min(1, Math.max(0, ((meta?.atributos?.porteria ?? 75) - 60) / 40));
      const tipo = x < pParada ? 'parada' : x < pParada + 0.12 ? 'palo' : 'fuera';
      t.fallos += 1; if (tipo === 'parada') t.paradas += 1;
      const tirador = elegir(tiradores, peso)?.nombre || 'un canterano';
      const portero = tipo === 'parada' ? porteroDe(rival) : null;
      const quienes = [[t.lado, tirador], ...(portero ? [[rival.lado, portero]] : [])];
      hechos.push({ minuto: minutoDe(quienes, desde, hasta), equipo: t.lado, tipo, autor: tirador, ...(portero ? { portero } : {}) });
    }
  }
  // Lanzador en el campo: el elegido si sigue jugando; si no, el mejor a balón parado de los que quedan
  // Si el míster no lo elige, cada cosa la tira su especialista (5 dic): penaltis el de penaltis, faltas el de faltas
  const lanzadorDe = (t, tipo = null) => {
    const campo = enJuego(t).filter((j) => j.sitio !== 'POR' || esp({ ...j, sitio: 'X' }, 'falta') || esp({ ...j, sitio: 'X' }, 'penalti'));
    const auto = (x) => { const a = lanzadorAuto(campo.map((j) => ({ ...j, pos: j.sitio })), x); return a && campo.find((j) => j.id === a.id && j.nombre === a.nombre) || a; };
    return (t.e.lanzador && campo.find((j) => j.id === t.e.lanzador)) || auto(tipo);
  };
  const deEquipo = (t, e) => enJuego(t).reduce((m, j) => Math.max(m, esp(j, e)), 0);
  function balonParado(t, rival, lambda, desde, hasta) {
    t.lambda = (t.lambda || 0) + lambda;
    const deFalta = lanzadorDe(t, 'falta'); const dePenalti = lanzadorDe(t, 'penalti');
    // Especialistas (5 dic): el lanzador en faltas o penaltis, el portero rival parapenaltis
    // (5 dic, tras simular: un defensa especialista tiraba peor que un medio normal) el especialista tiene suelo:
    // penaltis, al menos 80 % + 8 por nivel (88 % la principal, 84 % la secundaria); faltas, como un lanzador de 75
    const nPen = esp(dePenalti, 'penalti'); const nFal = esp(deFalta, 'falta');
    const basePenalti = 0.65 + 0.25 * calidadLanzador(dePenalti);
    const pPenalti = Math.min(0.97, Math.max(0.3, (nPen ? Math.max(basePenalti, 0.8) + 0.08 * nPen : basePenalti) - 0.12 * deEquipo(rival, 'parapenaltis')));
    const baseFalta = 0.05 + 0.1 * calidadLanzador(deFalta);
    const pFalta = Math.min(0.3, (nFal ? Math.max(baseFalta, 0.1) : baseFalta) * mult(0.7, nFal));
    // Balón parado del míster (22 dic): faltas y córners, no penaltis
    const pizarraBalon = (1 + BALON_MISTER.propio * nivelHabilidad(t.e.habilidades, 'balon')) * (1 - BALON_MISTER.rival * nivelHabilidad(rival.e.habilidades, 'balon'));
    const tiro = (tipoJugada, pGol, fallos) => {
      const lanzador = tipoJugada === 'penalti' ? dePenalti : deFalta;
      const autor = lanzador?.nombre || 'un canterano';
      if (levantaPie(t, rival)) return;
      const portero = porteroDe(rival);
      if (r() < pGol) {
        t.goles += 1;
        goles.push({ minuto: minutoDe([[t.lado, autor]], desde, hasta), equipo: t.lado, autor, id: lanzador?.id || null, jugada: tipoJugada });
        return;
      }
      const x = r(); let resultado = 'fuera';
      for (const [res, p] of fallos) { if (x < p) { resultado = res; break; } }
      t.fallos += 1; if (resultado === 'parada') t.paradas += 1;
      const quienes = [[t.lado, autor], ...(resultado === 'parada' ? [[rival.lado, portero]] : [])];
      hechos.push({ minuto: minutoDe(quienes, desde, hasta), equipo: t.lado, tipo: tipoJugada === 'penalti' ? 'penalti' : 'falta_directa', autor, id: lanzador?.id || null,
        resultado, ...(resultado === 'parada' ? { portero } : {}) });
    };
    for (let i = poisson(lambda * BALON_PARADO.penaltis * mult(0.2, deEquipo(t, 'proteccion')) * arb.penaltis, r); i > 0; i -= 1) tiro('penalti', pPenalti, [['parada', 0.7], ['palo', 0.82]]);
    for (let i = poisson(lambda * BALON_PARADO.faltas * pizarraBalon, r); i > 0; i -= 1) tiro('falta', pFalta, [['parada', 0.45], ['palo', 0.6]]);
    const rematadores = enJuego(t).filter((j) => j.sitio !== 'POR');
    const corners = mult(0.12, deEquipo(t, 'cabeza')) * mult(0.2, deEquipo(t, 'centro'));
    for (let i = poisson(lambda * BALON_PARADO.corners * corners * pizarraBalon, r); i > 0; i -= 1) {
      if (levantaPie(t, rival)) continue;
      const cabeza = elegir(rematadores, (j) => (PESO_CABEZA[j.sitio] || 1) * (j.valor / Math.max(1, j.inicial)) * mult(1.5, esp(j, 'cabeza')));
      t.goles += 1;
      goles.push({ minuto: cabeza ? minutoDe([[t.lado, cabeza.nombre]], desde, hasta) : minutoLibre(desde, hasta), equipo: t.lado, autor: cabeza?.nombre || 'un canterano', id: cabeza?.id || null, jugada: 'corner' });
    }
  }

  // Habilidades especiales (5 dic): multiplican las ocasiones de su equipo o quitan al rival, con tope. Sin
  // especialistas en el campo todo da 1 y el partido sale igual que antes (no se sortea nada más).
  function especialesTramo(t, rival, tramo) {
    const tac = (x) => tactica(x.e.tactica).id;
    let propio = 1;
    for (const j of enJuego(t)) {
      const esp = (x, e) => nivelEsp(x, e) * (marcado(x, t) ? conEficacia(MARCAJE.especiales, rivalDe(t).marcaje.eficacia) : 1); // el marcado, a la mitad
      propio *= mult(0.03, esp(j, 'regate')) * mult(tac(t) === 'contra' ? 0.05 : 0.02, esp(j, 'velocidad'))
        * mult(tac(t) === 'posesion' ? 0.05 : 0.02, esp(j, 'vision')) * mult(0.02, esp(j, 'disparo')) * mult(0.02, esp(j, 'remate')) * mult(0.02, esp(j, 'llegada'))
        * mult(tac(t) === 'posesion' ? 0.02 : 0, esp(j, 'pies'))
        * (tramo >= 4 && t.goles < rival.goles ? mult(0.06, esp(j, 'liderazgo')) : 1) * (tramo === 5 ? mult(0.08, esp(j, 'decisivo')) : 1);
    }
    let quita = 1;
    for (const j of enJuego(rival)) {
      quita *= mult(-0.03, esp(j, 'muro')) * mult(tac(rival) === 'presion' ? -0.05 : -0.03, esp(j, 'recuperador')) * mult(-0.02, esp(j, 'pies'));
    }
    return Math.min(TOPE_ESPECIALES.propio, propio) * Math.max(TOPE_ESPECIALES.rival, quita);
  }
  /** Reflejos del portero rival: solo en jugada (los balones parados ya llevan su parapenaltis). */
  const porteroRival = (t) => mult(-0.05, deEquipo(t === L ? V : L, 'reflejos'));

  TRAMOS.forEach(([desde, hasta], tramo) => {
    for (const t of [L, V]) {
      // La presión alta sin piernas (encaje < 50 %) cansa antes: desde el tramo 31-45 en vez del descanso
      const primerTramo = tactica(t.e.tactica).id === 'presion' && (t.e.encaje ?? 50) < 50 ? 2 : 3;
      if (tramo < primerTramo) continue;
      for (const j of enJuego(t)) {
        const d = 1 + Math.floor(r() * 3) + ((j.forma || 0) < 0 ? 1 : 0) + (j.amarillas ? 1 : 0) + calor + (ROL_CANSA.has(j.rol) && tramo >= 4 ? 1 : 0)
          + (t.e.cansancio || 0) // entrenamiento intenso esa semana
          - FISICO * nivelHabilidad(t.e.habilidades, 'fisico') // Preparación física del míster (22 dic)
          + (j.energia === 'tope' ? 1 : j.energia === 'dosificar' && tramo % 2 ? -1 : 0) // modo carrera: energía del partido
          + (j.tocado ? 2 : 0) // modo carrera: tocado del entrenamiento, se funde
          + (marcando(j, t) && tramo % 2 === 1 ? MARCAJE.desgaste : 0); // el que marca al hombre corre más (46-60 y 76-90)
        if (j.entro && tramo === 3) continue;
        const aguanta = esp(j, 'resistencia'); // resistencia (5 dic): un punto menos por tramo (la secundaria, uno de cada dos)
        const dd = Math.max(0, d - (aguanta >= 1 || (aguanta > 0 && tramo % 2) ? 1 : 0));
        j.desgaste += dd; j.valor -= dd;
      }
    }
    // Órdenes del capitán en directo (modo carrera, fase 3): en el descanso (46') y en el 76', táctica y/o un cambio.
    // Van al empezar el tramo: lo jugado antes no cambia (mismas tiradas), y ese tramo el míster automático no cambia.
    let cambioOrden = false;
    for (const t of [L, V]) {
      const o = t.e.ordenes?.[tramo];
      if (!o) continue;
      t.ordenDada = tramo;
      if (o.tactica && o.tactica !== t.e.tactica) {
        const de = t.e.tactica;
        t.e = { ...t.e, tactica: o.tactica, encaje: o.encaje ?? t.e.encaje };
        t.planB = { minuto: desde, de, a: o.tactica, cuando: 'capitan' };
        hechos.push({ minuto: desde, equipo: t.lado, tipo: 'tactica', de, a: o.tactica, nombre: tactica(o.tactica).nombre, cuando: 'capitan' });
        cambioOrden = true;
      }
      if (o.cambio && quedanCambios(t)) {
        const tit = enJuego(t).find((j) => j.nombre === o.cambio.sale);
        const s2 = t.banquillo.find((j) => j.nombre === o.cambio.entra);
        if (tit && s2 && (tit.sitio === 'POR') === (s2.pos === 'POR')) hacerCambio(t, tit, s2, 'decisión del capitán', desde, desde + 1);
      }
    }
    if (cambioOrden) [fL, fV] = topeMister(factorOcasiones(L.e, V.e, condiciones), factorOcasiones(V.e, L.e, condiciones));
    // Tocado (modo carrera: entrenamiento específico): no aguanta el partido; en el 61' sale si queda un cambio
    if (tramo === 4) {
      for (const t of [L, V]) {
        for (const j of enJuego(t).filter((x) => x.tocado && !x.entro)) {
          if (!quedanCambios(t)) break;
          const s2 = [...t.banquillo].filter((x) => (x.pos === 'POR') === (j.sitio === 'POR'))
            .sort((a, b) => (LINEA[b.pos] === LINEA[j.sitio]) - (LINEA[a.pos] === LINEA[j.sitio]) || valorEnSitio(b, j.sitio, j.rol, t.e.tactica) - valorEnSitio(a, j.sitio, j.rol, t.e.tactica))[0];
          if (s2) hacerCambio(t, j, s2, 'tocado', desde, desde + 1);
        }
      }
    }
    // Plan B (6 dic): si se cumple su condición al empezar su tramo, el equipo pasa a la otra táctica (con su encaje)
    // y la pizarra de lo que queda se recalcula. Va antes de los cambios: el míster ya decide con la táctica nueva.
    let cambioPlan = false;
    for (const [t, rival] of [[L, V], [V, L]]) {
      const plan = t.e.planB;
      if (!plan || (t.planB && t.planB.cuando !== 'capitan') || t.planBHecho || tramo !== (plan.minuto === 76 ? 5 : 4) || !cumplePlanB(plan, t.goles - rival.goles)) continue;
      t.planBHecho = tramo;
      const de = t.e.tactica;
      t.e = { ...t.e, tactica: plan.tactica, encaje: plan.encaje ?? t.e.encaje, familiaridad: plan.familiaridad ?? null };
      t.planB = { minuto: minutoLibre(desde, desde + 1), de, a: plan.tactica, cuando: plan.cuando };
      hechos.push({ minuto: t.planB.minuto, equipo: t.lado, tipo: 'tactica', de, a: plan.tactica, nombre: tactica(plan.tactica).nombre, cuando: plan.cuando });
      cambioPlan = true;
    }
    if (cambioPlan) [fL, fV] = topeMister(factorOcasiones(L.e, V.e, condiciones), factorOcasiones(V.e, L.e, condiciones));
    if (tramo >= 4) { if (L.ordenDada !== tramo) cambiar(L, V, tramo, desde, desde + 8); if (V.ordenDada !== tramo) cambiar(V, L, tramo, desde, desde + 8); }
    const ratio = fuerza(L) / fuerza(V);
    const desgasteMedio = (t) => { const js = enJuego(t); return js.reduce((m, j) => m + (j.desgaste || 0), 0) / Math.max(1, js.length); };
    const piernas = (t, rival) => (tramo >= 3 ? Math.min(1 + CANSANCIO_RIVAL.tope, Math.max(1 - CANSANCIO_RIVAL.tope, 1 + CANSANCIO_RIVAL.porPunto * (desgasteMedio(rival) - desgasteMedio(t)))) : 1);
    // Modo carrera: los momentos clave son ocasiones de verdad, así que el motor genera menos (por equipo)
    const fg0 = condiciones?.factorGoles ?? 1;
    const fgL = typeof fg0 === 'object' ? fg0.local ?? 1 : fg0; const fgV = typeof fg0 === 'object' ? fg0.visitante ?? 1 : fg0;
    // Colocación en la pizarra (29 dic, colocacion.js): zonas y altura de la defensa, con los que siguen en el campo.
    // Si nadie ha movido una ficha, 1.
    const colL = efectoColocacion(enJuego(L), enJuego(V), tactica(L.e.tactica).id).factor;
    const colV = efectoColocacion(enJuego(V), enJuego(L), tactica(V.e.tactica).id).factor;
    const lambdaL = Math.min(GOLES.lambdaMax, Math.max(0.3, (1.35 * ratio ** GOLES.exponente + 0.15) * fL)) / 6 * especialesTramo(L, V, tramo) * PESO_TRAMO[tramo] * piernas(L, V) * L.propio * V.alRival * aficion(tramo) * fgL * colL;
    const lambdaV = Math.min(GOLES.lambdaMax, Math.max(0.3, (1.35 / ratio ** GOLES.exponente) * fV)) / 6 * especialesTramo(V, L, tramo) * PESO_TRAMO[tramo] * piernas(V, L) * V.propio * L.alRival * fgV * colV;
    // Marcaje al hombre: al equipo del marcado le cuesta más generar
    const conMarca = (t) => (marcaActiva(rivalDe(t)) ? conEficacia(MARCAJE.rival, rivalDe(t).marcaje.eficacia) : 1);
    ocasiones(L, V, lambdaL * porteroRival(L) * conMarca(L), desde, hasta, tramo);
    ocasiones(V, L, lambdaV * porteroRival(V) * conMarca(V), desde, hasta, tramo);
    balonParado(L, V, lambdaL, desde, hasta);
    balonParado(V, L, lambdaV, desde, hasta);
    for (const [t, rival] of [[L, V], [V, L]]) {
      const pierde = t.goles < rival.goles && tramo >= 4 ? 1.25 : 1;
      const n = poisson(1.6 * (AGRESIVIDAD[tactica(t.e.tactica).id] || 1) * pierde * mult(0.15, deEquipo(rival, 'proteccion')), r);
      for (let i = 0; i < n; i += 1) falta(t, rival, tramo, desde, hasta);
    }
    lesiones(L, tramo, desde, hasta); lesiones(V, tramo, desde, hasta);
    momentos(L, V, tramo); momentos(V, L, tramo);
  });

  goles.sort((a, b) => a.minuto - b.minuto);
  let gl = 0; let gv = 0;
  for (const g of goles) { if (g.equipo === 'local') gl += 1; else gv += 1; g.marcador = `${gl}-${gv}`; }
  hechos.sort((a, b) => a.minuto - b.minuto);
  const golesL = L.goles; const golesV = V.goles;
  const ganador = golesL > golesV ? L : golesV > golesL ? V : null;
  // Cómo fue cada acción (6 dic, acciones.js): por la táctica, el rol y la habilidad del jugador, el cansancio y el
  // marcador; con su propio azar (no cambia el partido)
  describirAcciones({ goles, hechos, eq: { local: { e: local, campo: L.campo, planB: L.planB }, visitante: { e: visitante, campo: V.campo, planB: V.planB } } }, semilla);
  // Asistencias (30 dic, asistencias.js): quién dio el pase de cada gol; con su propio azar y solo en los partidos de 7
  // (en el modo carrera las dan los momentos clave). Antes del MVP porque cuentan en la nota.
  ponerAsistencias({ goles, hechos, equipos: { local: { jugadores: local.jugadores, campo: L.campo }, visitante: { jugadores: visitante.jugadores, campo: V.campo } } }, semilla);
  // MVP (19 dic, a petición del usuario): la mejor nota del ganador (en un empate, de los dos equipos), no siempre el
  // máximo goleador: cuentan también asistencias, momentos clave, paradas, portería a cero… (elegirMvp en notas.js).
  // Antes, en un empate salía el goleador de cualquiera de los dos pero siempre como del local.
  const elegido = elegirMvp({ equipos: { local: { jugadores: local.jugadores, suplentes: local.suplentes }, visitante: { jugadores: visitante.jugadores, suplentes: visitante.suplentes } }, goles, hechos },
    ganador ? ganador.lado : null);
  const equipoMvp = elegido?.equipo === 'visitante' ? V : elegido ? L : (ganador || L);
  const jugaron = [...(equipoMvp.e.jugadores || []), ...equipoMvp.campo.filter((j) => j.entro), ...(equipoMvp.e.suplentes || [])]; // el suplente que entró y luego se lesionó ya no está en el campo
  const mvp0 = elegido ? jugaron.find((j) => j && j.nombre === elegido.nombre) || { nombre: elegido.nombre } : null;
  const limpiar = ({ col, valor, inicial, desgaste, amarillas, sitio, entro, expulsado, lesionado, marca, puestos, ...resto }) => resto; // eslint-disable-line no-unused-vars
  const mvp = mvp0 ? { ...limpiar(mvp0), equipo: equipoMvp.lado } : null;
  const pesoPosesion = { posesion: 8, presion: 3, contra: -5, autobus: -8 };
  const posesion = Math.round(Math.min(70, Math.max(30, 50 + (Math.max(20, local.puntuacion || 60) / Math.max(20, visitante.puntuacion || 60) - 1) * 25
    + ((pesoPosesion[tactica(local.tactica).id] || 0) - (pesoPosesion[tactica(visitante.tactica).id] || 0)) / 2 + (r() - 0.5) * 6 - 4 * (L.expulsados + L.bajas - V.expulsados - V.bajas))));
  const extra = () => Math.floor(r() * 4);
  const estadisticas = {
    posesion: [posesion, 100 - posesion],
    tiros: [golesL + L.fallos + extra(), golesV + V.fallos + extra()],
    aPuerta: [golesL + L.paradas, golesV + V.paradas],
    faltas: [L.faltas, V.faltas],
    tarjetas: [L.tarjetas, V.tarjetas],
    // Córners: los que acabaron en gol más los demás (más cuanto más ataca el equipo)
    corners: [L, V].map((t) => goles.filter((g) => g.equipo === t.lado && g.jugada === 'corner').length + poisson(Math.min(8, 2 + 2.2 * (t.lambda || 0)), r)),
  };
  const expulsion = hechos.find((h) => h.tipo === 'roja');
  const cambiosClave = hechos.filter((h) => h.tipo === 'cambio');
  // Más jugadas en la narración de los partidos de 11 (12 dic, narracion.js): córners y faltas que ya contaban las
  // estadísticas; con su propio azar, no cambia el partido
  narrarJugadas({ goles, hechos, estadisticas, equipos: { local: { jugadores: local.jugadores, campo: L.campo, tactica: tactica(L.e.tactica).id }, visitante: { jugadores: visitante.jugadores, campo: V.campo, tactica: tactica(V.e.tactica).id } } }, semilla);
  // Crónica (5 dic): bolsas de frases por situación en cronica.js, con su propio azar (no cambia el partido)
  const golFalta = goles.find((g) => g.jugada === 'falta');
  const quien = (nombre) => [...L.campo, ...V.campo].find((j) => j.nombre === nombre);
  const penaltiParado = hechos.find((h) => h.tipo === 'penalti' && h.resultado === 'parada');
  const golSup = cambiosClave.length ? goles.find((g) => cambiosClave.some((c) => c.entra === g.autor && c.equipo === g.equipo && c.minuto < g.minuto)) : null;
  const resumen = cronicaPartido({
    local, visitante, golesL, golesV, goles, hechos, estadisticas, expulsion, golFalta, golSup, penaltiParado,
    lesiones: hechos.filter((h) => h.tipo === 'lesion'),
    arbitro: condiciones?.arbitro || null, publico: ocupacion != null ? { total: condiciones.espectadores, ocupacion } : null,
    // Marcaje al hombre (6 dic): qué hizo el marcado (goles y tiros) y si el marcador acabó amonestado o expulsado
    marcajes: [L, V].filter((t) => t.marcaje).map((t) => {
      const obj = t.marcaje.objetivo.nombre; const otro = rivalDe(t).lado; const m = t.marcaje.marcador.nombre;
      return { equipo: t.lado, marcador: m, objetivo: obj, goles: goles.filter((g) => g.equipo === otro && g.autor === obj).length,
        tiros: hechos.filter((h) => h.equipo === otro && h.autor === obj && ['parada', 'palo', 'fuera', 'penalti', 'falta_directa'].includes(h.tipo)).length,
        roja: hechos.some((h) => h.tipo === 'roja' && h.equipo === t.lado && h.autor === m) };
    }),
    faltaEspecialista: !!golFalta && !!esp({ ...quien(golFalta.autor), expulsado: false }, 'falta'),
    parapenaltis: !!penaltiParado && !!esp({ ...quien(penaltiParado.portero), expulsado: false, sitio: 'POR' }, 'parapenaltis'),
  }, semilla);
  return {
    v: 2, tacticas: { local: local.tactica || null, visitante: visitante.tactica || null }, resumen: resumen + lineaCondiciones(condiciones, local, visitante),
    ...(condiciones ? { condiciones: condicionesLimpias(condiciones) } : {}),
    ...(local.encaje != null || visitante.encaje != null ? { encaje: { local: local.encaje ?? null, visitante: visitante.encaje ?? null } } : {}),
    ...(local.moral != null || visitante.moral != null ? { moral: { local: local.moral ?? null, visitante: visitante.moral ?? null } } : {}),
    local: local.id, visitante: visitante.id, golesLocal: golesL, golesVisitante: golesV, goles, mvp, hechos, estadisticas,
  };
}

/**
 * Clasificación a partir de las jornadas jugadas. nombres = { id: nombreEquipo }.
 * ventajas = { id: { pts, pj, g, e, p, gf, gc } }: balance con el que empieza quien entró con la temporada empezada.
 */
export function clasificacion(miembros, jornadas, nombres, ventajas = {}) {
  const base = (id) => { const v = ventajas[id] || {}; return { pts: v.pts || 0, pj: v.pj || 0, g: v.g || 0, e: v.e || 0, p: v.p || 0, gf: v.gf || 0, gc: v.gc || 0 }; };
  const t = Object.fromEntries(miembros.map((id) => [id, { id, equipo: nombres[id] || 'Equipo', ...base(id) }]));
  for (const j of jornadas) {
    for (const p of j.partidos || []) {
      const a = t[p.local]; const b = t[p.visitante];
      if (!a || !b) continue;
      a.pj += 1; b.pj += 1; a.gf += p.golesLocal; a.gc += p.golesVisitante; b.gf += p.golesVisitante; b.gc += p.golesLocal;
      if (p.golesLocal > p.golesVisitante) { a.g += 1; b.p += 1; a.pts += 3; }
      else if (p.golesLocal < p.golesVisitante) { b.g += 1; a.p += 1; b.pts += 3; }
      else { a.e += 1; b.e += 1; a.pts += 1; b.pts += 1; }
    }
  }
  return Object.values(t).map((x) => ({ ...x, dg: x.gf - x.gc }))
    .sort((a, b) => b.pts - a.pts || b.dg - a.dg || b.gf - a.gf || a.equipo.localeCompare(b.equipo))
    .map((x, i) => ({ ...x, posicion: i + 1 }));
}

/**
 * Trofeos de equipo de una temporada (no hay premios individuales: las alineaciones cambian cada semana).
 * goleador = más goles a favor, defensa = menos goles en contra (con el balance de la tabla, como los puntos),
 * racha = más partidos seguidos sin perder (solo partidos jugados). A igualdad, el mejor clasificado.
 * tabla = clasificacion(…) (con id); jornadas = las de esa temporada. → { goleador, defensa, racha } con { id, equipo, valor } o null.
 */
export function trofeosTemporada(tabla, jornadas) {
  if (!tabla.length || !jornadas.length) return null;
  const primero = (cmp) => [...tabla].sort((a, b) => cmp(a, b) || a.posicion - b.posicion)[0];
  const goleador = primero((a, b) => b.gf - a.gf);
  const defensa = primero((a, b) => a.gc - b.gc);
  const ids = new Set(tabla.map((x) => x.id));
  const actual = {};
  const mejor = {};
  for (const j of [...jornadas].sort((a, b) => String(a.semana).localeCompare(String(b.semana)))) {
    for (const p of j.partidos || []) {
      for (const [id, gf, gc] of [[p.local, p.golesLocal, p.golesVisitante], [p.visitante, p.golesVisitante, p.golesLocal]]) {
        if (!ids.has(id)) continue;
        actual[id] = gf >= gc ? (actual[id] || 0) + 1 : 0;
        mejor[id] = Math.max(mejor[id] || 0, actual[id]);
      }
    }
  }
  const racha = primero((a, b) => (mejor[b.id] || 0) - (mejor[a.id] || 0));
  const t = (x, valor) => ({ id: x.id, equipo: x.equipo, valor });
  return { goleador: t(goleador, goleador.gf), defensa: t(defensa, defensa.gc), racha: t(racha, mejor[racha.id] || 0) };
}

const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function codigoLiga(rnd = Math.random) {
  let c = '';
  for (let i = 0; i < 6; i += 1) c += LETRAS[Math.floor(rnd() * LETRAS.length)];
  return c;
}
