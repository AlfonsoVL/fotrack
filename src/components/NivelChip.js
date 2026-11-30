import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { NOMBRE_NIVEL, ICONO_NIVEL } from '../lib/format.js';

export function NivelChip(nivel) {
  return h('span', { class: ['chip-nivel', `nivel-${nivel}`] }, icon(ICONO_NIVEL[nivel], { size: 16, fill: nivel !== 'normal' }), NOMBRE_NIVEL[nivel]);
}
