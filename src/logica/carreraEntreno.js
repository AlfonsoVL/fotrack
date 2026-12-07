// Entrenamiento específico (7 dic, a petición del usuario): además del entrenamiento con el equipo, cada jugador elige
// cada semana un atributo y una intensidad. Cuanto más fuerte, más sube… y más riesgo de acabar lesionado (no juega
// el partido de esa semana) o «tocado» (juega, pero no aguanta: rinde 2 menos y sale en el 61' si hay cambio).
// La CARGA (lo que se acumula semana a semana) decide cuánto pesa el riesgo: con el cuerpo fresco casi nunca pasa nada
// a la primera, pero forzar varias semanas seguidas acaba pasando factura. Se resuelve cuando se juega el partido de
// la semana (azar fijo por jugador y jornada) y la mejora se suma a sus atributos para siempre.

import { hash } from './carreraLiga.js';

import { factorProgreso as factorProgresoE } from './carrera.js';
export const INTENSIDADES_ENTRENO = [
  // `sube` en puntos de atributo por semana (los medios se acumulan: dos semanas a 0,5 = +1)
  { id: 'ligera', nombre: 'Ligera', sube: 0.25, lesion: 0, tocado: 0.02, carga: 0 },
  { id: 'media', nombre: 'Media', sube: 0.5, lesion: 0.015, tocado: 0.05, carga: 1 },
  { id: 'alta', nombre: 'Alta', sube: 0.75, lesion: 0.04, tocado: 0.1, carga: 2 },
  { id: 'maxima', nombre: 'Máxima', sube: 1, lesion: 0.07, tocado: 0.16, carga: 3 },
];
// La carga baja 2 cada semana (descansar con ligera la vacía) y multiplica el riesgo de la semana
export const RECUPERA_CARGA = 2;
export const TRAMOS_CARGA = [
  { hasta: 0, factor: 0.35, nombre: 'Fresco' },
  { hasta: 2, factor: 0.8, nombre: 'Normal' },
  { hasta: 4, factor: 1.3, nombre: 'Cargado' },
  { hasta: Infinity, factor: 1.8, nombre: 'Muy cargado' },
];
export const MEDIA_TOCADO = 2; // lo que rinde de menos tocado
// Desde el 8 dic las subidas son la mitad que antes y bajan con el valor del atributo (`factorProgreso` de carrera.js)
export { factorProgreso } from './carrera.js';

export const intensidadDe = (id) => INTENSIDADES_ENTRENO.find((x) => x.id === id) || null;
export const tramoCarga = (carga) => TRAMOS_CARGA.find((t) => carga <= t.hasta) || TRAMOS_CARGA[TRAMOS_CARGA.length - 1];

/** Carga al empezar una semana a partir de las intensidades de las semanas anteriores (de la más antigua a la última). */
export function cargaDe(historial) {
  let c = 0;
  for (const id of historial) c = Math.max(0, c - RECUPERA_CARGA) + (intensidadDe(id)?.carga || 0);
  return Math.max(0, c - RECUPERA_CARGA);
}

/** Probabilidades de esta semana (para la tabla de la pantalla y para resolver). */
export function riesgoEntreno(intensidad, carga, { riesgoFisico = 1, forzarEquipo = false } = {}) {
  const i = intensidadDe(intensidad); if (!i) return null;
  const f = tramoCarga(carga).factor * riesgoFisico * (forzarEquipo ? 1.2 : 1);
  return { sube: i.sube, lesion: Math.min(0.5, i.lesion * f), tocado: Math.min(0.6, i.tocado * f) };
}

/**
 * Resultado del entrenamiento de un jugador en una jornada → { atributo, intensidad, sube, estado: 'ok'|'tocado'|'lesion', carga }.
 * Lesionado: no sube nada (se rompió entrenando). Tocado: sube la mitad.
 */
export function resolverEntreno({ semilla, numero, ref, atributo, intensidad, valor, carga, riesgoFisico = 1, forzarEquipo = false, recargo = 1 }) {
  const i = intensidadDe(intensidad); if (!i || !atributo) return null;
  const r = riesgoEntreno(intensidad, carga, { riesgoFisico, forzarEquipo });
  const x = hash(`${semilla}|entreno|${numero}|${ref}`) / 4294967296;
  const estado = x < r.lesion ? 'lesion' : x < r.lesion + r.tocado ? 'tocado' : 'ok';
  let sube = (i.sube * factorProgresoE(valor)) / Math.max(1, recargo); // el atributo estrella de su posición, como al comprarlo
  if (estado === 'tocado') sube /= 2;
  if (estado === 'lesion') sube = 0;
  sube = Math.round(Math.max(0, Math.min(sube, 99 - (valor || 0))) * 100) / 100;
  return { atributo, intensidad, sube, estado, carga };
}
