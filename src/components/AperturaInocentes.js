// Inocentada del 28 de diciembre: un sobre que parece el de regalo de siempre y, al abrirse, trae los cromos de los Santos
// Inocentes. El primero sale con la animación del sobre; los demás esperan boca abajo y se giran al tocarlos.
import { h, render, prefiereMenosMovimiento } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { AbrirSobre, precargar, precargarSobre } from './AbrirSobre.js';
import { CartaInocente, Monigote, imagenInocente } from './CartaInocente.js';
import { abrirHoja } from './Hoja.js';

export const verInocente = (c) => abrirHoja({ titulo: 'Santos Inocentes', clase: 'hoja--cromo', contenido: h('div', { class: 'inocente-detalle' }, CartaInocente(c)) });

export const precargarInocentes = (cartas) => Promise.all([precargarSobre('leyenda', 4000), precargar(cartas.map(imagenInocente), 4000)]);

/** cartas de `api.abrirInocentes()`; `textoSeguir` y `onSeguir` = el botón del final. */
export function AperturaInocentes(cartas, { textoSeguir, onSeguir }) {
  const [primera, ...otras] = cartas;
  const girar = (b, c) => {
    if (b.classList.contains('is-girada')) { verInocente(c); return; }
    b.classList.add('is-girada');
    b.setAttribute('aria-label', `${c.nombre}: ver el cromo`);
    if (botones.every((x) => x.classList.contains('is-girada'))) todas.hidden = true;
  };
  const botones = otras.map((c, i) => {
    const b = h('button', { class: 'inocente-giro', type: 'button', 'aria-label': `Cromo ${i + 2}: darle la vuelta`, onclick: () => girar(b, c) },
      h('span', { class: 'inocente-giro__dentro' },
        h('span', { class: 'inocente-giro__cara inocente-giro__dorso' }, Monigote()),
        h('span', { class: 'inocente-giro__cara inocente-giro__frente' }, CartaInocente(c, { mini: true }))));
    return b;
  });
  const todas = h('button', { class: 'btn btn--secundario', type: 'button', onclick: () => botones.forEach((b, i) => {
    setTimeout(() => { if (!b.classList.contains('is-girada')) girar(b, otras[i]); }, prefiereMenosMovimiento() ? 0 : i * 110);
  }) }, 'Girarlos todos');
  const seguir = h('button', { class: 'btn btn--primario', type: 'button', onclick: async () => {
    if (seguir.classList.contains('is-cargando')) return;
    seguir.classList.add('is-cargando');
    try { await onSeguir(); } finally { seguir.classList.remove('is-cargando'); }
  } }, textoSeguir);
  const resto = h('section', { class: 'inocentes-resto', hidden: true },
    h('h2', {}, `¡Y ${otras.length} más!`),
    h('p', { class: 'texto-suave' }, 'Toca cada cromo para darle la vuelta. Son de broma: no se alinean, pero se quedan en un apartado especial de tu álbum.'),
    h('div', { class: 'inocentes-rejilla' }, botones), todas, seguir);
  // Hasta que se abre, todo dice lo mismo que en un sobre normal
  const titulo = h('h2', { class: 'nuevo-cromo__titulo' }, '¡Sobre de regalo!');
  const texto = h('p', { class: 'nuevo-cromo__calidad' }, icon('package', { size: 18 }), ' Un cromo al azar, distinto para cada entrenador');
  const sobre = AbrirSobre({ nombre: primera.nombre, rareza: 'leyenda' }, {
    frente: CartaInocente(primera),
    mensaje: `¡Inocente, inocente! Te ha tocado ${primera.nombre}, ${primera.apodo}`,
    onAbierto: () => {
      titulo.textContent = '¡Inocente, inocente!';
      render(texto, 'Este sobre era de broma: feliz 28 de diciembre');
      resto.hidden = false;
      resto.classList.add('anim-fade');
    },
  });
  const el = h('div', { class: 'inocentes-apertura' }, h('section', { class: 'nuevo-cromo nuevo-cromo--sobre' }, titulo, texto, sobre), resto);
  el.enfocar = () => sobre.enfocar();
  return el;
}
