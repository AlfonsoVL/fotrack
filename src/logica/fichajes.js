// Fichajes: intercambio de cromos repetidos entre miembros de las mismas ligas. Funciones puras.
// Solo se cambian copias repetidas (nunca se pierde un jugador del álbum): de cada futbolista se cambia
// la peor copia (la que menos sube la media: sello del nivel y estrellas; a igualdad, la más reciente). Uno por uno, con su rareza.
// El cromo recibido llega con origen 'fichaje' y la fecha del cambio: en el equipo cuenta como veterano.

import { extraCromo } from './atributos.js';

export const MAX_FICHAJES_SEMANA = 3; // intercambios aceptados por jugador y semana (de lunes a domingo, Madrid)
export const CADUCA_HORAS = 48; // una propuesta sin contestar caduca
export const MAX_PENDIENTES = 5; // propuestas enviadas a la vez

const puntos = (c) => extraCromo(c); // lo que la copia sube la media (sello del nivel + estrellas)

/** Copias de cada futbolista: { id: n }. */
// Los cromos de consolación (origen 'consuelo', sello −6) no se cambian ni cuentan como copia: el fichaje conserva el
// sello del reto del original y un bronce de consolación pasaría a valer como uno acertado.
export function copias(cromos) {
  const t = {};
  for (const c of cromos) if (c.origen !== 'consuelo') t[c.jugador] = (t[c.jugador] || 0) + 1;
  return t;
}

/** La copia que se cambiaría de un futbolista (la peor), o null si no está repetido. */
export function copiaParaCambiar(cromos, futbolista) {
  const suyas = cromos.map((c, i) => ({ c, i })).filter((x) => x.c.jugador === futbolista && x.c.origen !== 'consuelo');
  if (suyas.length < 2) return null;
  suyas.sort((a, b) => puntos(a.c) - puntos(b.c) || b.i - a.i);
  return suyas[0].c;
}

/** Fecha 'YYYY-MM-DD' en Madrid de un instante ISO. */
export function diaMadrid(iso) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}

/** ¿Caducada? (pendiente desde hace más de CADUCA_HORAS) */
export const caducada = (p, ahora = new Date()) => p.estado === 'pendiente' && ahora - new Date(p.creada) > CADUCA_HORAS * 3600 * 1000;

/** Fichajes aceptados por un jugador en la semana que empieza en `lunes`. */
export function usadosSemana(propuestas, jugador, lunes) {
  const domingo = new Date(Date.parse(`${lunes}T12:00:00Z`) + 6 * 86400000).toISOString().slice(0, 10);
  return propuestas.filter((p) => p.estado === 'aceptada' && (p.de === jugador || p.para === jugador) && p.resuelta
    && diaMadrid(p.resuelta) >= lunes && diaMadrid(p.resuelta) <= domingo).length;
}
