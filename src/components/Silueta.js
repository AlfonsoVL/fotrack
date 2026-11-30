// Silueta genérica de jugador (sin fotos reales: tienen derechos).
import { h } from '../lib/dom.js';

export function Silueta({ tamano = 'md' } = {}) {
  return h('div', {
    class: ['silueta', `silueta--${tamano}`], 'aria-hidden': 'true',
    html: '<svg viewBox="0 0 80 80"><circle cx="40" cy="27" r="14"/><path d="M12 80c0-17 12-28 28-28s28 11 28 28Z"/></svg>',
  });
}
