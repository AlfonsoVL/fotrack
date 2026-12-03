// Sello del nivel del reto en los cromos (3 dic): el color del cromo es la calidad del futbolista y la
// dificultad del reto donde lo conseguiste va en este sello, que suma a la media (NIVEL_EXTRA).
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { NOMBRE_NIVEL, ICONO_NIVEL } from '../lib/format.js';
import { NIVEL_EXTRA } from '../logica/atributos.js';

/** Sello del nivel del reto donde se consiguió (la dificultad suma a la media; el color es la calidad del jugador). */
export function Sello(nivel, { mini = false } = {}) {
  if (!NOMBRE_NIVEL[nivel]) return null;
  const extra = NIVEL_EXTRA[nivel] || 0;
  return h('span', { class: ['cromo__sello', `nivel-${nivel}`], title: `Conseguido en un reto ${NOMBRE_NIVEL[nivel]}${extra ? `: +${extra} de media` : ''}` },
    icon(ICONO_NIVEL[nivel], { size: mini ? 9 : 12, fill: nivel !== 'normal' }), mini ? null : (extra ? `+${extra}` : NOMBRE_NIVEL[nivel]));
}

