// Reciclaje de cromos (5 dic, idea del usuario): entregas 1, 2 o 3 cromos sobrantes y te llevas uno nuevo.
//   1×1 → del mismo color que el entregado o uno menos (mitad y mitad; un bronce da bronce)
//   2×1 → un plata
//   3×1 → un oro, con un 15 % de leyenda
// Sobrantes = las copias repetidas (de cada futbolista se queda siempre la mejor, así no sale del álbum) y TODOS los
// cromos de consolación (aunque sea el único de ese futbolista: entonces sale del álbum y se avisa).
// El cromo nuevo es de un futbolista que no tengas (de la bolsa de los sobres: nunca uno con reto en los próximos días),
// lleva el sello «Reciclado» (sin extra de media, así nunca vale más que uno acertado) y 1 estrella, y en el equipo de
// la semana cuenta como veterano, igual que un fichaje. Como mucho MAX_RECICLAJES_SEMANA por semana (de lunes a domingo).
// Funciones puras: la elección del futbolista la hace el almacén (futrack.reciclar en Neon, la demo en mock.js).

import { extraCromo } from './atributos.js';

export const MAX_RECICLAJES_SEMANA = 2;
export const MAX_ENTREGA = 3;
export const PROB_LEYENDA = 0.15; // en el 3×1
export const ORDEN_RAREZA = ['bronce', 'plata', 'oro', 'leyenda'];

/** Qué da cada cambio (para la pantalla y las reglas). */
export const PREMIO_RECICLAJE = {
  1: 'Uno del mismo color o un color menos',
  2: 'Un plata',
  3: `Un oro (${Math.round(PROB_LEYENDA * 100)} % de que sea leyenda)`,
};

/**
 * Cromos que se pueden reciclar: [{ cromo, tipo: 'repetido' | 'consuelo', ultimo }].
 * `ultimo` = es el único cromo de ese futbolista (solo pasa con los de consolación): reciclarlo lo saca del álbum.
 */
export function reciclables(cromos) {
  const porJugador = {};
  cromos.forEach((c, i) => { (porJugador[c.jugador] ||= []).push({ c, i }); });
  const out = [];
  for (const lista of Object.values(porJugador)) {
    const normales = lista.filter((x) => x.c.origen !== 'consuelo')
      .sort((a, b) => extraCromo(b.c) - extraCromo(a.c) || a.i - b.i); // la mejor (y, a igualdad, la más antigua) se queda
    normales.slice(1).forEach((x) => out.push({ cromo: x.c, tipo: 'repetido', ultimo: false }));
    lista.filter((x) => x.c.origen === 'consuelo').forEach((x) => out.push({ cromo: x.c, tipo: 'consuelo', ultimo: lista.length === 1 }));
  }
  return out;
}

/** Rareza del cromo que sale al entregar `rarezas` (lista de 1 a 3 colores). */
export function rarezaReciclaje(rarezas, azar = Math.random) {
  const n = rarezas.length;
  if (n === 3) return azar() < PROB_LEYENDA ? 'leyenda' : 'oro';
  if (n === 2) return 'plata';
  const i = Math.max(0, ORDEN_RAREZA.indexOf(rarezas[0]));
  return i === 0 || azar() < 0.5 ? ORDEN_RAREZA[i] : ORDEN_RAREZA[i - 1];
}

/** Lo que se puede llevar con `rarezas` entregadas, en texto (vista previa antes de confirmar). */
export function textoPremio(rarezas) {
  if (rarezas.length !== 1) return PREMIO_RECICLAJE[rarezas.length] || '';
  const i = Math.max(0, ORDEN_RAREZA.indexOf(rarezas[0]));
  return i === 0 ? 'Un bronce' : `Un ${ORDEN_RAREZA[i]} o un ${ORDEN_RAREZA[i - 1]}`;
}
