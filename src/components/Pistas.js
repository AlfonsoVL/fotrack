// Pistas: fila de fichas (✓ verde las abiertas, candado las que faltan, sin decir cuál viene)
// y debajo, la tarjeta con el valor de cada pista abierta.
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

export const ICONO_PISTA = { posicion: 'boot', nacionalidad: 'flag', decada: 'calendar-days', seleccion: 'users', iniciales: 'a-large-small' };

export function valorPista(p) {
  return p.bandera ? `${p.bandera} ${p.valor}` : p.valor;
}

export function Pistas(estado, { nueva = null } = {}) {
  const abiertas = estado.pistas.filter((p) => !p.bloqueada);
  const cerradas = estado.pistas.length - abiertas.length;
  return h('section', { class: 'pistas', 'aria-label': 'Pistas' },
    h('h2', { class: 'pistas__titulo' }, icon('lightbulb', { size: 20, className: 'pistas__bombilla' }), 'Pistas'),
    h('div', { class: 'pistas__fichas' },
      abiertas.map((p) => h('span', { class: ['ficha-pista', p.tipo === nueva && 'is-nueva'] }, icon('circle-check', { size: 16 }), ({ 'Década de nacimiento': 'Década', Nacionalidad: 'Nacionalidad' })[p.etiqueta] || p.etiqueta)),
      Array.from({ length: cerradas }, () => h('span', { class: 'candado', role: 'img', 'aria-label': 'Pista bloqueada' }, icon('lock', { size: 18 })))),
    abiertas.length ? h('dl', { class: 'pistas__valores' }, abiertas.map((p) => h('div', { class: ['pista-valor', p.tipo === nueva && 'is-nueva'] },
      h('dt', {}, icon(ICONO_PISTA[p.tipo] || 'info', { size: 18 }), p.etiqueta),
      h('dd', {}, valorPista(p))))) : null);
}
