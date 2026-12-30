// Puestos que domina un futbolista además del suyo (30 dic, logica/posiciones.js → DEMARCACIONES): chapas con el icono
// ilustrado del usuario y el color de su línea, en la ficha del cromo, al elegir jugador y en la hoja de Mi equipo.
import { h } from '../lib/dom.js';
import { DEMARCACIONES } from '../logica/posiciones.js';

export const nombrePuesto = (id) => DEMARCACIONES[id]?.nombre || id;
/** ['lateral', 'extremo'] → «lateral y extremo». */
export const textoPuestos = (lista) => lista.map((p) => nombrePuesto(p).toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' y $1');
/** Icono de un puesto (public/iconos/pos-<puesto>.webp; hoja `puestos` de tools/preparar_iconos_partido.py). */
export const IconoPuesto = (p, tam = 20) => h('img', { class: 'puesto__icono', src: `/iconos/pos-${p}.webp`, alt: '', width: tam, height: tam, decoding: 'async', draggable: 'false' });
/** `grande`: en la ficha del cromo. */
export const Puestos = (lista, { grande = false } = {}) => h('span', { class: ['puestos', grande && 'puestos--grande'] },
  lista.map((p) => h('span', { class: `puesto is-${DEMARCACIONES[p]?.pos.toLowerCase()}` }, IconoPuesto(p, grande ? 34 : 20), nombrePuesto(p))));
