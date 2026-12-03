// Botón de ajustes (engranaje) con una hoja: tema claro/oscuro y, en la demo, reiniciar.
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { leer, guardar } from '../lib/storage.js';

export function aplicarTemaGuardado() {
  const t = leer('tema');
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
}

export function Ajustes({ onReiniciarDemo = null } = {}) {
  const claro = () => document.documentElement.dataset.theme === 'light';
  const dialogo = h('dialog', { class: 'ajustes', 'aria-labelledby': 'ajustes-titulo' });
  const pintar = () => {
    // replaceChildren no se salta los null (los escribiría como texto «null»): se filtran antes
    dialogo.replaceChildren(...[
      h('h2', { id: 'ajustes-titulo', class: 'ajustes__titulo' }, 'Ajustes'),
      h('div', { class: 'ajustes__fila' },
        h('span', {}, icon(claro() ? 'sun' : 'moon', { size: 20 }), 'Tema'),
        h('div', { class: 'ajustes__opciones', role: 'group', 'aria-label': 'Tema' },
          ...[['dark', 'Oscuro'], ['light', 'Claro']].map(([v, t]) => h('button', {
            type: 'button', class: ['tab', (claro() ? 'light' : 'dark') === v && 'is-activa'], 'aria-pressed': (claro() ? 'light' : 'dark') === v ? 'true' : 'false',
            onclick: () => { document.documentElement.dataset.theme = v; guardar('tema', v); pintar(); },
          }, t)))),
      onReiniciarDemo ? h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: onReiniciarDemo }, icon('refresh-cw', { size: 18 }), 'Reiniciar la demo') : null,
      h('button', { class: 'btn btn--primario btn--compacto', type: 'button', onclick: () => dialogo.close() }, 'Cerrar'),
    ].filter(Boolean));
  };
  dialogo.addEventListener('click', (e) => { if (e.target === dialogo) dialogo.close(); });
  const boton = h('button', { class: 'icono-btn icono-btn--plano', type: 'button', 'aria-label': 'Ajustes', onclick: () => { pintar(); document.body.append(dialogo); dialogo.showModal(); } }, icon('settings', { size: 26 }));
  return boton;
}
