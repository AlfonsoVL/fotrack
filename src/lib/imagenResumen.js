// La imagen para compartir el resumen del año (31 dic): 1080×1920, dibujada en el móvil con canvas. Solo cifras del propio
// jugador y su escudo; nada de los rivales.
import { escudoSvg } from '../logica/escudoSvg.js';

const ANCHO = 1080; const ALTO = 1920;
const cargar = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const deSvg = (e) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 66" width="640" height="660">${escudoSvg(e, 'r', 'sans-serif')}</svg>`)}`;

/** `datos` = { anio, club, filas: [[cifra, texto]] (hasta 6), lineas: [[rótulo, texto]] (hasta 3) } → Blob PNG o null. */
export async function imagenResumen({ anio, club, filas, lineas }) {
  const lienzo = document.createElement('canvas'); lienzo.width = ANCHO; lienzo.height = ALTO;
  const c = lienzo.getContext('2d'); if (!c) return null;
  const F = '"Barlow Condensed", "Arial Narrow", sans-serif';
  const [logo, estadio, escudo] = await Promise.all([cargar('/logo-futrack.png'), cargar('/cromos/fondo.webp'),
    club ? (async () => (club.url && await cargar(club.url)) || cargar(deSvg(club)))() : null,
    document.fonts?.load?.(`italic 900 100px ${F}`).catch(() => {}), document.fonts?.load?.(`800 60px ${F}`).catch(() => {})]);

  const fondo = c.createLinearGradient(0, 0, 0, ALTO);
  fondo.addColorStop(0, '#0d5b34'); fondo.addColorStop(0.45, '#06231f'); fondo.addColorStop(1, '#040d18');
  c.fillStyle = fondo; c.fillRect(0, 0, ANCHO, ALTO);
  if (estadio) { c.globalAlpha = 0.28; const e = Math.max(ANCHO / estadio.width, 1100 / estadio.height); c.drawImage(estadio, (ANCHO - estadio.width * e) / 2, 0, estadio.width * e, estadio.height * e); c.globalAlpha = 1; }
  const velo = c.createLinearGradient(0, 300, 0, 1100); velo.addColorStop(0, 'rgba(4,13,24,0)'); velo.addColorStop(1, 'rgba(4,13,24,.95)');
  c.fillStyle = velo; c.fillRect(0, 300, ANCHO, ALTO - 300);

  /** Texto que se encoge hasta caber en `max` píxeles. */
  const texto = (t, x, y, { tam, max = 960, peso = '900', cursiva = true, color = '#fff', alinear = 'center' }) => {
    let s = tam; c.textAlign = alinear; c.fillStyle = color;
    do { c.font = `${cursiva ? 'italic ' : ''}${peso} ${s}px ${F}`; s -= 4; } while (c.measureText(t).width > max && s > 24);
    c.fillText(t, x, y);
  };
  const caja = (x, y, w, h, borde) => { c.beginPath(); c.roundRect(x, y, w, h, 34); c.fillStyle = 'rgba(12,32,54,.82)'; c.fill(); c.lineWidth = 3; c.strokeStyle = borde; c.stroke(); };

  if (logo) { const w = 330; c.drawImage(logo, (ANCHO - w) / 2, 70, w, (w * logo.height) / logo.width); }
  texto(`MI ${anio}`, ANCHO / 2, 460, { tam: 250, color: '#ffd34d' });
  if (escudo) { const h = 250; const w = Math.min(330, (h * escudo.width) / escudo.height); c.drawImage(escudo, (ANCHO - w) / 2, 510, w, (w * escudo.height) / escudo.width); }
  if (club) texto(club.nombre.toUpperCase(), ANCHO / 2, 850, { tam: 84 });

  const y0 = 910; const alto = 210; const w = 306; const hueco = 21;
  filas.slice(0, 6).forEach(([cifra, rotulo], i) => {
    const x = 60 + (i % 3) * (w + hueco); const y = y0 + Math.floor(i / 3) * (alto + hueco);
    caja(x, y, w, alto, 'rgba(46,230,107,.45)');
    texto(String(cifra), x + w / 2, y + 122, { tam: 124, max: w - 30 });
    texto(rotulo, x + w / 2, y + 176, { tam: 40, max: w - 30, peso: '700', cursiva: false, color: '#b9cbe0' });
  });
  let y = y0 + Math.ceil(Math.min(6, filas.length) / 3) * (alto + hueco) + 8;
  for (const [rotulo, t] of lineas.slice(0, 3)) {
    caja(60, y, 960, 128, 'rgba(255,211,77,.5)');
    texto(rotulo.toUpperCase(), 100, y + 48, { tam: 34, peso: '700', cursiva: false, color: '#ffd34d', alinear: 'left', max: 880 });
    texto(t, 100, y + 104, { tam: 60, peso: '800', cursiva: false, alinear: 'left', max: 880 });
    y += 146;
  }
  texto('fotrack.vercel.app', ANCHO / 2, 1870, { tam: 46, peso: '700', cursiva: false, color: '#2ee66b' });
  return new Promise((ok) => { lienzo.toBlob(ok, 'image/png'); });
}
