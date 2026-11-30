import { h } from '../lib/dom.js';

/** «Intento 2 de 6». */
export function AttemptCounter(estado) {
  const usados = estado.intentos.length;
  const actual = estado.estado === 'jugando' ? usados + 1 : usados;
  return h('span', { class: 'intentos' }, `Intento ${actual} de ${estado.max}`);
}
