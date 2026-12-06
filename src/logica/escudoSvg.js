// Escudo genérico en texto SVG (6 dic), el mismo dibujo que components/Escudo.js pero sin DOM: para las imágenes que
// se generan en el servidor (api/partido.js). escudo = { siglas, colores: [c1, c2], patron }.
const FORMA = 'M32 3 58 11v20c0 17-11 27-26 32C17 58 6 48 6 31V11Z';
const PALETA = [['#1d4fb8', '#ffffff'], ['#c8102e', '#ffffff'], ['#0b6e3b', '#ffd200'], ['#5b2d8e', '#ffffff'], ['#111111', '#f2b632'],
  ['#e85d04', '#0b1a2a'], ['#00838f', '#ffffff'], ['#ffd200', '#0a3c8c']];
const PATRONES = ['rayas', 'mitad', 'banda', 'franja', 'liso'];
const PATRONES_EXTRA = ['centro', 'aros']; // solo para escudos puestos a mano (invitados de la copa)

const hex = (c, def) => (/^#[0-9a-f]{6}$/i.test(String(c || '')) ? c : def);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function contraste(color) {
  const v = parseInt(String(color).replace('#', ''), 16);
  const r = (v >> 16) & 255; const g = (v >> 8) & 255; const b = v & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? '#0b1a2a' : '#ffffff';
}

/** El escudo genérico de un equipo de liga sin club creado (igual que components/EscudoEquipo.js). */
export function escudoPorNombre(nombre) {
  const n = [...String(nombre || '?')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const palabras = String(nombre || '?').replace(/[^\p{L}\p{N} ]/gu, '').split(/\s+/).filter((p) => p.length > 2 || /^\p{Lu}/u.test(p));
  const siglas = (palabras.length > 1 ? palabras.slice(0, 3).map((p) => p[0]).join('') : (palabras[0] || '?').slice(0, 3)).toUpperCase();
  return { siglas, colores: PALETA[n % PALETA.length], patron: PATRONES[(n >> 3) % PATRONES.length] };
}

/** Contenido SVG (sin la etiqueta <svg>) en una caja 64×66; `id` único para el recorte. */
export function escudoSvg(escudo, id, fuente = 'DejaVu Sans Condensed') {
  const c1 = hex(escudo?.colores?.[0], '#2a587f'); const c2 = hex(escudo?.colores?.[1], '#ffffff');
  const patron = PATRONES.includes(escudo?.patron) || PATRONES_EXTRA.includes(escudo?.patron) ? escudo.patron : 'liso';
  let dibujo = '';
  if (patron === 'rayas') for (let x = 12; x < 64; x += 16) dibujo += `<rect x="${x}" y="0" width="8" height="66" fill="${c2}"/>`;
  else if (patron === 'mitad') dibujo = `<rect x="32" y="0" width="32" height="66" fill="${c2}"/>`;
  else if (patron === 'banda') dibujo = `<path d="M0 46 46 0h14L0 60Z" fill="${c2}"/>`;
  else if (patron === 'franja') dibujo = `<rect x="0" y="24" width="64" height="16" fill="${c2}"/>`;
  else if (patron === 'centro') dibujo = `<rect x="22" y="0" width="20" height="66" fill="${c2}"/>`;
  else if (patron === 'aros') for (let y = 4; y < 66; y += 16) dibujo += `<rect x="0" y="${y}" width="64" height="8" fill="${c2}"/>`;
  const placa = patron === 'franja' ? c2 : c1;
  const opacidad = patron === 'liso' || patron === 'franja' ? 0 : 0.92;
  const siglas = esc(String(escudo?.siglas || '?').slice(0, 3));
  return `<defs><clipPath id="${id}"><path d="${FORMA}"/></clipPath></defs>
<g clip-path="url(#${id})"><rect x="0" y="0" width="64" height="66" fill="${c1}"/>${dibujo}
<rect x="10" y="25" width="44" height="15" rx="3" fill="${placa}" opacity="${opacidad}"/></g>
<path d="${FORMA}" fill="none" stroke="rgba(255,255,255,0.85)" stroke-width="3"/>
<path d="${FORMA}" fill="none" stroke="rgba(0,0,0,0.35)" stroke-width="1" transform="translate(0 1)"/>
<text x="32" y="37.5" text-anchor="middle" dominant-baseline="middle" font-family="${fuente}" font-weight="bold" font-size="14.5" fill="${contraste(placa)}">${siglas}</text>`;
}
