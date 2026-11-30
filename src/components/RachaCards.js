// Tarjetas de racha actual y mejor racha (diseño 1).
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

export function RachaCards({ racha = 0, mejorRacha = 0 } = {}) {
  return h('section', { class: 'rachas', 'aria-label': 'Tus rachas' },
    h('div', { class: 'racha-card' },
      h('span', { class: 'racha-card__titulo' }, 'Racha actual'),
      h('span', { class: 'racha-card__valor' }, icon('flame', { size: 30, className: 'racha-card__fuego', fill: true }), String(racha)),
      h('span', { class: 'racha-card__pie' }, 'Días consecutivos')),
    h('div', { class: 'racha-card' },
      h('span', { class: 'racha-card__titulo' }, 'Mejor racha'),
      h('span', { class: 'racha-card__valor' }, icon('trophy', { size: 30, className: 'racha-card__copa', fill: true }), String(mejorRacha)),
      h('span', { class: 'racha-card__pie' }, 'Récord personal')));
}
