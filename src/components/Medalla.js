// Medalla de la vitrina: escudo dorado con icono y nombre (como en el diseño). Descripción para lectores.
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

export function Medalla(l) {
  const conseguida = !!l.conseguido_at;
  const relleno = conseguida && !['clock', 'target', 'goal'].includes(l.icono);
  return h('li', { class: ['medalla', conseguida ? 'is-conseguida' : 'is-bloqueada', l.secreta && 'is-secreta'], title: l.descripcion },
    h('span', { class: 'medalla__escudo', 'aria-hidden': 'true' },
      h('span', { class: 'medalla__interior' }, icon(conseguida || !l.secreta ? (l.icono || 'trophy') : 'circle-help', { size: 32, fill: relleno }))),
    h('span', { class: 'medalla__nombre' }, l.nombre),
    !conseguida && l.umbral > 1 && !l.secreta ? h('span', { class: 'medalla__progreso' }, `${l.progreso || 0}/${l.umbral}`) : null,
    h('span', { class: 'visually-hidden' }, `${l.descripcion} ${conseguida ? 'Conseguida.' : 'Sin conseguir.'}`));
}
