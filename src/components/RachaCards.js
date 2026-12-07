// Tarjetas de racha actual y mejor racha (diseño 1).
import { Ilustrado, IconoTactica } from './IconoPartido.js';
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

export function RachaCards({ racha = 0, mejorRacha = 0 } = {}) {
  return h('section', { class: 'rachas', 'aria-label': 'Tus rachas' },
    h('div', { class: 'racha-card' },
      h('span', { class: 'racha-card__titulo' }, 'Racha actual'),
      h('span', { class: 'racha-card__valor' }, Ilustrado('flame', 34, { clase: 'racha-card__fuego' }), String(racha)),
      h('span', { class: 'racha-card__pie' }, 'Días consecutivos')),
    h('div', { class: 'racha-card' },
      h('span', { class: 'racha-card__titulo' }, 'Mejor racha'),
      h('span', { class: 'racha-card__valor' }, Ilustrado('trophy', 34, { clase: 'racha-card__copa' }), String(mejorRacha)),
      h('span', { class: 'racha-card__pie' }, 'Récord personal')));
}
