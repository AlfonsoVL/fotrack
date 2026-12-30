// Sello del nivel del reto en los cromos (3 dic): el color del cromo es la calidad del futbolista y la
// dificultad del reto donde lo conseguiste va en este sello, que suma a la media (NIVEL_EXTRA).
// Desde el 5 dic, ilustrado (public/sellos/, tools/prompts_sellos.json y tools/preparar_sellos.py): medalla del nivel
// y, al lado, lo que suma. Aquí viven también las demás marcas ilustradas de los cromos (`Marca`) y el icono de
// cada nivel para botones y títulos (`IconoNivel`).
import { h } from '../lib/dom.js';
import { NOMBRE_NIVEL } from '../lib/format.js';
import { NIVEL_EXTRA, SELLO_CONSUELO } from '../logica/atributos.js';

/** Imagen ilustrada de public/sellos/ (nivel-facil, galon, estrella, estrella-vacia, veterano, canterano, balon, rareza-oro…). */
export const Marca = (nombre, { clase = null, alt = '' } = {}) => h('img', {
  class: ['marca', clase], src: `/sellos/${nombre}.webp`, alt, draggable: 'false', decoding: 'async',
});

/** Medalla del nivel (facil, normal, dificil, leyenda) en botones, chips y títulos. */
export const IconoNivel = (nivel, { tamano = 24, clase = null } = {}) => h('img', {
  class: ['icono-nivel', clase], src: `/sellos/nivel-${nivel}.webp`, alt: '', width: tamano, height: tamano, draggable: 'false', decoding: 'async',
});

const numero = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '+0');

const TITULO = {
  consuelo: `Cromo de consolación por fallar un reto: ${numero(SELLO_CONSUELO.extra)} de media`,
  reciclaje: 'Cromo reciclado de tus repetidos: sin extra de media',
  sobre: 'Salió de un sobre: sin extra de media',
  fichaje: 'Llegó en el mercado de fichajes: sin extra de media',
};

/** Sello del nivel del reto donde se consiguió (la dificultad suma a la media; el color es la calidad del jugador). */
export function Sello(nivel, { mini = false, sinExtra = false } = {}) {
  if (!NOMBRE_NIVEL[nivel] && !TITULO[nivel]) return null;
  const extra = sinExtra ? 0 : NIVEL_EXTRA[nivel] || 0;
  const titulo = TITULO[nivel] || `Conseguido en un reto ${NOMBRE_NIVEL[nivel]}: ${extra ? `+${extra} de media` : 'sin extra de media'}${sinExtra ? ', por salir de la app durante el reto' : ''}`;
  return h('span', { class: ['cromo__sello', `nivel-${nivel}`], title: titulo, 'aria-label': titulo },
    Marca(`nivel-${nivel}`, { clase: 'cromo__sello-img' }),
    mini ? null : h('b', { class: 'cromo__sello-num' }, numero(extra)));
}
