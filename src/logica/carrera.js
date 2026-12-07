// Modo carrera (7 dic, a petición del usuario; rama `carrera`). Cada participante es UN futbolista de un club que
// fundan entre amigos (hasta 16, fútbol 11). Con los retos diarios gana puntos y los gasta en mejorar sus atributos
// según su demarcación. Fase 1: club, futbolista, puntos y mejoras (la liga contra 9 equipos automáticos llega en la 2).
// Funciones puras: sirven en el servidor, la demo y la pantalla.

import { puntosReto } from './duelo.js';
import { avatarPorDefecto } from './avatarEntrenador.js';

export const MAX_PLANTILLA = 16; // 11 titulares + 5 suplentes humanos (decidido con el usuario)
export const POSICIONES = ['POR', 'DEF', 'MC', 'DEL'];
export const NOMBRE_POSICION = { POR: 'Portero', DEF: 'Defensa', MC: 'Centrocampista', DEL: 'Delantero' };
export const PIES = ['diestro', 'zurdo', 'ambidiestro'];
export const NOMBRE_PIE = { diestro: 'Diestro', zurdo: 'Zurdo', ambidiestro: 'Ambidiestro' };

export const ATRIBUTOS = ['porteria', 'defensa', 'creacion', 'ataque', 'fisico'];
export const NOMBRE_ATRIBUTO = { porteria: 'Portería', defensa: 'Defensa', creacion: 'Creación', ataque: 'Ataque', fisico: 'Físico' };
export const ICONO_ATRIBUTO = { porteria: 'hand', defensa: 'shield', creacion: 'share-2', ataque: 'target', fisico: 'zap' };
export const TEXTO_ATRIBUTO = {
  porteria: 'Paradas, salidas y penaltis.',
  defensa: 'Robar, anticiparse y no dejar pasar.',
  creacion: 'Pases, visión y llevar el balón.',
  ataque: 'Remate, desmarque y gol.',
  fisico: 'Aguanta el partido: se cansa menos al final.',
};

// Cuánto cuenta cada atributo en la media según la demarcación (suman 1)
export const PESOS = {
  POR: { porteria: 0.7, defensa: 0.1, creacion: 0.1, ataque: 0, fisico: 0.1 },
  DEF: { porteria: 0, defensa: 0.55, creacion: 0.15, ataque: 0.1, fisico: 0.2 },
  MC: { porteria: 0, defensa: 0.15, creacion: 0.5, ataque: 0.2, fisico: 0.15 },
  DEL: { porteria: 0, defensa: 0.05, creacion: 0.15, ataque: 0.6, fisico: 0.2 },
};
// Atributos de partida: el de su línea un poco por encima; media de salida 65
export const BASE = {
  POR: { porteria: 68, defensa: 58, creacion: 55, ataque: 30, fisico: 60 },
  DEF: { porteria: 20, defensa: 68, creacion: 60, ataque: 55, fisico: 63 },
  MC: { porteria: 20, defensa: 60, creacion: 68, ataque: 62, fisico: 62 },
  DEL: { porteria: 20, defensa: 45, creacion: 60, ataque: 69, fisico: 62 },
};
export const MAX_ATRIBUTO = 99;

/** Lo que cuesta subir un atributo de `v` a `v + 1`: 1 hasta 70, 2 hasta 78, 3 hasta 86, 4 hasta 94 y 5 después. */
export const costeSubir = (v) => Math.max(1, Math.floor((v - 55) / 8));
/** Lo que cuesta llevar un atributo de `desde` a `hasta`. */
export function costeTramo(desde, hasta) {
  let c = 0;
  for (let v = desde; v < hasta; v += 1) c += costeSubir(v);
  return c;
}

const posicionValida = (p) => (POSICIONES.includes(p) ? p : 'MC');
/** Mejoras guardadas limpias: { atributo: n ≥ 0 } solo con atributos conocidos. */
export function mejorasLimpias(m) {
  const out = {};
  for (const a of ATRIBUTOS) { const n = Math.floor(Number(m?.[a]) || 0); if (n > 0) out[a] = n; }
  return out;
}
/** Atributos de un futbolista: los de partida de su posición + lo mejorado (como mucho 99). */
export function atributosDe(posicion, mejoras) {
  const b = BASE[posicionValida(posicion)]; const m = mejorasLimpias(mejoras);
  return Object.fromEntries(ATRIBUTOS.map((a) => [a, Math.min(MAX_ATRIBUTO, b[a] + (m[a] || 0))]));
}
/** Media con los pesos de su demarcación. */
export function mediaDe(posicion, atributos) {
  const p = PESOS[posicionValida(posicion)];
  return Math.round(ATRIBUTOS.reduce((s, a) => s + (p[a] || 0) * (atributos[a] || 0), 0));
}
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
    nombre: f.nombre, posicion: posicionValida(f.posicion), pie: PIES.includes(f.pie) ? f.pie : 'diestro', avatar: f.avatar || null,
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
export function futbolistaLimpio({ nombre, posicion, pie } = {}) {
  return { nombre: limpio(nombre, 22), posicion: posicionValida(posicion), pie: PIES.includes(pie) ? pie : 'diestro' };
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
