// Puestos que domina un futbolista además del suyo (30 dic, logica/posiciones.js → DEMARCACIONES): chapas con el color de
// su línea, en la ficha del cromo, al elegir jugador y en la hoja del jugador de Mi equipo.
import { h } from '../lib/dom.js';
import { DEMARCACIONES } from '../logica/posiciones.js';

export const nombrePuesto = (id) => DEMARCACIONES[id]?.nombre || id;
/** ['lateral', 'extremo'] → «lateral y extremo». */
export const textoPuestos = (lista) => lista.map((p) => nombrePuesto(p).toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' y $1');
export const Puestos = (lista, { clase = '' } = {}) => h('span', { class: ['puestos', clase] },
  lista.map((p) => h('span', { class: `puesto is-${DEMARCACIONES[p]?.pos.toLowerCase()}` }, nombrePuesto(p))));
