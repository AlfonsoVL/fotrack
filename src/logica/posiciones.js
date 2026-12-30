// Jugar fuera de su posición (5 dic, a petición del usuario: «debería poderse, pero bajándole la media
// considerablemente: un delantero de lateral no será mejor que un canterano, pero un centrocampista tal vez sí;
// depende de la posición, el jugador y la táctica»). Antes era −10 fijo y el selector no dejaba hacerlo.
//
// Media en un sitio que no es el suyo =
//   media del puesto con SUS atributos (cada sitio y rol pesa ataque, creación, defensa y portería a su manera)
//   − ADAPTACION (lo que le cuesta un puesto que no conoce)
//   + ayuda de la TÁCTICA a ciertos cambios de puesto
//   + ayuda de su HABILIDAD ESPECIAL si es de las que pide ese puesto (30 dic)
// y como mucho su media de siempre − 3 (fuera de su sitio nunca rinde más que en el suyo).
// Además, −1 de química por cada jugador fuera de su posición (calcularEquipo).

// Pesos de cada sitio y rol (los roles de la pizarra cambian lo que se le pide al jugador)
export const PESOS_SITIO = {
  POR: { portero: { ataque: 0, creacion: 0.1, defensa: 0.1, porteria: 0.8 } },
  DEF: {
    central: { ataque: 0.05, creacion: 0.2, defensa: 0.75, porteria: 0 },
    lateral: { ataque: 0.25, creacion: 0.25, defensa: 0.5, porteria: 0 },
  },
  MC: {
    pivote: { ataque: 0.1, creacion: 0.4, defensa: 0.5, porteria: 0 },
    mixto: { ataque: 0.25, creacion: 0.5, defensa: 0.25, porteria: 0 },
    llegador: { ataque: 0.45, creacion: 0.4, defensa: 0.15, porteria: 0 },
  },
  DEL: {
    referencia: { ataque: 0.65, creacion: 0.25, defensa: 0.1, porteria: 0 },
    falso9: { ataque: 0.45, creacion: 0.5, defensa: 0.05, porteria: 0 },
  },
};
const ROL_DEFECTO = { POR: 'portero', DEF: 'central', MC: 'mixto', DEL: 'referencia' };

// Lo que cuesta un puesto que no es el suyo (de su posición → al sitio). Los vecinos (defensa ↔ medio ↔ delantero)
// cuestan poco; saltarse una línea, bastante; la portería, muchísimo (y con su atributo de portería, casi nada).
export const ADAPTACION = {
  DEF: { MC: 5, DEL: 9, POR: 25 },
  MC: { DEF: 5, DEL: 4, POR: 25 },
  DEL: { MC: 4, DEF: 9, POR: 25 },
  POR: { DEF: 15, MC: 18, DEL: 20 },
};

