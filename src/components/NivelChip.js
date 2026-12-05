import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { NOMBRE_NIVEL } from '../lib/format.js';
import { IconoNivel } from './Sello.js';

export function NivelChip(nivel) {
  return h('span', { class: ['chip-nivel', `nivel-${nivel}`] }, IconoNivel(nivel, { tamano: 20 }), NOMBRE_NIVEL[nivel]);
}
