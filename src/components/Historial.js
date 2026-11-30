import { h } from '../lib/dom.js';

export function Historial(estado) {
  const fallos = estado.intentos.filter((i) => !i.acierto);
  if (!fallos.length) return null;
  return h('section', { class: 'historial', 'aria-label': 'Historial de intentos' },
    h('h2', { class: 'historial__titulo' }, 'Historial de intentos:'),
    h('ul', { class: 'historial__lista' }, fallos.map((i) => h('li', { class: 'chip chip--historial' }, i.nombre))));
}
