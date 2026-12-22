// Cromo de los Santos Inocentes (28 dic 2026): marco, nombre y datos pintados por el juego sobre la ilustración
// (public/inocentes/<id>.webp). Las medidas van en `cqw`, así que vale para la carta grande y para la del álbum.
import { h } from '../lib/dom.js';

export const Monigote = (clase = '') => h('img', { class: ['monigote', clase], src: '/inocentes/monigote.svg', alt: '', 'aria-hidden': 'true', draggable: 'false' });
export const imagenInocente = (c) => (c.sinDibujo ? '/inocentes/monigote.svg' : `/inocentes/${c.id}.webp`);

export function CartaInocente(c, { onClick = null, mini = false } = {}) {
  // «Puede aparecer con cualquier media entre 1 y 99»: cada vez que se pinta, otra
  const media = c.mediaLoca ? 1 + Math.floor(Math.random() * 99) : null;
  const lectura = c.datos.map(([k, v]) => `${k}: ${v}`).join(', ');
  const dentro = h('span', { class: 'inocente__marco' },
    h('span', { class: ['inocente__escena', c.sinDibujo && 'is-silueta'] },
      h('img', { src: imagenInocente(c), alt: '', draggable: 'false', decoding: 'async' }),
      h('span', { class: 'inocente__num' }, `#${c.numero}`),
      media ? h('span', { class: 'inocente__media' }, h('small', {}, 'Media'), String(media)) : h('span', { class: 'inocente__fecha' }, h('small', {}, 'Dic'), '28')),
    h('span', { class: 'inocente__nombre', style: { '--largo': Math.max(c.nombre.length, 11) } }, c.nombre),
    mini ? null : h('span', { class: 'inocente__pie' },
      h('span', { class: 'inocente__apodo' }, c.apodo),
      ...c.datos.map(([k, v]) => h('span', { class: 'inocente__dato' },
        h('span', {}, k),
        typeof v === 'number' ? h('span', { class: 'inocente__barra' }, h('span', { style: { width: `${v}%` } })) : null,
        h('b', {}, String(v))))));
  const props = { class: ['inocente', mini && 'inocente--mini'], 'aria-label': `${c.nombre}, ${c.apodo}. ${lectura}` };
  return onClick ? h('button', { ...props, type: 'button', onclick: onClick }, dentro) : h('div', { ...props, role: 'img' }, dentro);
}
