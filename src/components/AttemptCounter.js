import { h } from '../lib/dom.js';

/** «Intento 2 de 6» con puntos. */
export function AttemptCounter(estado) {
  const usados = estado.intentos.length;
  const actual = estado.estado === 'jugando' ? usados + 1 : usados;
  return h('div', { class: 'intentos', 'aria-label': `Intento ${actual} de ${estado.max}` },
    h('span', { class: 'intentos__texto' }, `Intento ${actual} de ${estado.max}`),
    h('span', { class: 'intentos__puntos', 'aria-hidden': 'true' },
      Array.from({ length: estado.max }, (_, i) => {
        const x = estado.intentos[i];
        return h('span', { class: ['punto', x && (x.acierto ? 'punto--acierto' : 'punto--fallo'), !x && i === usados && 'punto--actual'] });
      })));
}
