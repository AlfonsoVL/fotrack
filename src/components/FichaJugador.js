// Ficha circular del jugador (24 dic, diseño del usuario): la cara dentro de un aro del color de su cromo, la media con
// la que juega arriba a la derecha (en color según lo alta que es), la forma abajo y, debajo, apellido y puesto. La usan
// el campo y el banquillo de Mi equipo, la hoja de cada jugador y la leyenda «Así se lee una ficha».
// Todo se mide en --f (diámetro del círculo), así que la misma ficha vale en cualquier tamaño.
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { apellidoDe } from '../lib/format.js';
import { Avatar } from './Avatar.js';
import { Retrato } from './Retrato.js';
import { PlacaEspecial } from './PlacaEspecial.js';
import { Marca } from './Sello.js';
import { IconoPartido } from './IconoPartido.js';

/** Cortes del color de la media. Altos a propósito: con 90, el 72 % de los titulares (jornada del 20 dic) saldría verde. */
export const NIVELES_MEDIA = [
  { id: 'alta', desde: 94, texto: '94 o más' },
  { id: 'buena', desde: 88, texto: '88 a 93' },
  { id: 'justa', desde: 80, texto: '80 a 87' },
  { id: 'baja', desde: 0, texto: 'menos de 80' },
];
export const nivelMedia = (media) => NIVELES_MEDIA.find((n) => media >= n.desde).id;

export const signo = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0');

/** Forma de la semana: flecha y número, o una raya si ni suma ni resta. */
export function ChapaForma(forma) {
  const n = forma || 0;
  return h('span', { class: ['fj__forma', n > 0 ? 'is-buena' : n < 0 ? 'is-mala' : 'is-neutra'] },
    icon(n > 0 ? 'arrow-up' : n < 0 ? 'arrow-down' : 'minus', { size: 12 }), n ? signo(n) : null);
}

/** Marca de quien no puede jugar (28 dic): tarjeta roja o cruz de lesión, encima de la cara. tipo = 'sancion' | 'lesion'. */
export const MarcaBaja = (tipo) => h('span', { class: 'fj__baja' },
  tipo === 'lesion' ? IconoPartido('lesion', { perezoso: false }) : h('span', { class: 'tarjeta tarjeta--roja' }));

export const ChapaMedia = (media) => h('span', { class: ['fj__media', `is-${nivelMedia(media)}`] }, String(media));

/**
 * x = casilla o suplente de Mi equipo: { cromo, media, forma, pos, fueraDePosicion, capitan, veterano, baja }. Sin `cromo`, un
 * canterano con el retrato `cantera`. Decorativa: la etiqueta accesible la pone el botón que la envuelve.
 */
export function FichaJugador(x, { cantera = null, rol = null, pie = true, tamano = null } = {}) {
  const c = x.cromo;
  const retrato = c ? c.avatar?.retrato : cantera;
  const nombre = c ? apellidoDe(c.nombre) : 'Canterano';
  return h('span', { class: ['fj', c ? `rareza-${c.rareza}` : 'rareza-cantera', tamano && `fj--${tamano}`, x.baja && 'is-baja'], 'aria-hidden': 'true' },
    h('span', { class: 'fj__circulo' },
      h('span', { class: 'fj__cara' }, retrato ? Retrato(retrato) : Avatar(c?.avatar, { clase: 'fj__avatar' })),
      x.baja ? MarcaBaja(x.baja.tipo) : null,
      ChapaMedia(x.media),
      x.capitan ? h('span', { class: 'fj__capitan' }, 'C') : null,
      c?.especiales?.length ? PlacaEspecial(c.especiales[0], { tamano: 'mini', clase: 'fj__especial' }) : null,
      x.veterano ? Marca('veterano', { clase: 'fj__veterano' }) : null,
      c ? ChapaForma(x.forma) : null),
    pie ? h('span', { class: ['fj__nombre', nombre.length > 11 && 'is-largo'] }, nombre) : null,
    pie ? h('span', { class: ['fj__pos', x.fueraDePosicion && 'is-fuera'] },
      x.fueraDePosicion ? icon('triangle-alert', { size: 11 }) : null, rol ? `${x.pos} · ${rol}` : x.pos) : null);
}
