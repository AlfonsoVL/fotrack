// Barra inferior (diseños del álbum y del equipo): Inicio · Reto · Álbum · Mi equipo · Ligas.
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

const ENTRADAS = [
  { ruta: '', etiqueta: 'Inicio', icono: 'home' },
  { ruta: 'reto', etiqueta: 'Reto', icono: 'goal' },
  { ruta: 'album', etiqueta: 'Álbum', icono: 'layers-cromos' },
  { ruta: 'equipo', etiqueta: 'Mi equipo', icono: 'shirt' },
  { ruta: 'ligas', etiqueta: 'Ligas', icono: 'trophy' },
];

export function BottomNav() {
  const botones = ENTRADAS.map((e) => h('a', { class: 'nav__item', href: `#/${e.ruta}`, dataset: { ruta: e.ruta } },
    icon(e.icono, { size: 22 }), h('span', {}, e.etiqueta)));
  const nav = h('nav', { class: 'nav', 'aria-label': 'Navegación principal' }, botones);
  nav.marcar = (ruta) => {
    const raiz = (ruta || '').split('/')[0];
    const activa = raiz === 'liga' || raiz === 'unirse' ? 'ligas' : raiz;
    for (const b of botones) {
      const si = b.dataset.ruta === activa;
      b.classList.toggle('is-activo', si);
      if (si) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    }
  };
  return nav;
}
