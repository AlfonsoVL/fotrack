// Cuenta atrás hasta el próximo reto (medianoche de Madrid). Se para sola al salir de la pantalla.
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { segundosHastaMedianoche, relojHMS } from '../lib/format.js';

export function Countdown({ etiqueta = 'Próximo reto en' } = {}) {
  const valor = h('span', { class: 'countdown__valor' }, relojHMS(segundosHastaMedianoche()));
  const el = h('div', { class: 'countdown', role: 'timer', 'aria-label': etiqueta },
    icon('clock', { size: 18 }), h('span', { class: 'countdown__etiqueta' }, etiqueta), valor);
  const id = setInterval(() => {
    if (!el.isConnected && el.dataset.montado) { clearInterval(id); return; }
    if (el.isConnected) el.dataset.montado = '1';
    const s = segundosHastaMedianoche();
    valor.textContent = relojHMS(s);
    if (s <= 0) { clearInterval(id); el.dispatchEvent(new CustomEvent('fin', { bubbles: true })); }
  }, 1000);
  return el;
}
