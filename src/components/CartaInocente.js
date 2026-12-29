// Cromo de los Santos Inocentes (28 dic 2026), sobre la ilustración de public/inocentes/<id>.webp. Con `entera`, la
// ilustración ya trae marco y nombre y el juego solo pinta la ficha; sin ella, el juego pinta también el marco y el nombre.
// Las medidas van en `cqw`, así que vale para la carta grande y para la del álbum.
import { h } from '../lib/dom.js';

export const MONIGOTE = '/inocentes/monigote.webp';
export const Monigote = (clase = '') => h('img', { class: ['monigote', clase], src: MONIGOTE, alt: '', 'aria-hidden': 'true', draggable: 'false' });
/** Para `Escudo()`: en el álbum van como un club más. */
export const ESCUDO_INOCENTES = { nombre: 'Santos Inocentes', siglas: 'SI', colores: ['#a3221b', '#ffe9a8'], url: MONIGOTE };
export const imagenInocente = (c) => `/inocentes/${c.id}.webp`;

export function CartaInocente(c, { onClick = null, mini = false } = {}) {
  // «Puede aparecer con cualquier media entre 1 y 99»: cada vez que se pinta, otra
  const media = c.mediaLoca ? 1 + Math.floor(Math.random() * 99) : null;
  const lectura = c.datos.map(([k, v]) => `${k}: ${v}`).join(', ');
  const props = { class: ['inocente', mini && 'inocente--mini', c.entera && 'inocente--entera'], 'aria-label': `${c.nombre}, ${c.apodo}. ${lectura}` };
  // Ilustración con su marco y su nombre: el juego solo añade la ficha debajo (en la mini, nada)
  const dentro = c.entera ? [
    h('img', { class: 'inocente__carta', src: imagenInocente(c), alt: '', draggable: 'false', decoding: 'async' }),
    mini ? null : h('span', { class: 'inocente__ficha' },
      h('span', { class: 'inocente__apodo' }, c.apodo),
      h('span', { class: 'inocente__valores' }, ...c.datos.map(([k, v]) => h('span', {}, h('b', {}, String(media && k === 'Media' ? media : v)), h('small', {}, k))))),
  ] : [h('span', { class: 'inocente__marco' },
    h('span', { class: 'inocente__escena' },
      h('img', { src: imagenInocente(c), alt: '', draggable: 'false', decoding: 'async' }),
      h('span', { class: 'inocente__num' }, `#${c.numero}`),
      media ? h('span', { class: 'inocente__media' }, h('small', {}, 'Media'), String(media)) : h('span', { class: 'inocente__fecha' }, h('small', {}, 'Dic'), '28')),
    h('span', { class: 'inocente__nombre', style: { '--largo': Math.max(c.nombre.length, 11) } }, c.nombre),
    mini ? null : h('span', { class: 'inocente__pie' },
      h('span', { class: 'inocente__apodo' }, c.apodo),
      ...c.datos.map(([k, v]) => h('span', { class: 'inocente__dato' },
        h('span', {}, k),
        typeof v === 'number' ? h('span', { class: 'inocente__barra' }, h('span', { style: { width: `${v}%` } })) : null,
        h('b', {}, String(v))))))];
  return onClick ? h('button', { ...props, type: 'button', onclick: onClick }, ...dentro) : h('div', { ...props, role: 'img' }, ...dentro);
}
