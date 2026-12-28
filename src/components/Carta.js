// Cromo grande con marco ilustrado (public/cromos/marco-<rareza>.webp, 1024×1536 con el centro transparente).
// Capas, de abajo arriba: estadio + avatar (recortados con la silueta del marco), el marco y, encima,
// todo lo que cambia de un cromo a otro (rareza, estrellas, posición, media, nombre, país y barras),
// pintado por el juego para que los números y los tramos sean siempre exactos.
// Las coordenadas son las del marco (1024×1536) y se pasan a porcentaje.
import { PlacaEspecial } from './PlacaEspecial.js';
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { Avatar } from './Avatar.js';
import { Retrato } from './Retrato.js';
import { Sello, Marca } from './Sello.js';

/** Rarezas que ya tienen marco ilustrado; las demás siguen con el cromo dibujado en CSS. */
export const MARCOS = new Set(['bronce', 'plata', 'oro', 'leyenda']);
// Diferencias de cada marco respecto al de bronce (en px del marco): la plata tiene las barras 6 px más arriba
// y más bajas; el oro tiene el borde derecho más grueso (los números de las filas van algo más a la izquierda) y la
// corona 20 px más a la derecha que la estrella del bronce (el rótulo de la rareza se centra bajo ella)
// Leyenda: la placa con alas tiene el hueco más arriba (rótulo 35 px más arriba y 12 a la derecha) y su marco
// traía 11 tramos: tools/recortar_marco.py --borrar-tramos los tapó y aquí se pintan también los vacíos.
const AJUSTE = {
  plata: { filas: -6, tramo: 29 },
  oro: { valor: -4, rareza: 20 },
  leyenda: { filas: -6, tramo: 29, rareza: 12, rarezaY: -35, calidadY: -14, vacios: true },
};

