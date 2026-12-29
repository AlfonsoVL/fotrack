// Cabecera con imagen de las cuatro pestañas de Mi equipo (29 dic, a petición del usuario: como la de Estadio): la
// ilustración a todo el ancho y, encima, una placa dorada con el nombre de lo que se ve. Imágenes en
// public/iconos/<imagen>-hero.webp (tools/preparar_cabeceras.py).
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

/**
 * `encima` = lo que va centrado sobre la placa (escudo, retrato). Con `onEditar`, la placa es un botón con lápiz y
 * `etiqueta` dice qué cambia.
 */
export function CabeceraSeccion({ imagen, nombre, encima = null, onEditar = null, etiqueta = '' }) {
  return h('div', { class: ['cabecera-img', `cabecera-img--${imagen}`] },
    // Sin carga diferida: la pestaña se repinta entera al guardar y la imagen parpadearía
    h('img', { class: 'cabecera-img__foto', src: `/iconos/${imagen}-hero.webp`, alt: '', decoding: 'sync' }),
    encima ? h('div', { class: 'cabecera-img__encima' }, encima) : null,
    onEditar ? h('button', { class: 'cabecera-img__placa', type: 'button', onclick: onEditar, 'aria-label': `${nombre}. ${etiqueta}` },
      h('strong', {}, nombre), h('span', { class: 'cabecera-img__lapiz' }, icon('pencil', { size: 16 })))
      : h('p', { class: 'cabecera-img__placa is-fija' }, h('strong', {}, nombre)));
}
