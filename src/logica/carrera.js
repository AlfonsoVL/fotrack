// Modo carrera (7 dic, a petición del usuario; rama `carrera`). Cada participante es UN futbolista de un club que
// fundan entre amigos (hasta 16, fútbol 11). Con los retos diarios gana puntos y los gasta en mejorar sus atributos
// según su demarcación. Fase 1: club, futbolista, puntos y mejoras (la liga contra 9 equipos automáticos llega en la 2).
// Funciones puras: sirven en el servidor, la demo y la pantalla.

import { puntosReto } from './duelo.js';
import { avatarPorDefecto } from './avatarEntrenador.js';

import { paisValido, paisDe } from './carreraSeleccion.js';
export const MAX_PLANTILLA = 16; // 11 titulares + 5 suplentes humanos (decidido con el usuario)
// Demarcaciones (7 dic, decidido con el usuario: con solo 4 posiciones el reparto del club decidía la formación).
// Cada futbolista tiene una principal (rinde al 100 %) y una secundaria afín (−2 de media); fuera de las dos, la
// penalización crece con la distancia (`PENALIZACION`). `linea` es la del motor del partido (POR, DEF, MC, DEL).
export const DEMARCACIONES = ['POR', 'DFC', 'LAT', 'MCD', 'MC', 'EXT', 'MCO', 'DC'];
export const POSICIONES = DEMARCACIONES; // nombre antiguo
export const NOMBRE_POSICION = { POR: 'Portero', DFC: 'Central', LAT: 'Lateral', MCD: 'Pivote', MC: 'Medio', EXT: 'Extremo', MCO: 'Mediapunta', DC: 'Delantero centro' };
export const NOMBRE_PLURAL = { POR: 'Porteros', DFC: 'Centrales', LAT: 'Laterales', MCD: 'Pivotes', MC: 'Medios', EXT: 'Extremos', MCO: 'Mediapuntas', DC: 'Delanteros centro' };
export const LINEA = { POR: 'POR', DFC: 'DEF', LAT: 'DEF', MCD: 'MC', MC: 'MC', EXT: 'MC', MCO: 'MC', DC: 'DEL' };
// Secundarias con sentido para cada principal (lateral ↔ carrilero o extremo, mediapunta ↔ falso 9…)
export const SECUNDARIAS = { POR: [], DFC: ['MCD', 'LAT'], LAT: ['EXT', 'DFC'], MCD: ['DFC', 'MC'], MC: ['MCD', 'MCO'], EXT: ['LAT', 'MCO', 'DC'], MCO: ['MC', 'DC', 'EXT'], DC: ['MCO', 'EXT'] };
// Orden en el campo (de atrás adelante) para medir distancias entre demarcaciones
const ESCALON = { POR: 0, DFC: 1, LAT: 1.5, MCD: 2, MC: 2.5, EXT: 3, MCO: 3.2, DC: 4 };
export const SEGUNDA = 2; // lo que se pierde en la secundaria
export const PIES = ['diestro', 'zurdo', 'ambidiestro'];
export const NOMBRE_PIE = { diestro: 'Diestro', zurdo: 'Zurdo', ambidiestro: 'Ambidiestro' };
// Atributos (7 dic, a petición del usuario: «más atributos según la posición»; antes eran 5 genéricos). Cada demarcación
// los pesa a su manera en la media (`PESOS`); el motor del partido recibe ataque, creación, defensa y portería
// calculados con ellos (`atributosMotor` en carreraLiga.js) y, desde 80, algunos dan una habilidad especial
// (`ESPECIAL_DE`). En los momentos clave cada opción usa el suyo (`TIPOS` en carreraMomentos.js).
export const ATRIBUTOS = ['tiro', 'regate', 'velocidad', 'pase', 'vision', 'cabeza', 'entrada', 'colocacion', 'porteria', 'fisico'];
export const NOMBRE_ATRIBUTO = { tiro: 'Tiro', regate: 'Regate', velocidad: 'Velocidad', pase: 'Pase', vision: 'Visión de juego', cabeza: 'Juego de cabeza',
  entrada: 'Entrada', colocacion: 'Colocación', porteria: 'Portería', fisico: 'Físico' };
export const ICONO_ATRIBUTO = { tiro: 'target', regate: 'footprints', velocidad: 'wind', pase: 'share-2', vision: 'eye', cabeza: 'circle-dot',
  entrada: 'boot', colocacion: 'shield', porteria: 'hand', fisico: 'zap' };