const W = 1024;
const H = 1536;
const caja = (x, y, w, hh) => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%`, width: `${(w / W) * 100}%`, height: `${(hh / H) * 100}%` });

const NOMBRE_RAREZA = { bronce: 'BRONCE', plata: 'PLATA', oro: 'ORO', leyenda: 'LEYENDA' };
// Punto del minicampo (ficha de posición, x 78-208, y 440-565): de la portería propia (abajo) a la contraria.
// Las claves son las de POS_CORTA (logica/atributos.js): POR, DEF, MC, DEL. Una posición sin entrada
// no se pinta, para no poner nunca el punto en un sitio que contradiga el rótulo.
const PUNTO = { POR: 548, DEF: 522, MC: 503, DEL: 460 };
// Filas de estadísticas: centro vertical de cada fila de tramos y x de los 10 tramos
const FILAS = [['ataque', 'Ataque', 1088], ['creacion', 'Creación', 1165], ['defensa', 'Defensa', 1242], ['porteria', 'Portería', 1319]];
const TRAMOS = [428, 471, 514, 557, 601, 644, 687, 731, 774, 817];

/** Tramos llenos de una barra de 10 (un tramo por cada 10 puntos, redondeando). */
export const tramosLlenos = (v) => Math.max(0, Math.min(10, Math.round((Number(v) || 0) / 10)));

export function Carta(c, { onClick = null, etiqueta = null } = {}) {
  const a = c.atributos || {};
  const nombre = c.nombre || '';
  const calidad = c.calidad || 1;
  const yPunto = PUNTO[c.pos];
  const aj = { filas: 0, tramo: 32, valor: 0, rareza: 0, rarezaY: 0, calidadY: 0, vacios: false, ...AJUSTE[c.rareza] };

  const contenido = [
    h('span', { class: 'carta__escena', style: { '--silueta': `url(/cromos/silueta-${c.rareza}.png)` } },
      c.avatar?.retrato ? Retrato(c.avatar.retrato, { clase: 'carta__retrato' }) : Avatar(c.avatar, { clase: 'carta__avatar' })),
    h('img', { class: 'carta__marco', src: `/cromos/marco-${c.rareza}.webp`, alt: '', draggable: 'false', decoding: 'async' }),

    h('span', { class: 'carta__rareza', style: caja(700 + aj.rareza, 190 + aj.rarezaY, 236, 60) }, NOMBRE_RAREZA[c.rareza] || ''),
    // Estrellas de calidad (intentos que costó acertarlo) dentro del escudo de la media, porque suman a la media;
    // en la placa de la rareza se leían como el rango de la carta
    c.nivel ? h('span', { class: 'carta__sello', style: caja(66, 626, 158, 60) }, Sello(c.nivel, { sinExtra: c.sinExtra })) : null,
    // Habilidad especial (5 dic): placa con su firma a la derecha, sobre la banda del nombre, con el efecto escrito
    // debajo; la secundaria, más pequeña a su izquierda
    c.especiales?.length ? h('span', { class: 'carta__especial', style: caja(784, 584, 176, 196) }, PlacaEspecial(c.especiales[0], { tamano: 'carta', cinta: true })) : null,
    c.especiales?.[1] ? h('span', { class: 'carta__especial carta__especial--2', style: caja(690, 668, 100, 112) }, PlacaEspecial(c.especiales[1], { tamano: 'carta' })) : null,
    h('span', { class: 'carta__calidad', style: caja(760, 572 + aj.calidadY, 156, 36) },
      [1, 2, 3].map((i) => h('span', { class: ['carta__estrella', i <= calidad && 'is-llena'] }, Marca(i <= calidad ? 'estrella' : 'estrella-vacia')))),

    h('span', { class: 'carta__pos', style: caja(56, 356, 168, 74) }, c.pos || ''),
    yPunto ? h('span', { class: 'carta__punto', style: { left: `${(143 / W) * 100}%`, top: `${(yPunto / H) * 100}%` } }) : null,

    h('span', { class: 'carta__media', style: caja(730, 350, 216, 230) },
      h('small', {}, 'MEDIA'), h('b', {}, String(a.media ?? ''))),

    h('span', { class: 'carta__nombre', style: { ...caja(80, 800, 860, 110), '--largo': Math.max(nombre.length, 10) } }, nombre),
    h('span', { class: 'carta__pais', style: caja(90, 945, 440, 74) },
      c.nacionalidad?.bandera ? h('span', { class: 'carta__bandera', 'aria-hidden': 'true' }, c.nacionalidad.bandera) : null,
      c.nacionalidad?.pais || ''),
    h('span', { class: 'carta__posicion', style: caja(560, 945, 400, 74) }, c.posicion || ''),

    ...FILAS.flatMap(([k, texto, y0]) => {
      const y = y0 + aj.filas;
      const llenos = tramosLlenos(a[k]);
      return [
        h('span', { class: 'carta__atributo', style: caja(212, y - 30, 210, 60) }, texto),
        ...(aj.vacios ? TRAMOS : TRAMOS.slice(0, llenos)).map((x, i) => h('span', {
          class: ['carta__tramo', i >= llenos && 'is-vacio'], style: caja(x, y - aj.tramo / 2, 49, aj.tramo),
        })),
        h('span', { class: 'carta__valor', style: caja(874 + aj.valor, y - 32, 70, 64) }, String(a[k] ?? '')),
      ];
    }),
  ];

  const props = {
    class: ['carta', `rareza-${c.rareza}`],
    'aria-label': etiqueta || `${nombre}, ${c.posicion}, cromo ${NOMBRE_RAREZA[c.rareza]?.toLowerCase()} de ${calidad} ${calidad === 1 ? 'estrella' : 'estrellas'}${c.nivel ? `, del reto ${c.nivel}` : ''}, media ${a.media}. `
      + `Ataque ${a.ataque}, creación ${a.creacion}, defensa ${a.defensa}, portería ${a.porteria}.`,
  };
  return onClick
    ? h('button', { ...props, type: 'button', onclick: onClick }, ...contenido)
    : h('div', { ...props, role: 'img' }, ...contenido);
}
