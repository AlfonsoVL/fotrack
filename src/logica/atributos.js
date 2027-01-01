import { MEDIAS } from '../data/medias.js';

// Atributos propios de Futrack (no son los de ningún videojuego): Ataque, Creación, Defensa,
// Portería y una media. El perfil sale de una fórmula (posición, partidos con la selección y clubes
// grandes) y, desde el 3 dic, se lleva a la media puesta a mano de cada futbolista (src/data/medias.js y
// futrack.futbolistas.media). Se pueden fijar a mano (columnas ataque, creacion, defensa, porteria).

const BASE = {
  Delantero: { ataque: 82, creacion: 66, defensa: 32, porteria: 8 },
  Centrocampista: { ataque: 68, creacion: 82, defensa: 58, porteria: 8 },
  Defensa: { ataque: 44, creacion: 60, defensa: 82, porteria: 8 },
  Portero: { ataque: 8, creacion: 42, defensa: 46, porteria: 82 },
};
const PESOS = {
  Delantero: { ataque: 0.6, creacion: 0.3, defensa: 0.1, porteria: 0 },
  Centrocampista: { ataque: 0.25, creacion: 0.5, defensa: 0.25, porteria: 0 },
  Defensa: { ataque: 0.1, creacion: 0.2, defensa: 0.7, porteria: 0 },
  Portero: { ataque: 0, creacion: 0.1, defensa: 0.1, porteria: 0.8 },
};
const GRANDES = new Set(['barcelona', 'real-madrid', 'atletico', 'milan', 'inter', 'juventus', 'man-utd', 'liverpool',
  'arsenal', 'chelsea', 'psg', 'ajax', 'valencia', 'lazio', 'porto']);

// Desde el 3 dic la rareza (el color del cromo) es la calidad del futbolista y la dificultad del reto va aparte:
// el «sello» del nivel donde se consiguió el cromo suma a la media (los buenos suelen ser más fáciles de adivinar).
// `consuelo` (4 dic): sello del cromo de consolación por fallar un reto (bronce de 76-80 → 70-74, nunca mejor que el peor
// cromo de un acierto en Fácil, 74). No es un nivel de reto: no está en NOMBRE_NIVEL.
// Leyenda +8 desde el 19 dic (antes +6; a petición del usuario: Fácil y Normal daban a menudo mejor cromo, y más fácil)
export const NIVEL_EXTRA = { facil: 0, normal: 2, dificil: 4, leyenda: 8, consuelo: -6, reciclaje: 0, sobre: 0, fichaje: 0 };
export const SELLO_CONSUELO = { nombre: 'Consolación', icono: 'heart', extra: NIVEL_EXTRA.consuelo, mediaMin: 76, mediaMax: 80 };
// `reciclaje` (5 dic): sello del cromo que sale al reciclar repetidos (logica/reciclaje.js). Sin extra: nunca vale más que uno acertado.
export const SELLO_RECICLAJE = { nombre: 'Reciclado', icono: 'recycle', extra: NIVEL_EXTRA.reciclaje };
// `sobre` (24 dic, a petición del usuario, para no inflar las medias): lo que sale en un sobre es azar, así que los sobres
// abiertos desde el lunes 28 dic (hora de Madrid) no llevan el sello del reto. Los de antes lo conservan. Misma fecha en
// futrack._reto_fichaje (migración 117), que hace que uno de estos cromos tampoco gane sello al cambiarse en fichajes.
export const SOBRES_SIN_SELLO_DESDE = '2026-12-27T23:00:00Z';
export const SELLO_SOBRE = { nombre: 'Sobre', icono: 'package', extra: NIVEL_EXTRA.sobre };
// `fichaje` (30 dic): lo que llega en el mercado nuevo pierde sello y estrellas (logica/fichajes.js). Los de antes (sin `fresco`), no.
export const SELLO_FICHAJE = { nombre: 'Fichado', icono: 'handshake', extra: NIVEL_EXTRA.fichaje };
export const esFichajeNuevo = (c) => c?.origen === 'fichaje' && c.fresco != null;
/** ¿Salió de un sobre (del reto o de premio) abierto desde el 28 dic? Sin `creado` (cromos viejos de la demo), no. */
export const esSobreSinSello = (c) => ['sobre', 'premio'].includes(c?.origen) && !!c.creado
  && Date.parse(c.creado) >= Date.parse(SOBRES_SIN_SELLO_DESDE);
