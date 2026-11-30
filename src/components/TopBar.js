// Barra superior de las pantallas interiores: «<», título o chip de nivel y dato a la derecha.
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

export function TopBar({ titulo, chip = null, derecha = null, onVolver }) {
  return h('header', { class: ['topbar', chip && 'topbar--chip'] },
    h('button', { class: 'topbar__volver', type: 'button', 'aria-label': 'Volver al inicio', onclick: onVolver }, icon('chevron-left', { size: 26 })),
    chip || h('h1', { class: 'topbar__titulo' }, titulo),
    h('div', { class: 'topbar__derecha' }, derecha));
}
