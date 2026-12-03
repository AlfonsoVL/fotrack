// Atributos propios de Futrack (no son los de ningún videojuego): Ataque, Creación, Defensa,
// Portería y una media. Se calculan con una fórmula a partir de la posición, los partidos con la
// selección y el peso de los clubes de la trayectoria. Son PROVISIONALES: en la base de datos se
// pueden corregir a mano (columnas ataque, creacion, defensa, porteria de futrack.futbolistas).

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

export const RAREZA_EXTRA = { bronce: 0, plata: 2, oro: 4, leyenda: 6 };
export const POS_CORTA = { Portero: 'POR', Defensa: 'DEF', Centrocampista: 'MC', Delantero: 'DEL' };

const limitar = (v) => Math.max(1, Math.min(99, Math.round(v)));

/** Atributos base de un futbolista (usa los corregidos a mano si existen). */
export function atributos(f) {
  const base = BASE[f.posicion] || BASE.Centrocampista;
  const grandes = new Set((f.trayectoria || []).filter((t) => !t.cedido && GRANDES.has(t.club)).map((t) => t.club)).size;
  // Los futbolistas del nivel Leyenda son leyendas retiradas: prestigio máximo (sus cromos son los mejores).
  const prestigio = f.nivel === 'leyenda' ? 14 : Math.min(12, ((f.seleccion?.partidos || 0) / 160) * 8 + grandes * 1.6);
  const a = {};
  for (const k of ['ataque', 'creacion', 'defensa', 'porteria']) {
    const fijado = f.atributos?.[k];
    a[k] = fijado != null ? fijado : limitar(base[k] + (base[k] > 50 ? prestigio : prestigio / 3));
  }
  return a;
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
  if (cromo?.origen === 'sobre') return 1;
  const n = Number(cromo?.intentos) || 0;
  if (n) return n === 1 ? 3 : n <= 3 ? 2 : 1;
  return cromo?.aLaPrimera ? 3 : 2;
}

/** Atributos y media de un cromo concreto (la rareza y la calidad suben la media). */
export function atributosCromo(f, cromo) {
  const extra = (RAREZA_EXTRA[cromo?.rareza] || 0) + CALIDAD_EXTRA[calidadCromo(cromo)];
  const a = atributos(f);
  const conExtra = Object.fromEntries(Object.entries(a).map(([k, v]) => [k, limitar(v + (v > 50 ? extra : 0))]));
  return { ...conExtra, media: media(conExtra, f.posicion) };
}
