// Botón de tema claro/oscuro. Por defecto, oscuro (el de la guía visual).
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { leer, guardar } from '../lib/storage.js';

export function aplicarTemaGuardado() {
  const t = leer('tema');
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
}

export function ThemeToggle() {
  const actual = () => document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
  const boton = h('button', { class: 'icono-btn', type: 'button' });
  const pintar = () => {
    const claro = actual() === 'light';
    boton.replaceChildren(icon(claro ? 'moon' : 'sun', { size: 22 }));
    boton.setAttribute('aria-label', claro ? 'Cambiar a tema oscuro' : 'Cambiar a tema claro');
  };
  boton.addEventListener('click', () => {
    const nuevo = actual() === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = nuevo;
    guardar('tema', nuevo);
    pintar();
  });
  pintar();
  return boton;
}
