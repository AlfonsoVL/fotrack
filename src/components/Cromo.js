// Cromo de futbolista en tres tamaños (mini, medio, grande), con el marco de su rareza.
// La rareza no se distingue solo por el color: lleva icono y texto. Sin fotos: silueta con la
// camiseta del último club.
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

export const RAREZA = {
  bronce: { nombre: 'Bronce', icono: 'goal' },
  plata: { nombre: 'Plata', icono: 'star' },
  oro: { nombre: 'Oro', icono: 'trophy' },
  leyenda: { nombre: 'Leyenda', icono: 'crown' },
};

export function siluetaSVG(colores = ['#1d4fb8', '#ffffff']) {
  const [c1, c2] = colores;
  return '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">'
    + '<circle cx="50" cy="30" r="17" fill="#0a1626"/>'
    + `<path d="M14 100c0-22 14-36 36-36s36 14 36 36Z" fill="${c1}"/>`
    + `<path d="M40 64h20v36H40Z" fill="${c2}" opacity=".9"/>`
    + '<path d="M42 64l8 10 8-10" fill="none" stroke="#0a1626" stroke-width="3"/></svg>';
}

export function Cromo(c, { tamano = 'medio', onClick = null, etiqueta = null } = {}) {
  const r = RAREZA[c.rareza] || RAREZA.bronce;
  const contenido = [
    h('span', { class: 'cromo__rareza' }, icon(r.icono, { size: tamano === 'mini' ? 11 : 14, fill: r.icono !== 'goal' }), tamano !== 'mini' ? r.nombre : null),
    h('span', { class: 'cromo__media' }, tamano !== 'mini' ? h('small', {}, 'Media') : null, String(c.atributos?.media ?? '')),
    h('span', { class: 'cromo__foto', html: siluetaSVG(c.camiseta) }),
    tamano === 'mini'
      ? h('span', { class: 'cromo__pos' }, c.pos)
      : h('span', { class: 'cromo__pie' },
        h('span', { class: 'cromo__nombre' }, c.nombre),
        h('span', { class: 'cromo__linea' }, c.posicion, tamano === 'grande' && c.nacionalidad ? h('span', { class: 'cromo__pais' }, `${c.nacionalidad.bandera} ${c.nacionalidad.pais}`) : null)),
    c.aLaPrimera ? h('span', { class: 'cromo__sello', title: 'Acertado a la primera' }, icon('check', { size: tamano === 'mini' ? 10 : 14 })) : null,
  ];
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