export const TEXTO_ATRIBUTO = {
  tiro: 'Definir y chutar: mano a mano, de lejos, penaltis y faltas.',
  regate: 'Irse de su par en el uno contra uno.',
  velocidad: 'Llegar antes: contraataques y desmarques.',
  pase: 'Pase seguro, centros y balones atrás.',
  vision: 'Ver el pase que nadie ve: el pase filtrado.',
  cabeza: 'Remates de cabeza y balones aéreos en las dos áreas.',
  entrada: 'Robar el balón sin hacer falta.',
  colocacion: 'Estar en el sitio: anticiparse y temporizar.',
  porteria: 'Paradas, salidas y mano a mano.',
  fisico: 'Aguanta el partido: se cansa menos y se lesiona menos.',
};

// Cuánto cuenta cada atributo en la media según la demarcación (suman 1)
export const PESOS = {
  POR: { porteria: 0.7, colocacion: 0.1, pase: 0.1, fisico: 0.1 },
  DFC: { entrada: 0.3, colocacion: 0.3, cabeza: 0.15, fisico: 0.15, pase: 0.05, velocidad: 0.05 },
  LAT: { entrada: 0.2, velocidad: 0.2, colocacion: 0.15, pase: 0.15, fisico: 0.15, regate: 0.05, vision: 0.05, cabeza: 0.05 },
  MCD: { entrada: 0.25, pase: 0.25, colocacion: 0.2, fisico: 0.15, vision: 0.1, cabeza: 0.05 },
  MC: { pase: 0.3, vision: 0.25, fisico: 0.15, regate: 0.1, tiro: 0.1, entrada: 0.1 },
  EXT: { regate: 0.25, velocidad: 0.25, pase: 0.15, tiro: 0.15, fisico: 0.1, vision: 0.1 },
  MCO: { vision: 0.3, pase: 0.2, regate: 0.2, tiro: 0.2, fisico: 0.1 },
  DC: { tiro: 0.4, velocidad: 0.15, cabeza: 0.15, regate: 0.1, vision: 0.1, fisico: 0.1 },
};
// Atributos de partida: 58 en lo de campo (20 de portería; el portero, 50 y 60 de portería) y lo que pesa en su
// posición sube por igual hasta dar media 65
export const BASE = Object.fromEntries(DEMARCACIONES.map((d) => {
  const w = PESOS[d];
  const b = Object.fromEntries(ATRIBUTOS.map((a) => [a, d === 'POR' ? (a === 'porteria' ? 60 : 50) : (a === 'porteria' ? 20 : 58)]));
  const media = Object.keys(w).reduce((t, a) => t + w[a] * b[a], 0);
  const suma2 = Object.values(w).reduce((t, x) => t + x * x, 0);
  for (const a of Object.keys(w)) b[a] = Math.round(b[a] + ((65 - media) * w[a]) / suma2); // más a lo que más pesa
  return [d, b];
}));
export const MAX_ATRIBUTO = 99;

/** Lo que cuesta subir un atributo de `v` a `v + 1`: 1 hasta 70, 2 hasta 78, 3 hasta 86, 4 hasta 94 y 5 después. */
export const costeSubir = (v) => Math.max(1, Math.floor((v - 55) / 8));
/** Lo que cuesta llevar un atributo de `desde` a `hasta`. */
export function costeTramo(desde, hasta) {
  let c = 0;
  for (let v = desde; v < hasta; v += 1) c += costeSubir(v);
  return c;
}

const posicionValida = (p) => (DEMARCACIONES.includes(p) ? p : 'MC');
const secundariaValida = (p, s2) => (SECUNDARIAS[posicionValida(p)].includes(s2) ? s2 : SECUNDARIAS[posicionValida(p)][0] || null);
/** Mejoras guardadas limpias: { atributo: n ≥ 0 } solo con atributos conocidos. */
export function mejorasLimpias(m) {
  const out = {};
  // Desde el entrenamiento específico (7 dic) pueden llevar medios puntos: se guardan con dos decimales y el atributo
  // cuenta la parte entera
  for (const a of ATRIBUTOS) { const n = Math.round((Number(m?.[a]) || 0) * 100) / 100; if (n > 0) out[a] = n; }
  return out;
}
/** Atributos de un futbolista: los de partida de su posición + lo mejorado (como mucho 99). */
export function atributosDe(posicion, mejoras) {
  const b = BASE[posicionValida(posicion)]; const m = mejorasLimpias(mejoras);
  return Object.fromEntries(ATRIBUTOS.map((a) => [a, Math.min(MAX_ATRIBUTO, Math.floor(b[a] + (m[a] || 0)))]));
}
/** Media con los pesos de su demarcación. */
export function mediaDe(posicion, atributos) {
  const p = PESOS[posicionValida(posicion)];
  return Math.round(ATRIBUTOS.reduce((s, a) => s + (p[a] || 0) * (atributos[a] || 0), 0));
}
/**
 * Media de un futbolista jugando en la demarcación `sitio`: con los pesos de ese sitio y, si no es la suya, lo que pierde
 * (secundaria: su media −2; fuera: la menor entre su media y la de ese sitio, menos 4 por escalón de distancia, mínimo 5; un jugador de campo en la portería o un portero fuera, −25).
 */
