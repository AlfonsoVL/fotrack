// Botón de ajustes (engranaje) con una hoja: tema claro/oscuro y, en la demo, reiniciar.
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { leer, guardar } from '../lib/storage.js';

export function aplicarTemaGuardado() {
  const t = leer('tema');
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
}

// Instalación como app: el aviso nativo (Android y escritorio) se guarda al llegar; en iPhone solo hay instrucciones.
let avisoInstalar = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); avisoInstalar = e; });
window.addEventListener('appinstalled', () => { avisoInstalar = null; });
const yaInstalada = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
const esIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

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
      yaInstalada() ? null : h('div', { class: 'ajustes__instalar' },
        avisoInstalar
          ? h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: async () => { const a = avisoInstalar; avisoInstalar = null; a.prompt(); await a.userChoice.catch(() => {}); pintar(); } }, icon('download', { size: 18 }), 'Instalar la app')
          : h('p', { class: 'texto-suave' }, icon('download', { size: 16 }), esIos()
            ? ' Para instalarla: toca Compartir en Safari y elige «Añadir a pantalla de inicio».'
            : ' Para instalarla: abre el menú del navegador y elige «Instalar app» o «Añadir a pantalla de inicio».')),
      onReiniciarDemo ? h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: onReiniciarDemo }, icon('refresh-cw', { size: 18 }), 'Reiniciar la demo') : null,
      h('button', { class: 'btn btn--primario btn--compacto', type: 'button', onclick: () => dialogo.close() }, 'Cerrar'),
    ].filter(Boolean));
  };
  dialogo.addEventListener('click', (e) => { if (e.target === dialogo) dialogo.close(); });
  const boton = h('button', { class: 'icono-btn icono-btn--plano', type: 'button', 'aria-label': 'Ajustes', onclick: () => { pintar(); document.body.append(dialogo); dialogo.showModal(); } }, icon('settings', { size: 26 }));
  return boton;
}
