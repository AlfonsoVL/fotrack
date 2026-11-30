// Logotipo FUTRACK: «FUT» en blanco y «RACK» en verde, en cursiva condensada, con el balón encima.
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

export const NOMBRE_APP = 'Futrack';

export function Logo({ tamano = 'grande', lema = true } = {}) {
  return h('div', { class: ['logo', `logo--${tamano}`], role: 'img', 'aria-label': NOMBRE_APP },
    h('span', { class: 'logo__balon', 'aria-hidden': 'true' }, icon('goal', { size: 28 })),
    h('span', { class: 'logo__texto', 'aria-hidden': 'true' },
      h('span', { class: 'logo__fut' }, 'FUT'), h('span', { class: 'logo__rack' }, 'RACK')),
    lema ? h('span', { class: 'logo__lema' }, '¿Reconoces su camino?') : null);
}
