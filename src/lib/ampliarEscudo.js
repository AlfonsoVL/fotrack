// Escudo en grande (17 dic, a petición del usuario): al tocar el escudo de un equipo o de una liga se abre en una capa
// a pantalla completa con su nombre. Un solo escuchador para toda la app (fase de captura: el toque no llega a la fila
// o al enlace que lo contiene). No se amplían los escudos que sirven para editar (formulario del club, escudo de la
// liga para su creador, subida de imagen) ni los que van dentro de un cromo, un retrato o el campo.
import { h } from './dom.js';

const ESCUDOS = '.escudo:not(.escudo--oculto), img.liga-cabecera__img, img.liga-card__escudo';
const FUERA = '[data-sin-ampliar], .cromo, .carta, .retrato, .mister, .campo, .form-club, .subir-escudo, button.liga-cabecera__escudo, .sorteo, .escudo-ampliado';

function nombreDe(el) {
  const t = el.getAttribute('alt') || el.getAttribute('aria-label') || '';
  return t.replace(/^Escudo (del|de la|de)\s+/i, '') || '';
}

function copia(el) {
  if (el.tagName === 'IMG') return h('img', { class: 'escudo-ampliado__img', src: el.currentSrc || el.src, alt: el.alt || 'Escudo' });
  const svg = el.cloneNode(true);
  // El clipPath del escudo dibujado lleva un id: la copia necesita el suyo.
  const clip = svg.querySelector('clipPath');
  if (clip) {
    const id = `${clip.id}-g`;
    svg.querySelectorAll('[clip-path]').forEach((g) => g.setAttribute('clip-path', `url(#${id})`));
    clip.id = id;
  }
  svg.setAttribute('class', 'escudo escudo-ampliado__img');
  return svg;
}

export function ampliarEscudo(el) {
  const nombre = nombreDe(el);
  const d = h('dialog', { class: 'escudo-ampliado', 'aria-label': nombre ? `Escudo de ${nombre}` : 'Escudo' },
    h('figure', {}, copia(el), nombre ? h('figcaption', {}, nombre) : null),
    h('p', { class: 'escudo-ampliado__pista' }, 'Toca para cerrar'));
  const cerrar = () => { d.close(); d.remove(); };
  d.addEventListener('click', cerrar);
  d.addEventListener('cancel', (e) => { e.preventDefault(); cerrar(); });
  document.body.append(d);
  d.showModal();
}

document.addEventListener('click', (e) => {
  const el = e.target instanceof Element ? e.target.closest(ESCUDOS) : null;
  if (!el || el.closest(FUERA)) return;
  e.preventDefault();
  e.stopPropagation();
  ampliarEscudo(el);
}, true);