/** @deprecated: antes la rareza sumaba; se deja por compatibilidad con cromos sin nivel (bronce = fácil…). */
export const RAREZA_EXTRA = { bronce: 0, plata: 2, oro: 4, leyenda: 6 };
const NIVEL_DE_RAREZA = { bronce: 'facil', plata: 'normal', oro: 'dificil', leyenda: 'leyenda' };
/** Umbrales de la media para el color: oro desde 86 (cracks), plata 81-85, bronce hasta 80; las leyendas retiradas, leyenda.
 * Con las medias de src/data/medias.js: 71 oros, 46 platas y 45 bronces (más 54 leyendas). Misma regla en futrack._rareza_jugador. */
export const UMBRAL_RAREZA = { oro: 86, plata: 81 };
export const POS_CORTA = { Portero: 'POR', Defensa: 'DEF', Centrocampista: 'MC', Delantero: 'DEL' };

/** Lo máximo que puede tener un jugador, en cualquier atributo o media y en cualquier pantalla. */
export const MEDIA_MAX = 99;
const limitar = (v) => Math.max(1, Math.min(MEDIA_MAX, Math.round(v)));
/** Media con la que juega un partido: la suya (o la que tiene en ese sitio) más la forma de la semana, nunca más de 99. */
export const mediaConForma = (base, forma = 0) => limitar(base + (forma || 0));

/** Media fijada a mano (3 dic): la de la base de datos (`futbolistas.media`) o, si no llega, la de MEDIAS. */
export const mediaFijada = (f) => (f?.media != null ? Number(f.media) : MEDIAS[f?.id] ?? null);

/**
 * Sube o baja los atributos que cuentan para la media de su posición hasta que la media sea `objetivo`.
 * Reparte la diferencia entre los que aún no están en el tope (1-99) y luego corrige el redondeo de uno en uno.
 */
function ajustarAMedia(a, posicion, objetivo) {
  const p = PESOS[posicion] || PESOS.Centrocampista;
  const claves = Object.keys(p).filter((k) => p[k] > 0).sort((x, y) => p[y] - p[x]);
  const exacta = (x) => claves.reduce((s, k) => s + x[k] * p[k], 0);
  const v = { ...a };
  for (let i = 0; i < 5; i += 1) {
    const d = objetivo - exacta(v);
    if (Math.abs(d) < 0.01) break;
    const libres = claves.filter((k) => (d > 0 ? v[k] < 99 : v[k] > 1));
    const peso = libres.reduce((s, k) => s + p[k], 0);
    if (!peso) break;
    for (const k of libres) v[k] = Math.max(1, Math.min(99, v[k] + d / peso));
  }
  for (const k of claves) v[k] = limitar(v[k]);
  // El redondeo puede dejarla a ±1: se toca el atributo que más pesa (o el siguiente si está en el tope)
  for (let i = 0; i < 6 && media(v, posicion) !== objetivo; i += 1) {
    const sube = media(v, posicion) < objetivo;
    const k = claves.find((c) => (sube ? v[c] < 99 : v[c] > 1));
    if (!k) break;
    v[k] += sube ? 1 : -1;
  }
  return v;
}

/** Atributos base de un futbolista (usa los corregidos a mano si existen). */
export function atributos(f) {
  const base = BASE[f.posicion] || BASE.Centrocampista;
  const grandes = new Set((f.trayectoria || []).filter((t) => !t.cedido && GRANDES.has(t.club)).map((t) => t.club)).size;
  // Los futbolistas del nivel Leyenda: prestigio máximo (sus cromos son los mejores).
  const prestigio = f.nivel === 'leyenda' ? 14 : Math.min(12, ((f.seleccion?.partidos || 0) / 160) * 8 + grandes * 1.6);
  const a = {};
  for (const k of ['ataque', 'creacion', 'defensa', 'porteria']) {
    const fijado = f.atributos?.[k];
    a[k] = fijado != null ? fijado : limitar(base[k] + (base[k] > 50 ? prestigio : prestigio / 3));
  }
  // Con la media puesta a mano, el perfil de la fórmula se mantiene pero se lleva a esa media
  const objetivo = f.atributos ? null : mediaFijada(f);
  return objetivo ? ajustarAMedia(a, f.posicion, objetivo) : a;
}

export function media(attrs, posicion) {
  const p = PESOS[posicion] || PESOS.Centrocampista;
  return limitar(attrs.ataque * p.ataque + attrs.creacion * p.creacion + attrs.defensa * p.defensa + attrs.porteria * p.porteria);
}

