// Hoja inferior (diálogo modal) para detalles y formularios. Se cierra con Escape, tocando fuera
// o con la X. Devuelve { cerrar }.
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

export function abrirHoja({ titulo, contenido, clase = '' }) {
  const d = h('dialog', { class: ['hoja', clase], 'aria-label': titulo });
  const cerrar = () => { d.close(); d.remove(); };
  d.append(
    h('header', { class: 'hoja__cabecera' },
      h('h2', { class: 'hoja__titulo' }, titulo),
      h('button', { class: 'hoja__cerrar', type: 'button', 'aria-label': 'Cerrar', onclick: cerrar }, icon('x', { size: 22 }))),
    h('div', { class: 'hoja__cuerpo' }, typeof contenido === 'function' ? contenido({ cerrar }) : contenido));
  d.addEventListener('click', (e) => { if (e.target === d) cerrar(); });
  d.addEventListener('cancel', (e) => { e.preventDefault(); cerrar(); });
  document.body.append(d);
  d.showModal();
  return { cerrar, dialogo: d };
}
