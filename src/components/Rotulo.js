// Rótulo del directo (6 dic, a petición del usuario, con su diseño): «INICIO», «GOL» y «FINAL» en una banda
// translúcida que cruza la pantalla de derecha a izquierda y se desvanece, con el pitido o el sonido del gol.
// Blanco al empezar, verde en los goles (los tuyos, con más confeti y vibración) y dorado al final. Va en document.body para que no lo
// borre el repintado del directo.
import { h } from '../lib/dom.js';
import { pitar, sonarGol } from '../lib/sonidos.js';

const NS = 'http://www.w3.org/2000/svg';
function svg(viewBox, hijos, clase) {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', viewBox); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', clase);
  s.innerHTML = hijos;
  return s;
}
// Silbato con sus ondas
const SILBATO = '<g fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">'
  + '<path d="M8 44h30l8-10h14a18 18 0 1 1-18 18v-2H14a6 6 0 0 1-6-6z"/><circle cx="60" cy="52" r="7"/>'
  + '<path d="M50 14l3 9M66 10l-3 10M80 18l-8 7"/></g>';
// Portería con la red que se hunde
function red() {
  let lineas = '';
  for (let i = 0; i <= 8; i += 1) { const x = 14 + i * 11; lineas += `<path d="M${x} 10 Q ${x + 6} ${52 + Math.sin(i) * 3} ${x + 2} 92"/>`; }
  for (let j = 1; j <= 6; j += 1) { const y = 10 + j * 12; lineas += `<path d="M14 ${y} Q 60 ${y + 14} 102 ${y}"/>`; }
  return `<g fill="none" stroke="currentColor" stroke-linecap="round"><g stroke-width="1.6" opacity="0.8">${lineas}</g>`
    + '<path d="M10 92V8h96v84" stroke-width="5"/></g>';
}

/**
 * tipo: 'inicio' | 'gol' | 'final'. detalle: texto pequeño debajo («Villa · Sant Boi FC · 1-0»). mio: es tu gol.
 * sonido: false para no sonar (p. ej. al saltar al final).
 */
export function rotulo(tipo, { detalle = '', mio = false, sonido = true } = {}) {
  const palabra = { inicio: 'INICIO', gol: 'GOL', final: 'FINAL' }[tipo] || String(tipo).toUpperCase();
  const capa = h('div', { class: ['rotulo', `rotulo--${tipo}`, mio && 'is-mio'], role: 'status', 'aria-label': `${palabra}${detalle ? `. ${detalle}` : ''}` },
    h('div', { class: 'rotulo__banda' },
      h('div', { class: 'rotulo__rayas', 'aria-hidden': 'true' }),
      h('div', { class: 'rotulo__contenido' },
        h('strong', { class: 'rotulo__palabra' }, palabra),
        tipo === 'gol' ? svg('0 0 116 100', red(), 'rotulo__red') : svg('0 0 92 76', SILBATO, 'rotulo__silbato')),
      detalle ? h('span', { class: 'rotulo__detalle' }, detalle) : null),
    tipo === 'gol' ? h('div', { class: 'rotulo__confeti', 'aria-hidden': 'true' },
      Array.from({ length: mio ? 22 : 12 }, (_, i) => h('i', { style: { left: `${(i * 37) % 100}%`, 'animation-delay': `${(i % 7) * 0.06}s`, '--giro': `${(i * 53) % 360}deg` } }))) : null);
  document.body.append(capa);
  if (sonido) { if (tipo === 'gol') sonarGol(mio); else pitar(tipo); }
  try { if (tipo === 'gol') navigator.vibrate?.(mio ? [120, 60, 220] : 80); else navigator.vibrate?.(tipo === 'final' ? [60, 50, 60, 50, 240] : [240]); } catch { /* sin vibración */ }
  setTimeout(() => capa.remove(), 2700);
  return capa;
}
