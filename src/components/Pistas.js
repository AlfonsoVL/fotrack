// Panel de pistas: desbloqueadas con su valor y candados para las que faltan (sin decir cuál viene).
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

const ICONO = { posicion: 'boot', nacionalidad: 'globe', decada: 'calendar-days', seleccion: 'users', iniciales: 'a-large-small' };

export function Pistas(estado, { nueva = null } = {}) {
  const abiertas = estado.pistas.filter((p) => !p.bloqueada);
  const cerradas = estado.pistas.length - abiertas.length;
  return h('section', { class: 'pistas', 'aria-label': 'Pistas' },
    h('h2', { class: 'pistas__titulo' }, icon('lightbulb', { size: 18 }), 'Pistas'),
    abiertas.length === 0 ? h('p', { class: 'pistas__vacio' }, 'Cada fallo desbloquea una pista.') : null,
    h('ul', { class: 'pistas__lista' },
      abiertas.map((p) => h('li', { class: ['pista', p.tipo === nueva && 'pista--nueva'] },
        h('span', { class: 'pista__icono' }, icon(ICONO[p.tipo] || 'info', { size: 18 })),
        h('span', { class: 'pista__etiqueta' }, p.etiqueta),
        h('span', { class: 'pista__valor' }, p.bandera ? `${p.bandera} ${p.valor}` : p.valor)))),
    cerradas ? h('div', { class: 'pistas__candados', 'aria-label': `${cerradas} pistas por desbloquear` },
      Array.from({ length: cerradas }, () => h('span', { class: 'candado' }, icon('lock', { size: 16 })))) : null);
}