// Calidad del cromo (estrellas): depende de los intentos que te costó acertarlo.
// 1 intento = 3 estrellas · 2-3 intentos = 2 · 4-6 intentos = 1. Los cromos de sobre tienen 1.
export const CALIDAD_EXTRA = { 1: 0, 2: 1, 3: 3 };
export function calidadCromo(cromo) {
  if (cromo?.calidadFija) return cromo.calidadFija; // fichajes: la calidad viaja con el cromo
  if (['sobre', 'premio', 'consuelo', 'reciclaje'].includes(cromo?.origen)) return 1; // premio: sobres de premio; consuelo: por fallar
  const n = Number(cromo?.intentos) || 0;
  if (n) return n === 1 ? 3 : n <= 3 ? 2 : 1;
  return cromo?.aLaPrimera ? 3 : 2;
}

/** Media base del futbolista (sin sello ni estrellas). */
export const mediaBase = (f) => media(atributos(f), f.posicion);

/** Rareza (color del cromo) según la calidad del futbolista. Misma regla en SQL: futrack._rareza_jugador. */
export function rarezaJugador(f) {
  if (!f) return 'bronce';
  if (f.nivel === 'leyenda') return 'leyenda';
  const m = mediaFijada(f) ?? mediaBase(f);
  return m >= UMBRAL_RAREZA.oro ? 'oro' : m >= UMBRAL_RAREZA.plata ? 'plata' : 'bronce';
}

/** Nivel del reto donde se consiguió el cromo (su sello). Los cromos viejos sin nivel lo sacan del reto o de su rareza antigua. */
export function nivelCromo(c) {
  if (c?.origen === 'consuelo') return 'consuelo'; // su reto es el que se falló: el sello no es el de ese nivel
  if (c?.origen === 'reciclaje') return 'reciclaje'; // su reto es un Fácil cualquiera (sin extra): el sello es «Reciclado»
  if (esFichajeNuevo(c)) return 'fichaje';
  if (esSobreSinSello(c)) return 'sobre'; // el azar no suma: sin el extra del reto
  if (c?.nivel) return c.nivel;
  const delReto = String(c?.reto || '').split(':')[1];
  if (NIVEL_EXTRA[delReto] != null) return delReto;
  return NIVEL_DE_RAREZA[c?.rareza] || 'facil';
}

/** Pone a un cromo su sello (nivel) y la rareza de su futbolista. Idempotente. */
export function normalizarCromo(c, f) {
  if (!c || c._normal) return c;
  return { ...c, nivel: nivelCromo(c), rareza: rarezaJugador(f), _normal: true };
}

/** ¿Se acertó saliendo de la app más de 15 s (28 dic)? Conserva la medalla de su nivel, pero no suma. En «Consolación» no cambia nada. */
export const perdioSello = (c) => !!c?.sinExtra && NIVEL_EXTRA[nivelCromo(c)] > 0;
/** Lo que el cromo suma a la media del futbolista: sello del nivel + estrellas. */
export const extraNivel = (cromo) => (perdioSello(cromo) ? 0 : NIVEL_EXTRA[nivelCromo(cromo)] || 0);
export const extraCromo = (cromo) => extraNivel(cromo) + CALIDAD_EXTRA[calidadCromo(cromo)];
// Tope de los cromos de Fácil (1 ene 2027, a petición del usuario: «que no pasen de 92»), estrellas incluidas. Solo para
// los acertados desde el 2 de enero (hora de Madrid): los de antes se quedan como estaban. Ningún futbolista de Fácil pasa de 92.
export const TOPE_FACIL = 92;
export const TOPE_FACIL_DESDE = '2027-01-01T23:00:00Z';
const conTope = (c) => nivelCromo(c) === 'facil' && !!c?.creado && Date.parse(c.creado) >= Date.parse(TOPE_FACIL_DESDE);
const extraConTope = (f, c) => (conTope(c) ? Math.min(extraCromo(c), Math.max(0, TOPE_FACIL - mediaBase(f))) : extraCromo(c));
/** ¿El tope de Fácil le ha quitado algo de lo que sumaban las estrellas? */
export const topadoFacil = (f, c) => extraConTope(f, c) < extraCromo(c);
/** Nombre del sello: el del nivel del reto o «Consolación». */
export const nombreSello = (nivel, NOMBRES) => (nivel === 'consuelo' ? SELLO_CONSUELO.nombre : nivel === 'reciclaje' ? SELLO_RECICLAJE.nombre : nivel === 'sobre' ? SELLO_SOBRE.nombre : nivel === 'fichaje' ? SELLO_FICHAJE.nombre : NOMBRES[nivel]);

/** Atributos y media de un cromo concreto (el sello del nivel y las estrellas suben la media). */
export function atributosCromo(f, cromo) {
  const extra = extraConTope(f, cromo);
  const a = atributos(f);
  const conExtra = Object.fromEntries(Object.entries(a).map(([k, v]) => [k, limitar(v + (v > 50 ? extra : 0))]));
  return { ...conExtra, media: media(conExtra, f.posicion) };
}
