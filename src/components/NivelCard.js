// Botón de nivel del inicio, para elegir el reto de hoy.
import { h } from '../lib/dom.js';
import { NOMBRE_NIVEL } from '../lib/format.js';
import { IconoNivel } from './Sello.js';

// Lo que se gana con cada nivel (3 dic): el color del cromo es la calidad del futbolista, así que el nivel ya no
// dice el marco; dice los sobres de regalo (SOBRES_POR_NIVEL en equipo.js). Además, el sello suma a la media.
const PREMIO = { facil: 'Solo el cromo', normal: 'Cromo + 1 sobre', dificil: 'Cromo + sobre plata', leyenda: 'Cromo + hasta 2 sobres' };

export function NivelCard(nivel, onClick) {
  return h('button', { type: 'button', class: ['nivel-card', `nivel-${nivel}`], onclick: () => onClick(nivel) },
    IconoNivel(nivel, { tamano: 40 }),
    h('strong', { class: 'nivel-card__nombre' }, NOMBRE_NIVEL[nivel]),
    h('small', { class: 'nivel-card__premio' }, PREMIO[nivel]));
}