export function mediaEnSitio(f, sitio) {
  const p = posicionValida(f.posicion); const a = atributosDe(p, f.mejoras);
  if (sitio === p) return mediaDe(p, a);
  const propia = mediaDe(p, a);
  if (sitio === f.secundaria) return Math.max(1, propia - SEGUNDA); // polivalente: rinde casi como en la suya
  const alli = Math.min(propia, mediaDe(sitio, a));
  if (sitio === 'POR' || p === 'POR') return Math.max(1, alli - 25);
  return Math.max(1, alli - Math.max(5, Math.round(4 * Math.abs(ESCALON[sitio] - ESCALON[p]) + 3)));
}
/** Qué es ese sitio para el futbolista: 'principal' | 'secundaria' | 'fuera'. */
export const encajeSitio = (f, sitio) => (sitio === f.posicion ? 'principal' : sitio === f.secundaria ? 'secundaria' : 'fuera');

/**
 * Puntos gastados: lo que costó cada mejora desde el valor de partida de la posición en que se hizo. Como se pagan al
 * mejorar, se guardan aparte (`gastados`) para que un cambio de posición entre temporadas no los recalcule.
 */
export const gastoMejora = (posicion, mejoras, atributo, cuantos = 1) => {
  const v = atributosDe(posicion, mejoras)[atributo];
  return costeTramo(v, Math.min(MAX_ATRIBUTO, v + cuantos));
};

/** Puntos ganados con los retos: [{ estado, intentos, nivel, fecha }] → total y por día (para el desglose). */
export function puntosCarrera(partidas) {
  const dias = (partidas || []).map((p) => ({ fecha: p.fecha, nivel: p.nivel, estado: p.estado, intentos: p.intentos, puntos: puntosReto(p) }))
    .sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
  return { total: dias.reduce((s, d) => s + d.puntos, 0), dias };
}

/** Vista de un futbolista de la carrera para la pantalla. */
export function futbolistaVista(f, { yo = false, capitan = false, puntos = null } = {}) {
  const atributos = atributosDe(f.posicion, f.mejoras);
  const v = {
    nombre: f.nombre, posicion: posicionValida(f.posicion), secundaria: secundariaValida(f.posicion, f.secundaria), pie: PIES.includes(f.pie) ? f.pie : 'diestro', avatar: f.avatar || null,
    pais: paisValido(f.pais), bandera: paisDe(f.pais).bandera, paisElegido: !!f.pais,
    atributos, media: mediaDe(f.posicion, atributos), soyYo: yo, capitan, unido: f.unido || null, ref: f.ref || null,
  };
  if (puntos) {
    const gastados = Math.max(0, Number(f.gastados) || 0);
    v.puntos = { ganados: puntos.total, gastados, disponibles: Math.max(0, puntos.total - gastados), dias: puntos.dias.slice(0, 14) };
    v.siguiente = Object.fromEntries(ATRIBUTOS.map((a) => [a, atributos[a] >= MAX_ATRIBUTO ? null : costeSubir(atributos[a])]));
  }
  return v;
}

const limpio = (t, max) => String(t || '').replace(/[<>{}[\]"\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
/** Datos de un futbolista que se pueden guardar. */
export function futbolistaLimpio({ nombre, posicion, secundaria, pie, pais } = {}) {
  return { nombre: limpio(nombre, 22), posicion: posicionValida(posicion), secundaria: secundariaValida(posicion, secundaria), pie: PIES.includes(pie) ? pie : 'diestro', pais: paisValido(pais) };
}
/** Nombre del club de la carrera. */
export const nombreClubLimpio = (t) => limpio(t, 28);

// Prendas para el futbolista: camisetas (sin traje ni abrigo, que son del míster)
export const ROPA_FUTBOLISTA = ['lisa', 'v-pecho', 'franja-pecho', 'mangas', 'retro', 'portero'];
/** Cara de partida del futbolista: la del míster por defecto, con la camiseta del club. */
export function avatarFutbolistaPorDefecto(semilla, colores) {
  const [c1, c2] = colores?.length ? colores : ['#d6202a', '#ffffff'];
  return { ...avatarPorDefecto(semilla, colores), ropa: 'lisa', colores: [c1, c2, c2], iniciales: '' };
}
