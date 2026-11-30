// Tarjetas de racha actual y mejor racha.
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { plural } from '../lib/format.js';

export function RachaCards({ racha = 0, mejorRacha = 0 } = {}) {
  return h('section', { class: 'rachas', 'aria-label': 'Tus rachas' },
    h('div', { class: 'racha-card' },
      h('span', { class: 'racha-card__titulo' }, 'Racha actual'),
      h('span', { class: 'racha-card__valor' }, icon('flame', { size: 26, className: 'racha-card__fuego', fill: true }), String(racha)),
      h('span', { class: 'racha-card__pie' }, racha === 1 ? 'Día con acierto' : 'Días seguidos')),
    h('div', { class: 'racha-card' },
      h('span', { class: 'racha-card__titulo' }, 'Mejor racha'),
      h('span', { class: 'racha-card__valor' }, icon('trophy', { size: 26, className: 'racha-card__copa' }), String(mejorRacha)),
      h('span', { class: 'racha-card__pie' }, mejorRacha ? `Récord: ${plural(mejorRacha, 'día', 'días')}` : 'Récord personal')));
}
