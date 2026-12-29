// Inocentada del 28 de diciembre: un sobre que parece el de regalo de siempre y, al abrirse, trae un cromo de los Santos
// Inocentes.
import { h, prefiereMenosMovimiento, render } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { AbrirSobre, precargar, precargarSobre } from './AbrirSobre.js';
import { CartaInocente, MONIGOTE, Monigote, imagenInocente } from './CartaInocente.js';
import { abrirHoja } from './Hoja.js';

export const verInocente = (c) => abrirHoja({ titulo: 'Santos Inocentes', clase: 'hoja--cromo', contenido: h('div', { class: 'inocente-detalle' }, CartaInocente(c)) });

export const precargarInocente = (carta) => Promise.all([precargarSobre('leyenda', 4000), precargar([imagenInocente(carta), MONIGOTE], 4000)]);

/** carta de `api.abrirInocentes()`; `textoSeguir` y `onSeguir` = el botón del final. */
export function AperturaInocentes(carta, { textoSeguir, onSeguir }) {
  const seguir = h('button', { class: 'btn btn--primario', type: 'button', onclick: async () => {
    if (seguir.classList.contains('is-cargando')) return;
    seguir.classList.add('is-cargando');
    try { await onSeguir(); } finally { seguir.classList.remove('is-cargando'); }
  } }, textoSeguir);
  const resto = h('div', { class: 'inocentes-resto', hidden: true },
    h('p', { class: 'texto-suave' }, 'Este cromo no se alinea, pero se queda en un apartado especial de tu álbum.'), seguir);
  // Hasta que se abre, todo dice lo mismo que en un sobre normal
  const titulo = h('h2', { class: 'nuevo-cromo__titulo' }, '¡Sobre de regalo!');
  const texto = h('p', { class: 'nuevo-cromo__calidad' }, icon('package', { size: 18 }), ' Un cromo al azar, distinto para cada entrenador');
  const sobre = AbrirSobre({ nombre: carta.nombre, rareza: 'leyenda' }, {
    frente: CartaInocente(carta),
    mensaje: `¡Inocente, inocente! Te ha tocado ${carta.nombre}, ${carta.apodo}`,
    onAbierto: () => {
      render(titulo, Monigote(), '¡Inocente, inocente!');
      // El monigote de papel se pega encima del cromo, aguanta un momento y se despega: entonces se ve quién ha salido
      if (!prefiereMenosMovimiento()) {
        const pegado = Monigote('monigote--pegado');
        pegado.addEventListener('animationend', () => pegado.remove());
        sobre.querySelector('.abrir-sobre__escenario').append(pegado);
      }
      render(texto, 'Este sobre era de broma: feliz 28 de diciembre');
      resto.hidden = false;
      resto.classList.add('anim-fade');
      seguir.focus({ preventScroll: true });
    },
  });
  const el = h('div', { class: 'inocentes-apertura' }, h('section', { class: 'nuevo-cromo nuevo-cromo--sobre' }, titulo, texto, sobre), resto);
  el.enfocar = () => sobre.enfocar();
  return el;
}
