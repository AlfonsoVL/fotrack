// Placa de habilidad especial (5 dic): hexágono dorado ilustrado (public/especiales/placa.webp) con el símbolo del
// efecto en gris encima (public/especiales/<efecto>.webp; tools/preparar_especiales.py). Con `cinta`, debajo el
// nombre del efecto («REGATE»): en la carta grande, para que se entienda sin tocar.
import { h } from '../lib/dom.js';

export function PlacaEspecial(e, { tamano = 'md', cinta = false, clase = null } = {}) {
  return h('span', {
    class: ['placa-esp', `placa-esp--${tamano}`, !e.principal && 'is-secundaria', clase],
    role: 'img', 'aria-label': `Habilidad especial: ${e.nombre}`, title: `${e.nombre} · ${e.efectoNombre}`,
  },
  h('img', { class: 'placa-esp__marco', src: '/especiales/placa.webp', alt: '', draggable: 'false', decoding: 'async' }),
  h('img', { class: 'placa-esp__simbolo', src: `/especiales/${e.efecto}.webp`, alt: '', draggable: 'false', decoding: 'async' }),
  cinta ? h('span', { class: 'placa-esp__cinta' }, e.efectoNombre) : null);
}
