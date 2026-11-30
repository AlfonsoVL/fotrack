// Medalla de la vitrina: escudo con icono, nombre y estado.
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

export function Medalla(l) {
  const conseguida = !!l.conseguido_at;
  return h('li', { class: ['medalla', conseguida ? 'is-conseguida' : 'is-bloqueada', l.secreta && 'is-secreta'] },
    h('span', { class: 'medalla__escudo', 'aria-hidden': 'true' }, icon(conseguida || !l.secreta ? (l.icono || 'trophy') : 'circle-help', { size: 30, fill: conseguida && l.icono !== 'clock' && l.icono !== 'target' && l.icono !== 'goal' })),
    h('span', { class: 'medalla__nombre' }, l.nombre),
    h('span', { class: 'medalla__desc' }, l.descripcion),
    !conseguida && l.umbral > 1 && !l.secreta ? h('span', { class: 'medalla__progreso' }, `${l.progreso || 0} / ${l.umbral}`) : null,
    h('span', { class: 'visually-hidden' }, conseguida ? 'Conseguida' : 'Sin conseguir'));
}
