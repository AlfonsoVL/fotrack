// «¡Nuevo cromo!» tras acertar un reto: el sobre se abre, aparece el cromo y las páginas donde se pega.
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { Cromo } from './Cromo.js';
import { Escudo } from './Escudo.js';

export function NuevoCromo(d, { onSeguir }) {
  const boton = h('button', { class: 'btn btn--primario', type: 'button', onclick: onSeguir }, '¡Genial!');
  const el = h('section', { class: 'nuevo-cromo', 'aria-live': 'polite' },
    h('h2', { class: 'nuevo-cromo__titulo' }, '¡Nuevo cromo!'),
    h('div', { class: 'nuevo-cromo__carta' }, h('span', { class: 'nuevo-cromo__rayos', 'aria-hidden': 'true' }), Cromo(d, { tamano: 'grande' })),
    h('p', { class: 'nuevo-cromo__texto' }, 'Se ha pegado en', h('br'), h('strong', {}, `${d.paginas.length} ${d.paginas.length === 1 ? 'página' : 'páginas'}`)),
    h('ul', { class: 'nuevo-cromo__paginas' }, d.paginas.map((p) => h('li', {}, Escudo(p.escudo, { tamano: 'sm' }), p.nombre))),
    d.copias > 1 ? h('p', { class: 'nuevo-cromo__repetido' }, icon('repeat', { size: 16 }), 'Ya lo tenías: va a tus repetidos') : null,
    boton);
  el.enfocar = () => boton.focus();
  return el;
}
