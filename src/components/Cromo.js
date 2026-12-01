// Cromo de futbolista en tres tamaños (mini, medio, grande), con el marco de su rareza.
// La rareza no se distingue solo por el color: lleva icono y texto. Sin fotos: avatar dibujado por
// capas (components/Avatar.js) con la camiseta del club.
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { Avatar } from './Avatar.js';

export const RAREZA = {
  bronce: { nombre: 'Bronce', icono: 'goal' },
  plata: { nombre: 'Plata', icono: 'star' },
  oro: { nombre: 'Oro', icono: 'trophy' },
  leyenda: { nombre: 'Leyenda', icono: 'crown' },
};

export function Cromo(c, { tamano = 'medio', onClick = null, etiqueta = null } = {}) {
  const r = RAREZA[c.rareza] || RAREZA.bronce;
  const mini = tamano === 'mini';
  const contenido = h('span', { class: 'cromo__marco' },
    h('span', { class: 'cromo__escena' },
      Avatar(c.avatar, { clase: 'cromo__avatar' }),
      h('span', { class: 'cromo__rareza' }, icon(r.icono, { size: mini ? 10 : 14, fill: r.icono !== 'goal' }), mini ? null : r.nombre),
      h('span', { class: 'cromo__media' }, mini ? null : h('small', {}, 'Media'), String(c.atributos?.media ?? '')),
      c.aLaPrimera ? h('span', { class: 'cromo__sello', title: 'Acertado a la primera' }, icon('check', { size: mini ? 9 : 14 })) : null),
    mini
      ? h('span', { class: 'cromo__pos' }, c.pos)
      : h('span', { class: 'cromo__pie' },
        h('span', { class: 'cromo__nombre' }, c.nombre),
        h('span', { class: 'cromo__linea' }, c.posicion, c.nacionalidad ? h('span', { class: 'cromo__bandera', 'aria-hidden': 'true' }, c.nacionalidad.bandera) : null)));
  const props = {
    class: ['cromo', `cromo--${tamano}`, `rareza-${c.rareza}`],
    'aria-label': etiqueta || `${c.nombre}, ${c.posicion}, cromo ${r.nombre}, media ${c.atributos?.media}${c.aLaPrimera ? ', acertado a la primera' : ''}`,
  };
  return onClick ? h('button', { ...props, type: 'button', onclick: onClick }, contenido) : h('div', { ...props, role: 'img' }, contenido);
}

/** Barras de atributos (Ataque, Creación, Defensa, Portería). */
export function Atributos(a) {
  const filas = [['ataque', 'Ataque', 'goal'], ['creacion', 'Creación', 'target'], ['defensa', 'Defensa', 'shield'], ['porteria', 'Portería', 'hand']];
  return h('dl', { class: 'atributos' }, filas.map(([k, t, ic]) => h('div', { class: ['atributo', `atributo--${k}`] },
    h('dt', {}, icon(ic, { size: 18 }), t),
    h('dd', {}, h('span', { class: 'atributo__barra' }, h('span', { style: { '--v': (a[k] || 0) / 99 } })), h('span', { class: 'atributo__valor' }, String(a[k] ?? '')))))
  );
}
