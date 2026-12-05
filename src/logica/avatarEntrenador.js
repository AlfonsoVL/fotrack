// Avatar del entrenador (5 dic, a petición del usuario): el jugador se monta su míster con las mismas piezas
// ilustradas que los retratos de los cromos (public/jugadores/, components/Retrato.js): tono de piel, cara,
// peinado y color de pelo, barba, prenda y sus tres colores, y si lleva el escudo del club en el pecho.
// Se guarda en `entrenadores.avatar` (jsonb). Funciones puras: sirven en el servidor, la demo y el editor.

import { COLORES_PELO } from './avatar.js';
import { COLORES_CLUB } from './manager.js';

export const PIEL_ENTRENADOR = [0, 1, 2, 3, 4, 5];
export const CARAS_ENTRENADOR = ['a', 'b', 'c', 'd', 'e', 'f'];
// Peinados del retrato (17 piezas) más «calvo» (sin pieza de pelo)
export const PEINADOS_ENTRENADOR = ['corto', 'engominado', 'entradas', 'semicalvo', 'calvo', 'rapado', 'tupe', 'flequillo', 'rizado', 'media-melena',
  'melena', 'mullet', 'mono', 'coleta', 'afro', 'rastas', 'trenzas', 'cresta'];
export const NOMBRE_PEINADO = {
  corto: 'Corto', engominado: 'Engominado', entradas: 'Con entradas', semicalvo: 'Semicalvo', calvo: 'Calvo', rapado: 'Rapado', tupe: 'Tupé',
  flequillo: 'Flequillo', rizado: 'Rizado', 'media-melena': 'Media melena', melena: 'Melena', mullet: 'Mullet', mono: 'Moño', coleta: 'Coleta',
  afro: 'Afro', rastas: 'Rastas', trenzas: 'Trenzas', cresta: 'Cresta',
};
export const COLORES_PELO_ENTRENADOR = Object.keys(COLORES_PELO); // negro, castaño oscuro, castaño, rubio, pelirrojo, canoso
export const NOMBRE_COLOR_PELO = { negro: 'Negro', 'castano-oscuro': 'Castaño oscuro', castano: 'Castaño', rubio: 'Rubio', pelirrojo: 'Pelirrojo', canoso: 'Canoso' };
export const BARBAS_ENTRENADOR = ['ninguna', 'sombra', 'perilla', 'corta', 'poblada', 'bigote'];
export const NOMBRE_BARBA = { ninguna: 'Afeitado', sombra: 'Sombra', perilla: 'Perilla', corta: 'Barba corta', poblada: 'Barba poblada', bigote: 'Bigote' };
// Prendas: modelos de camiseta del retrato con nombre de banquillo
export const ROPA_ENTRENADOR = ['retro', 'lisa', 'v-pecho', 'mangas', 'franja-pecho', 'portero'];
export const NOMBRE_ROPA = { retro: 'Polo', lisa: 'Camiseta', 'v-pecho': 'Cuello en V', mangas: 'Chándal', 'franja-pecho': 'Camiseta de franja', portero: 'Sudadera' };
// Colores de la ropa: los del club y algunos de vestir
export const COLORES_ROPA = [...COLORES_CLUB, '#2b2f36', '#1b2a4a', '#8a8f98', '#c8b48a', '#0e6b6b'];

const hash = (t) => { let x = 2166136261; for (const ch of String(t)) { x ^= ch.charCodeAt(0); x = Math.imul(x, 16777619); } return x >>> 0; };
const color = (c) => (typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c) ? c.toLowerCase() : null);

/** Avatar de partida para quien aún no lo ha hecho: fijo por su nombre y con los colores del club. */
export function avatarPorDefecto(semilla = '', colores = null) {
  const n = hash(semilla || 'mister');
  const [c1, c2] = colores?.length ? colores : ['#1b2a4a', '#ffffff'];
  return {
    piel: n % 4, cara: CARAS_ENTRENADOR[(n >> 3) % 6], pelo: ['corto', 'engominado', 'entradas', 'semicalvo', 'tupe'][(n >> 6) % 5],
    colorPelo: ['negro', 'castano-oscuro', 'castano', 'canoso'][(n >> 9) % 4], barba: ['ninguna', 'sombra', 'corta', 'perilla'][(n >> 12) % 4],
    ropa: 'retro', colores: [c1, c2, c2], escudo: true,
  };
}

/** Avatar al azar (botón «Sorpréndeme» del editor). */
export function avatarAlAzar(azar = Math.random, colores = null) {
  const de = (lista) => lista[Math.floor(azar() * lista.length)];
  const c1 = de(COLORES_ROPA); let c2 = de(COLORES_ROPA);
  if (c2 === c1) c2 = c1 === '#ffffff' ? '#111111' : '#ffffff';
  return {
    piel: de(PIEL_ENTRENADOR), cara: de(CARAS_ENTRENADOR), pelo: de(PEINADOS_ENTRENADOR), colorPelo: de(COLORES_PELO_ENTRENADOR),
    barba: de(BARBAS_ENTRENADOR), ropa: de(ROPA_ENTRENADOR), colores: colores?.length ? [colores[0], colores[1], colores[1]] : [c1, c2, c2], escudo: true,
  };
}

/** Deja solo valores válidos (o null si no hay avatar). */
export function avatarEntrenadorLimpio(a) {
  if (!a || typeof a !== 'object') return null;
  const de = (lista, v, defecto) => (lista.includes(v) ? v : defecto);
  const cs = Array.isArray(a.colores) ? a.colores.map(color) : [];
  return {
    piel: de(PIEL_ENTRENADOR, Number(a.piel), 1),
    cara: de(CARAS_ENTRENADOR, a.cara, 'a'),
    pelo: de(PEINADOS_ENTRENADOR, a.pelo, 'corto'),
    colorPelo: de(COLORES_PELO_ENTRENADOR, a.colorPelo, 'castano-oscuro'),
    barba: de(BARBAS_ENTRENADOR, a.barba, 'ninguna'),
    ropa: de(ROPA_ENTRENADOR, a.ropa, 'retro'),
    colores: [cs[0] || '#1b2a4a', cs[1] || '#ffffff', cs[2] || cs[1] || '#ffffff'],
    escudo: a.escudo !== false,
  };
}

/** Lo que pinta components/Retrato.js: { cara, piel, pelo, colorPelo (hex), barba, camiseta, colores, escudo (url) }. */
export function retratoEntrenador(a, escudoUrl = null) {
  const x = avatarEntrenadorLimpio(a);
  if (!x) return null;
  return {
    cara: x.cara, piel: x.piel, pelo: x.pelo === 'calvo' ? null : x.pelo, colorPelo: COLORES_PELO[x.colorPelo][0],
    barba: x.barba === 'ninguna' ? null : x.barba, camiseta: x.ropa, colores: x.colores, escudo: x.escudo ? escudoUrl : null,
  };
}
