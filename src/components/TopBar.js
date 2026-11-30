// Barra superior de las pantallas interiores: volver, título o chip de nivel y dato a la derecha.
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

export function TopBar({ titulo, chip = null, derecha = null, onVolver }) {
  return h('header', { class: 'topbar' },
    h('button', { class: 'topbar__volver', type: 'button', 'aria-label': 'Volver al inicio', onclick: onVolver }, icon('arrow-left', { size: 22 })),
    chip || h('h1', { class: 'topbar__titulo' }, titulo),
    h('div', { class: 'topbar__derecha' }, derecha));
}
