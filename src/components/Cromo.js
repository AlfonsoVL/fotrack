// Cromo de futbolista en tres tamaños (mini, medio, grande), con el marco de su rareza.
// La rareza no se distingue solo por el color: lleva icono y texto. Sin fotos: retrato ilustrado por capas
// (components/Retrato.js) con la camiseta del club; el avatar SVG (components/Avatar.js) queda de reserva.
import { PlacaEspecial } from './PlacaEspecial.js';
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { Avatar } from './Avatar.js';
import { Retrato } from './Retrato.js';
import { Carta, MARCOS } from './Carta.js';
import { NOMBRE_NIVEL } from '../lib/format.js';
import { Sello, Marca } from './Sello.js';

export { Sello };

export const RAREZA = {
  bronce: { nombre: 'Bronce', icono: 'goal' },
  plata: { nombre: 'Plata', icono: 'star' },
  oro: { nombre: 'Oro', icono: 'trophy' },
  leyenda: { nombre: 'Leyenda', icono: 'crown' },
};

const NOMBRE_CALIDAD = { 1: 'Calidad 1 estrella (4-6 intentos o sobre)', 2: 'Calidad 2 estrellas (2-3 intentos)', 3: 'Calidad 3 estrellas (a la primera)' };

/** Estrellas de calidad del cromo (dependen de los intentos que costó acertarlo). */
export function Estrellas(n, mini = false) {
  return h('span', { class: 'cromo__calidad', title: NOMBRE_CALIDAD[n] || '' },
    [1, 2, 3].map((i) => h('span', { class: ['estrella', i <= n && 'is-llena'] }, Marca(i <= n ? 'estrella' : 'estrella-vacia'))));
}

export function Cromo(c, { tamano = 'medio', onClick = null, etiqueta = null } = {}) {
  // En grande, las rarezas con marco ilustrado usan la carta nueva (components/Carta.js)
  if (tamano === 'grande' && MARCOS.has(c.rareza)) return Carta(c, { onClick, etiqueta });
  const r = RAREZA[c.rareza] || RAREZA.bronce;
  const mini = tamano === 'mini';
  const contenido = h('span', { class: 'cromo__marco' },
    h('span', { class: 'cromo__escena' },
      c.avatar?.retrato ? Retrato(c.avatar.retrato, { clase: 'cromo__retrato' }) : Avatar(c.avatar, { clase: 'cromo__avatar' }),
      h('span', { class: 'cromo__rareza' }, Marca(`rareza-${RAREZA[c.rareza] ? c.rareza : 'bronce'}`, { clase: 'cromo__rareza-img' }), mini ? null : r.nombre),
      h('span', { class: 'cromo__media' }, mini ? null : h('small', {}, 'Media'), String(c.atributos?.media ?? '')),
      Estrellas(c.calidad || (c.aLaPrimera ? 3 : 2), mini),
      Sello(c.nivel, { mini, sinExtra: c.sinExtra }),
      // Galón: veces que ha sido jugador de la semana (recuerdo, no suma media)
      c.galones ? h('span', { class: 'galon cromo__galon', title: `Jugador de la semana${c.galones > 1 ? ` ×${c.galones}` : ''}` },
        Marca('galon', { clase: 'galon__img' }), c.galones > 1 && !mini ? h('b', {}, String(c.galones)) : null) : null,
      // Habilidad especial (5 dic): el icono de su firma
      c.especiales?.length ? PlacaEspecial(c.especiales[0], { tamano: mini ? 'mini' : 'sm', clase: 'cromo__especial' }) : null),
    mini
      ? h('span', { class: 'cromo__pos' }, c.pos)
      : h('span', { class: 'cromo__pie' },
        h('span', { class: 'cromo__nombre' }, c.nombre),
        h('span', { class: 'cromo__linea' }, c.posicion, c.nacionalidad ? h('span', { class: 'cromo__bandera', 'aria-hidden': 'true' }, c.nacionalidad.bandera) : null)));
  const props = {
    class: ['cromo', `cromo--${tamano}`, `rareza-${c.rareza}`],
    'aria-label': etiqueta || `${c.nombre}, ${c.posicion}, cromo ${r.nombre} de ${c.calidad || 2} ${c.calidad === 1 ? 'estrella' : 'estrellas'}${NOMBRE_NIVEL[c.nivel] ? `, del reto ${NOMBRE_NIVEL[c.nivel]}` : ''}, media ${c.atributos?.media}`,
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
