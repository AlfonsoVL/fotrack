// Rótulo del directo (6 dic, a petición del usuario, con su diseño): «INICIO», «GOL» y «FINAL» en una banda
// translúcida que cruza la pantalla de derecha a izquierda y se desvanece, con el pitido o el sonido del gol.
// Blanco al empezar, verde en los goles (los tuyos, con más confeti y vibración) y dorado al final. Va en document.body para que no lo
// borre el repintado del directo.
import { h } from '../lib/dom.js';
import { pitar, sonarGol } from '../lib/sonidos.js';
import { narrar, narrarGol } from '../lib/narrador.js';
import { IconoPartido } from './IconoPartido.js';

/**
 * tipo: 'inicio' | 'gol' | 'final'. detalle: texto pequeño debajo («Villa · Sant Boi FC · 1-0»). mio: es tu gol.
 * sonido: false para no sonar (p. ej. al saltar al final). voz (solo en el gol): lo que cambia en el marcador
 * ('adelanta' | 'empata' | 'remonta' | 'decisivo', de `jugadaMarcador`), para que el narrador lo diga tras el gol.
 */
export function rotulo(tipo, { detalle = '', mio = false, sonido = true, voz = null } = {}) {
  const palabra = { inicio: 'INICIO', gol: 'GOL', final: 'FINAL' }[tipo] || String(tipo).toUpperCase();
  const capa = h('div', { class: ['rotulo', `rotulo--${tipo}`, mio && 'is-mio'], role: 'status', 'aria-label': `${palabra}${detalle ? `. ${detalle}` : ''}` },
    h('div', { class: 'rotulo__banda' },
      h('div', { class: 'rotulo__rayas', 'aria-hidden': 'true' }),
      h('div', { class: 'rotulo__contenido' },
        h('strong', { class: 'rotulo__palabra' }, palabra),
        tipo === 'gol' ? IconoPartido('red', { clase: 'rotulo__red', perezoso: false }) : IconoPartido('silbato', { clase: 'rotulo__silbato', perezoso: false })),
      detalle ? h('span', { class: 'rotulo__detalle' }, detalle) : null),
    tipo === 'gol' ? h('div', { class: 'rotulo__confeti', 'aria-hidden': 'true' },
      Array.from({ length: mio ? 22 : 12 }, (_, i) => h('i', { style: { left: `${(i * 37) % 100}%`, 'animation-delay': `${(i % 7) * 0.06}s`, '--giro': `${(i * 53) % 360}deg` } }))) : null);
  document.body.append(capa);
  if (sonido) { if (tipo === 'gol') { sonarGol(mio); narrarGol(voz); } else { pitar(tipo); narrar(tipo); } }
  try { if (tipo === 'gol') navigator.vibrate?.(mio ? [120, 60, 220] : 80); else navigator.vibrate?.(tipo === 'final' ? [60, 50, 60, 50, 240] : [240]); } catch { /* sin vibración */ }
  setTimeout(() => capa.remove(), 2700);
  return capa;
}
