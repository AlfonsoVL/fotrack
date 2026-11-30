// Barra de navegación inferior (Inicio · Estadísticas · Medallas). El Álbum llegará después.
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

const ENTRADAS = [
  { ruta: '', etiqueta: 'Inicio', icono: 'home' },
  { ruta: 'estadisticas', etiqueta: 'Estadísticas', icono: 'chart-column' },
  { ruta: 'medallas', etiqueta: 'Medallas', icono: 'trophy' },
];

export function BottomNav() {
  const botones = ENTRADAS.map((e) => h('a', { class: 'nav__item', href: `#/${e.ruta}`, dataset: { ruta: e.ruta } },
    icon(e.icono, { size: 22 }), h('span', {}, e.etiqueta)));
  const nav = h('nav', { class: 'nav', 'aria-label': 'Navegación principal' }, botones);
  nav.marcar = (ruta) => {
    for (const b of botones) {
      const activo = b.dataset.ruta === ruta;
      b.classList.toggle('is-activo', activo);
      if (activo) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    }
  };
  return nav;
}
