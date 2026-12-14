// Novedades (4 dic): lista de cambios del juego (src/data/novedades.js), de lo más nuevo a lo más antiguo.
// Marca como «Nuevo» lo que llegó después de la última visita (localStorage futrack.novedades.vista).
import { h, render } from '../lib/dom.js';
import { Ilustrado } from '../components/IconoPartido.js';
import { leer, guardar } from '../lib/storage.js';
import { TopBar } from '../components/TopBar.js';
import { NOVEDADES, CAMBIOS, RETIRADAS } from '../data/novedades.js';

const CLAVE = 'novedades.vista';

/** Cambios que el jugador aún no ha visto (lista vacía si los ha visto todos). */
export function novedadesSinVer() {
  const guardada = leer(CLAVE, null);
  const vista = guardada in RETIRADAS ? RETIRADAS[guardada] : guardada; // la última vista ya no está: cuenta la de debajo
  const i = CAMBIOS.findIndex((c) => c.id === vista);
  return i < 0 ? CAMBIOS : CAMBIOS.slice(0, i);
}

const fechaLarga = (iso) => {
  const t = new Date(`${iso}T12:00:00Z`).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Madrid' });
  return t[0].toUpperCase() + t.slice(1);
};

export function NovedadesScreen({ contenedor, onInicio }) {
  const nuevos = new Set(novedadesSinVer().map((c) => c.id));
  if (CAMBIOS[0]) guardar(CLAVE, CAMBIOS[0].id);
  window.dispatchEvent(new Event('futrack:avisos'));
  render(contenedor, h('div', { class: 'pantalla pantalla--novedades' },
    TopBar({ titulo: 'Novedades', onVolver: onInicio }),
    h('p', { class: 'texto-suave novedades__intro' }, 'Las funciones grandes que llegan a Futrack, de lo más nuevo a lo más antiguo. Las reglas completas de la liga están en el botón «?» de Ligas.'),
    NOVEDADES.map((d) => h('section', { class: 'novedades__dia' },
      h('h2', { class: 'novedades__fecha' }, fechaLarga(d.fecha)),
      h('ul', { class: 'novedades__lista' }, d.cambios.map((c) => h('li', { class: ['novedad', nuevos.has(c.id) && 'is-nueva'] },
        h('span', { class: 'novedad__icono', 'aria-hidden': 'true' }, Ilustrado(c.icono, 34)),
        h('div', {},
          h('h3', {}, c.titulo, nuevos.has(c.id) ? h('span', { class: 'novedad__nueva' }, 'Nuevo') : null),
          h('p', {}, c.texto)))))))));
}
