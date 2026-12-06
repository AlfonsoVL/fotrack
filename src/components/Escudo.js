// Escudo del club: la imagen real (TheSportsDB, en `escudo.url`) o, si no hay o no carga,
// un escudo genérico con la forma, los colores y las siglas del club.
import { h } from '../lib/dom.js';

const NS = 'http://www.w3.org/2000/svg';
const FORMA = 'M32 3 58 11v20c0 17-11 27-26 32C17 58 6 48 6 31V11Z';
let n = 0;

function el(tag, attrs) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
}

function contraste(hex) {
  const v = parseInt(String(hex).replace('#', ''), 16);
  const r = (v >> 16) & 255; const g = (v >> 8) & 255; const b = v & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? '#0b1a2a' : '#ffffff';
}

/** escudo = { siglas, colores: [c1, c2], patron, nombre?, url? } */
export function Escudo(escudo, { tamano = 'md', etiqueta } = {}) {
  const alt = etiqueta || (escudo?.nombre ? `Escudo del ${escudo.nombre}` : 'Escudo de un club');
  if (escudo?.url) {
    const img = h('img', { class: ['escudo', `escudo--${tamano}`], src: escudo.url, alt, loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer' });
    // Si la imagen no carga, se cambia por el escudo genérico.
    img.addEventListener('error', () => img.replaceWith(Escudo({ ...escudo, url: null }, { tamano, etiqueta })), { once: true });
    return img;
  }
  const [c1, c2] = escudo?.colores || ['#2a587f', '#ffffff'];
  const id = `esc-${(n += 1)}`;
  const svg = el('svg', { viewBox: '0 0 64 66', class: `escudo escudo--${tamano}`, role: 'img', 'aria-label': alt });
  const defs = el('defs', {});
  const clip = el('clipPath', { id });
  clip.append(el('path', { d: FORMA }));
  defs.append(clip);
  svg.append(defs);
  const g = el('g', { 'clip-path': `url(#${id})` });
  g.append(el('rect', { x: 0, y: 0, width: 64, height: 66, fill: c1 }));
  const patron = escudo?.patron || 'liso';
  if (patron === 'rayas') {
    for (let x = 12; x < 64; x += 16) g.append(el('rect', { x, y: 0, width: 8, height: 66, fill: c2 }));
  } else if (patron === 'mitad') {
    g.append(el('rect', { x: 32, y: 0, width: 32, height: 66, fill: c2 }));
  } else if (patron === 'banda') {
    g.append(el('path', { d: 'M0 46 46 0h14L0 60Z', fill: c2 }));
  } else if (patron === 'franja') {
    g.append(el('rect', { x: 0, y: 24, width: 64, height: 16, fill: c2 }));
  } else if (patron === 'centro') {
    g.append(el('rect', { x: 22, y: 0, width: 20, height: 66, fill: c2 }));
  } else if (patron === 'aros') {
    for (let y = 4; y < 66; y += 16) g.append(el('rect', { x: 0, y, width: 64, height: 8, fill: c2 }));
  }
  // Placa con las siglas
  const placa = patron === 'liso' ? c1 : (patron === 'franja' ? c2 : c1);
  g.append(el('rect', { x: 10, y: 25, width: 44, height: 15, rx: 3, fill: placa, opacity: patron === 'liso' || patron === 'franja' ? 0 : 0.92 }));
  svg.append(g);
  svg.append(el('path', { d: FORMA, fill: 'none', stroke: 'rgba(255,255,255,0.85)', 'stroke-width': 3 }));
  svg.append(el('path', { d: FORMA, fill: 'none', stroke: 'rgba(0,0,0,0.35)', 'stroke-width': 1, transform: 'translate(0 1)' }));
  const t = el('text', {
    x: 32, y: 36.5, 'text-anchor': 'middle', 'dominant-baseline': 'middle',
    'font-family': 'Barlow Condensed, Arial Narrow, sans-serif', 'font-weight': 800, 'font-size': 15,
    fill: contraste(placa), 'letter-spacing': '0.5',
  });
  t.textContent = escudo?.siglas || '?';
  svg.append(t);
  return svg;
}

/** Hueco de escudo por descubrir (Leyenda). */
export function EscudoOculto({ tamano = 'md' } = {}) {
  const svg = el('svg', { viewBox: '0 0 64 66', class: `escudo escudo--${tamano} escudo--oculto`, role: 'img', 'aria-label': 'Club por descubrir' });
  svg.append(el('path', { d: FORMA, fill: 'currentColor', opacity: 0.12, stroke: 'currentColor', 'stroke-width': 2, 'stroke-dasharray': '5 4' }));
  const t = el('text', { x: 32, y: 37, 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'font-family': 'Barlow Condensed, sans-serif', 'font-weight': 800, 'font-size': 22, fill: 'currentColor' });
  t.textContent = '?';
  svg.append(t);
  return svg;
}