// La táctica ayuda a ciertos cambios de puesto (se suma a la media en ese sitio)
export const AYUDA_TACTICA = {
  autobus: { 'MC>DEF': 3, 'DEL>MC': 1 }, // un medio de tercer central; el delantero que baja a ayudar
  posesion: { 'MC>DEL': 3, 'DEL>MC': 2, 'MC>DEF': 1 }, // la pelota la mueve cualquiera que sepa tocarla
  contraataque: { 'MC>DEL': 2, 'DEL>MC': 3 }, // un delantero rápido de llegador, un medio que pisa área
  presion: { 'DEL>MC': 2, 'MC>DEF': 2 }, // piernas e intensidad por todo el campo
  directo: { 'MC>DEL': 2 }, // juego directo (17 dic): un medio con llegada arriba, a por los balones largos
  equilibrada: {},
};
// Habilidad especial que encaja con el puesto (30 dic, a petición del usuario: «Bellingham de box to box, o similares»):
// quien tiene la habilidad que pide ese sitio y rol lo nota menos. Nunca quita más de lo que cuesta el cambio de puesto.
export const AYUDA_HABILIDAD = { principal: 3, secundaria: 2 };
export const HABILIDAD_PUESTO = {
  DEF: { central: ['muro', 'cabeza', 'recuperador'], lateral: ['velocidad', 'centro', 'resistencia', 'recuperador'] },
  MC: { pivote: ['recuperador', 'muro', 'resistencia'], mixto: ['vision', 'llegada', 'resistencia', 'recuperador'], llegador: ['llegada', 'disparo', 'regate'] },
  DEL: { referencia: ['remate', 'llegada', 'cabeza', 'disparo'], falso9: ['vision', 'regate', 'llegada'] },
};
/** Puntos que recupera por su habilidad en ese sitio y rol. `especiales`: [{ efecto, principal }] (cromo) o [[efecto, peso]] (partido). */
export function ayudaHabilidad(especiales, sitio, rol = null) {
  const sirve = HABILIDAD_PUESTO[sitio]?.[rol] || HABILIDAD_PUESTO[sitio]?.[ROL_DEFECTO[sitio]] || [];
  let mejor = { puntos: 0, efecto: null };
  for (const x of especiales || []) {
    const [efecto, principal] = Array.isArray(x) ? [x[0], x[1] >= 1] : [x.efecto, x.principal];
    const puntos = principal ? AYUDA_HABILIDAD.principal : AYUDA_HABILIDAD.secundaria;
    if (sirve.includes(efecto) && puntos > mejor.puntos) mejor = { puntos, efecto };
  }
  return mejor;
}
// Puestos que domina de verdad un futbolista en otra línea (30 dic, a petición del usuario: Valverde de lateral, Bale de
// extremo o lateral…; quién, en polivalentes.js, solo en el servidor). Ahí no se adapta: rinde su media − 3 y no resta química.
export const DEMARCACIONES = {
  lateral: { nombre: 'Lateral', pos: 'DEF', roles: ['lateral'] },
  central: { nombre: 'Central', pos: 'DEF', roles: ['central'] },
  pivote: { nombre: 'Pivote', pos: 'MC', roles: ['pivote', 'mixto'] },
  medio: { nombre: 'Medio', pos: 'MC', roles: ['mixto', 'pivote'] },
  interior: { nombre: 'Interior de banda', pos: 'MC', roles: ['mixto', 'llegador'] },
  mediapunta: { nombre: 'Mediapunta', pos: 'MC', roles: ['llegador', 'mixto'] },
  extremo: { nombre: 'Extremo', pos: 'DEL', roles: ['referencia', 'falso9'] },
  delantero: { nombre: 'Delantero', pos: 'DEL', roles: ['referencia', 'falso9'] },
};
/** El puesto de `puestos` (['lateral', …]) con el que domina ese sitio y rol, o null. */
export const dominaPuesto = (puestos, sitio, rol = null) => (puestos || []).find((p) => DEMARCACIONES[p]?.pos === sitio
  && DEMARCACIONES[p].roles.includes(rol || ROL_DEFECTO[sitio])) || null;
export const FUERA_MAX = 3; // fuera de su sitio, como mucho su media − 3

const limitar = (v) => Math.max(1, Math.min(99, Math.round(v)));

/**
 * Media de un jugador en un sitio que no es el suyo.
 * { atributos (con el extra del cromo), media (la suya), pos (la suya: POR|DEF|MC|DEL), sitio, rol?, tactica?, especiales?, puestos? }
 * → { media, puesto (media del puesto con sus atributos), adaptacion, tactica (ayuda), habilidad ({ puntos, efecto } o null), tope (bool), domina (el puesto que ya conoce o null) }
 */
export function mediaFuera({ atributos: a, media, pos, sitio, rol = null, tactica = null, especiales = null, puestos = null }) {
  const pesos = PESOS_SITIO[sitio]?.[rol] || PESOS_SITIO[sitio]?.[ROL_DEFECTO[sitio]] || PESOS_SITIO.MC.mixto;
  const puesto = a.ataque * pesos.ataque + a.creacion * pesos.creacion + a.defensa * pesos.defensa + a.porteria * pesos.porteria;
  const adaptacion = ADAPTACION[pos]?.[sitio] ?? 10;
  const ayuda = AYUDA_TACTICA[tactica]?.[`${pos}>${sitio}`] || 0;
  const domina = dominaPuesto(puestos, sitio, rol);
  if (domina) return { media: media - FUERA_MAX, puesto: limitar(puesto), adaptacion: 0, tactica: 0, habilidad: null, tope: true, domina };
  const hab = ayudaHabilidad(especiales, sitio, rol);
  const puntos = Math.min(hab.puntos, adaptacion);
  const sin = Math.min(limitar(puesto - adaptacion + ayuda), media - FUERA_MAX);
  const bruta = limitar(puesto - adaptacion + ayuda + puntos);
  const tope = media - FUERA_MAX;
  return { media: Math.min(bruta, tope), puesto: limitar(puesto), adaptacion, tactica: ayuda,
    habilidad: Math.min(bruta, tope) > sin ? { puntos: Math.min(bruta, tope) - sin, efecto: hab.efecto } : null, domina: null, tope: bruta > tope };
}
