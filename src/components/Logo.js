// Logotipo FUTRACK (imagen del usuario, fondo transparente) con el lema debajo.
import { h } from '../lib/dom.js';

export const NOMBRE_APP = 'Futrack';

export function Logo({ lema = true } = {}) {
  return h('div', { class: 'logo' },
    h('picture', {},
      h('source', { srcset: '/logo-futrack.webp', type: 'image/webp' }),
      h('img', { class: 'logo__img', src: '/logo-futrack.png', alt: NOMBRE_APP, width: 760, height: 358, decoding: 'async' })),
    lema ? h('span', { class: 'logo__lema' }, '¿Reconoces su camino?') : null);
}
