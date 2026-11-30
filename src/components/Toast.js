// Avisos flotantes breves (copiado, medalla nueva…). Región viva para lectores de pantalla.
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

function region() {
  let r = document.querySelector('.toasts');
  if (!r) {
    r = h('div', { class: 'toasts', role: 'status', 'aria-live': 'polite' });
    document.body.append(r);
  }
  return r;
}

export function Toast(texto, { tipo = 'info', icono = null, duracion = 3200, titulo = null } = {}) {
  const t = h('div', { class: ['toast', `toast--${tipo}`] },
    icono ? icon(icono, { size: 22 }) : null,
    h('div', {}, titulo ? h('strong', { class: 'toast__titulo' }, titulo) : null, h('span', {}, texto)));
  region().append(t);
  setTimeout(() => { t.classList.add('is-saliendo'); setTimeout(() => t.remove(), 300); }, duracion);
  return t;
}

export function ToastMedalla(logro) {
  return Toast(logro.descripcion, { tipo: 'medalla', icono: logro.icono || 'trophy', titulo: `¡Medalla! ${logro.nombre}`, duracion: 4500 });
}
