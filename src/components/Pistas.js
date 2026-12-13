// Pistas: fila de fichas (✓ verde las abiertas, candado las que faltan, sin decir cuál viene)
// y debajo, la tarjeta con el valor de cada pista abierta.
import { IconoPartido } from './IconoPartido.js';
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

export const ICONO_PISTA = { posicion: 'boot', nacionalidad: 'flag', decada: 'calendar-days', seleccion: 'users', iniciales: 'a-large-small' };

export function valorPista(p) {
  return p.bandera ? `${p.bandera} ${p.valor}` : p.valor;
}

/**
 * Premio de Leyenda según el intento del acierto (desde el 5 dic): 1-2 → 2 sobres, 3-4 → 1, 5-6 → solo el cromo.
 * Se marca el tramo en el que estás ahora (el próximo intento).
 */
export function PremioLeyenda(estado) {
  const tabla = estado.reto?.sobresPorIntentos;
  if (!tabla || estado.estado !== 'jugando') return null;
  const siguiente = Math.min(tabla.length, (estado.intentos?.length || 0) + 1);
  const tramos = [[1, 2], [3, 4], [5, 6]];
  const texto = (n) => (n === 0 ? 'Solo el cromo' : n === 1 ? 'Cromo + 1 sobre' : `Cromo + ${n} sobres`);
  return h('section', { class: 'premio-leyenda', 'aria-label': 'Premio según el intento' },
    h('p', { class: 'premio-leyenda__titulo' }, IconoPartido('sobre', { clase: 'premio-leyenda__img', perezoso: false }), 'Premio si aciertas'),
    h('ol', {}, tramos.map(([a, b]) => h('li', { class: siguiente >= a && siguiente <= b ? 'is-ahora' : siguiente > b ? 'is-pasado' : null },
      h('small', {}, `${a}.º-${b}.º intento`), h('strong', {}, texto(tabla[a - 1]))))));
}

export function Pistas(estado, { nueva = null } = {}) {
  const abiertas = estado.pistas.filter((p) => !p.bloqueada);
  const cerradas = estado.pistas.length - abiertas.length;
  const desde = estado.reto?.pistasDesde || 1;
  const fallos = (estado.intentos || []).filter((i) => !i.acierto).length;
  return h('section', { class: 'pistas', 'aria-label': 'Pistas' },
    h('h2', { class: 'pistas__titulo' }, IconoPartido('pista', { clase: 'pistas__bombilla-img', perezoso: false }), 'Pistas'),
    desde > 1 && !abiertas.length ? h('p', { class: 'pistas__aviso' },
      `En Leyenda, cada fallo destapa el siguiente escudo. Las pistas llegan desde el ${desde}.º fallo, o antes si ya no quedan escudos${fallos ? ` (llevas ${fallos})` : ''}.`) : null,
    h('div', { class: 'pistas__fichas' },
      abiertas.map((p) => h('span', { class: ['ficha-pista', p.tipo === nueva && 'is-nueva'] }, icon('circle-check', { size: 16 }), ({ 'Década de nacimiento': 'Década', Nacionalidad: 'Nacionalidad' })[p.etiqueta] || p.etiqueta)),
      Array.from({ length: cerradas }, () => h('span', { class: 'candado', role: 'img', 'aria-label': 'Pista bloqueada' }, IconoPartido('candado', { clase: 'candado__img', perezoso: false })))),
    abiertas.length ? h('dl', { class: 'pistas__valores' }, abiertas.map((p) => h('div', { class: ['pista-valor', p.tipo === nueva && 'is-nueva'] },
      h('dt', {}, icon(ICONO_PISTA[p.tipo] || 'info', { size: 18 }), p.etiqueta),
      h('dd', {}, valorPista(p))))) : null);
}
