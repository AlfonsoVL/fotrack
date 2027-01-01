// Leyenda de los iconos de los cromos (5 dic, a petición del usuario: «para entender los iconos»). Sale plegada en el
// detalle del cromo (`LeyendaPlegada`) y entera en una hoja desde el álbum (`abrirLeyendaIconos`). Los números salen de
// las constantes del juego: si cambian, la leyenda cambia sola.
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { abrirHoja } from './Hoja.js';
import { Marca } from './Sello.js';
import { PlacaEspecial } from './PlacaEspecial.js';
import { NIVEL_EXTRA, CALIDAD_EXTRA, TOPE_FACIL, UMBRAL_RAREZA } from '../logica/atributos.js';
import { MAX_VETERANOS } from '../logica/equipo.js';

const num = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '+0');

const fila = (iconos, titulo, texto) => h('li', { class: 'leyenda-iconos__fila' },
  h('span', { class: 'leyenda-iconos__iconos', 'aria-hidden': 'true' }, iconos),
  h('div', {}, h('strong', {}, titulo), h('p', {}, texto)));

const grupo = (titulo, filas) => h('section', { class: 'leyenda-iconos__grupo' }, h('h4', {}, titulo), h('ul', {}, filas));

/** Las filas de la leyenda. */
export function LeyendaIconos() {
  const oro = UMBRAL_RAREZA.oro;
  const plata = UMBRAL_RAREZA.plata;
  const sello = (n, nombre, texto) => fila([Marca(`nivel-${n}`)], `${nombre} · ${num(NIVEL_EXTRA[n])}`, texto);
  return h('div', { class: 'leyenda-iconos' },
    grupo('Color del cromo: lo bueno que fue el futbolista', [
      fila([Marca('rareza-bronce')], 'Bronce', `Media de ${plata - 1} o menos.`),
      fila([Marca('rareza-plata')], 'Plata', `Media de ${plata} a ${oro - 1}.`),
      fila([Marca('rareza-oro')], 'Oro', `Media de ${oro} o más: los cracks.`),
      fila([Marca('rareza-leyenda')], 'Leyenda', 'Los más grandes, casi todos ya retirados, de los retos Leyenda.'),
    ]),
    grupo('Estrellas: cuánto te costó acertarlo', [
      fila([Marca('estrella'), Marca('estrella'), Marca('estrella')], `A la primera · ${num(CALIDAD_EXTRA[3])}`, 'Tres estrellas.'),
      fila([Marca('estrella'), Marca('estrella'), Marca('estrella-vacia')], `En 2 o 3 intentos · ${num(CALIDAD_EXTRA[2])}`, 'Dos estrellas.'),
      fila([Marca('estrella'), Marca('estrella-vacia'), Marca('estrella-vacia')], `En 4 a 6 intentos o de un sobre · ${num(CALIDAD_EXTRA[1])}`, 'Una estrella.'),
    ]),
    grupo('Sello: dónde lo conseguiste (suma a la media)', [
      sello('facil', 'Reto Fácil', `Sin extra. Desde el 2 de enero, como mucho ${TOPE_FACIL} de media, contando las estrellas.`),
      sello('normal', 'Reto Normal', 'Un poco más de media.'),
      sello('dificil', 'Reto Difícil', 'Más media.'),
      sello('leyenda', 'Reto Leyenda', 'El que más suma. Un +0 junto a la medalla quiere decir que se salió de la app durante el reto.'),
      sello('consuelo', 'Consolación', 'Te lo llevaste al fallar un reto: resta, pero es mejor que un canterano.'),
      sello('sobre', 'Sobre', 'Salió de un sobre abierto desde el 28 de diciembre: sin extra. Los de antes conservan el sello de su reto.'),
      sello('reciclaje', 'Reciclado', 'Salió al reciclar repetidos: sin extra.'),
      sello('fichaje', 'Fichado', 'Llegó del mercado: sin el extra del reto ni estrellas.'),
    ]),
    grupo('Otras marcas', [
      fila([PlacaEspecial({ efecto: 'regate', nombre: 'Habilidad especial', efectoNombre: 'Regate', principal: true }, { tamano: 'md' })],
        'Habilidad especial', 'Lo que fue su firma (regate, penaltis, reflejos…). Ayuda un poco en el partido mientras juega. Toca el cromo para verla.'),
      fila([Marca('galon')], 'Galón', 'Fue tu jugador de la semana; el número, cuántas veces. Es un recuerdo: no suma media.'),
      fila([Marca('veterano')], 'Veterano (en Mi equipo)', `Cromo de una semana anterior. Puedes alinear como mucho ${MAX_VETERANOS}.`),
      fila([Marca('canterano')], 'Canterano (en Mi equipo)', 'Chaval de la cantera que cubre un hueco sin cromo.'),
    ]));
}

/** Plegada, para el final del detalle del cromo. */
export const LeyendaPlegada = () => h('details', { class: 'cromo-detalle__bloque leyenda-iconos__plegada' },
  h('summary', {}, icon('circle-help', { size: 18 }), '¿Qué significa cada icono?'),
  LeyendaIconos());

/** En hoja aparte (botón del álbum). */
export function abrirLeyendaIconos() {
  abrirHoja({ titulo: 'Iconos de los cromos', clase: 'hoja--leyenda-iconos', contenido: LeyendaIconos() });
}
