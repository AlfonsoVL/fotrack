// GET /p/<liga>/<jornada>/<local>/<visitante> (reescrito aquí en vercel.json): enlace para compartir un partido de liga
// (6 dic, a petición del usuario). Página con og:image propia («Previa» / «En directo» / «Jornada n» con los escudos
// de los dos equipos) y redirección al partido en la app. Con `img=1` devuelve esa imagen (JPEG 1200×630).
// Excepción a «mismo origen», como /r/: la leen los rastreadores de WhatsApp y compañía. Expone solo lo público de
// cualquier jornada (nombres y escudos de los equipos, nombre de la liga) y NUNCA el marcador (antispoiler). Los
// equipos van por su clave opaca (`refMiembro`, la misma de la clasificación), nunca por el id del jugador.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { db } from './_comun.js';
import { directoDe, directoCopaDe } from '../src/logica/equipo.js';
import { siglasDe } from '../src/logica/manager.js';
import { escudoSvg, escudoPorNombre } from '../src/logica/escudoSvg.js';

const BASE = 'https://fotrack.vercel.app';
const FUENTE = 'DejaVu Sans Condensed';
const ruta = (rel) => fileURLToPath(new URL(rel, import.meta.url));

/** La misma referencia opaca que `refMiembro` de servicio.js (si cambia allí, cambiarla aquí). */
function refMiembro(ligaId, jugadorId) {
  let x = 0x811c9dc5;
  for (const ch of `${ligaId}|${jugadorId}|futrack`) { x ^= ch.charCodeAt(0); x = Math.imul(x, 0x01000193) >>> 0; }
  return x.toString(36);
}
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sumarSemanas = (lunes, n) => new Date(Date.parse(lunes) + n * 7 * 86400000).toISOString().slice(0, 10);

/** Liga, jornada y los dos equipos (nombre, escudo) o null si algo no cuadra. */
async function datosPartido(ligaId, numero, cl, cv, esCopa = false) {
  const sql = db();
  const [liga] = await sql.query(`select id, nombre, to_char(inicio, 'YYYY-MM-DD') as inicio, total, temporada from futrack.ligas where id = $1`, [ligaId]);
  if (!liga) return null;
  // Copa (6 dic): ronda `numero` de la copa de la temporada; los invitados van como «i<n>»
  let copa = null;
  if (esCopa) {
    const [c] = await sql.query('select datos from futrack.copas where liga_id = $1 and temporada = $2', [ligaId, liga.temporada || 0]);
    copa = c?.datos || null;
    if (!copa?.rondas?.[numero - 1]) return null;
  }
  const miembros = await sql.query(`select m.jugador_id::text as jugador, m.equipo, e.club, e.colores, e.patron, e.escudo_img as "escudoImg"
    from futrack.liga_miembros m left join futrack.entrenadores e on e.jugador_id = m.jugador_id where m.liga_id = $1`, [ligaId]);
  const equipo = (clave) => {
    const inv = copa && /^i\d{1,2}$/.test(clave) ? copa.invitados?.[`inv:${clave.slice(1)}`] : null;
    if (inv) return { nombre: inv.nombre, escudo: inv.escudo || escudoPorNombre(inv.nombre), img: null };
    const m = miembros.find((x) => refMiembro(ligaId, x.jugador) === clave);
    if (!m) return null;
    if (m.club) return { nombre: m.club, escudo: { siglas: siglasDe(m.club), colores: m.colores, patron: m.patron || 'liso' }, img: m.escudoImg || null };
    return { nombre: m.equipo, escudo: escudoPorNombre(m.equipo), img: null };
  };
  const local = equipo(cl); const visitante = equipo(cv);
  if (!local || !visitante || local === visitante) return null;
  let estado = 'jugado';
  if (copa) {
    const r = copa.rondas[numero - 1];
    const d = directoCopaDe(r.semana, new Date(), (r.partidos || []).some((x) => x.prorroga) ? 120 : 90);
    estado = Date.now() < d.inicio - 3600000 ? 'futuro' : Date.now() < d.inicio ? 'previa' : d.terminado ? 'jugado' : 'directo';
    return { liga, numero, local, visitante, estado, copa: { ronda: r.nombre } };
  }
  if (liga.inicio && numero <= (liga.total || 99)) {
    // Partidos escalonados (13 dic): la jornada dura hasta que acaba el último; mientras, el enlace va al directo
    const d = directoDe(sumarSemanas(liga.inicio, numero - 1), new Date(), Math.floor(miembros.length / 2));
    estado = Date.now() < d.inicio - 3600000 ? 'futuro' : Date.now() < d.inicio ? 'previa' : d.terminado ? 'jugado' : 'directo';
  }
  return { liga, numero, local, visitante, estado };
}

const ETIQUETA = { previa: 'PREVIA', directo: 'EN DIRECTO', jugado: 'PARTIDO', futuro: 'PRÓXIMO PARTIDO' };
const COLOR = { previa: '#f2b632', directo: '#ef3b4a', jugado: '#2ee66b', futuro: '#3ea6ff' };

export async function imagen(p) {
  process.env.FONTCONFIG_FILE = ruta('./_fuentes/fonts.conf'); // antes de cargar sharp: solo la fuente que va con la función
  const sharp = (await import('sharp')).default;
  const escudoImagen = async (eq) => {
    if (!eq.img) return null;
    try {
      const [x] = await db().query('select datos from futrack.imagenes where clave = $1', [eq.img]);
      if (!x) return null;
      const png = await sharp(Buffer.from(x.datos, 'base64')).resize(300, 300, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
      return `data:image/png;base64,${png.toString('base64')}`;
    } catch { return null; }
  };
  const [il, iv] = await Promise.all([escudoImagen(p.local), escudoImagen(p.visitante)]);
  const color = COLOR[p.estado];
  const etiqueta = ETIQUETA[p.estado];
  const nombre = (t) => { const s = String(t).slice(0, 26); return { s, tam: s.length > 18 ? 38 : s.length > 13 ? 46 : 54 }; };
  const nl = nombre(p.local.nombre); const nv = nombre(p.visitante.nombre);
  const escudo = (eq, data, cx, id) => (data
    ? `<image href="${data}" x="${cx - 140}" y="140" width="280" height="280"/>`
    : `<svg x="${cx - 135}" y="140" width="270" height="279" viewBox="0 0 64 66">${escudoSvg(eq.escudo, id, FUENTE)}</svg>`);
  const ancho = 60 + etiqueta.length * 21 + (p.estado === 'directo' ? 34 : 0);
  let logo = '';
  try { logo = `<image href="data:image/png;base64,${readFileSync(ruta('../public/logo-futrack.png')).toString('base64')}" x="1014" y="28" width="152" height="72"/>`; } catch { /* sin logo */ }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<defs>
  <linearGradient id="fondo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b2034"/><stop offset="0.62" stop-color="#07111e"/><stop offset="1" stop-color="#0b3a22"/></linearGradient>
  <radialGradient id="foco" cx="0.5" cy="0.05" r="0.75"><stop offset="0" stop-color="#ffffff" stop-opacity="0.16"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>
  <radialGradient id="halo" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="${color}" stop-opacity="0.22"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>
</defs>
<rect width="1200" height="630" fill="url(#fondo)"/><rect width="1200" height="630" fill="url(#foco)"/>
<g stroke="#ffffff" stroke-opacity="0.07" stroke-width="3" fill="none"><line x1="600" y1="0" x2="600" y2="630"/><circle cx="600" cy="300" r="120"/><rect x="-60" y="150" width="200" height="300"/><rect x="1060" y="150" width="200" height="300"/></g>
<circle cx="250" cy="280" r="210" fill="url(#halo)"/><circle cx="950" cy="280" r="210" fill="url(#halo)"/>
<rect x="40" y="34" width="${ancho}" height="56" rx="28" fill="${color}" fill-opacity="0.16" stroke="${color}" stroke-width="2.5"/>
${p.estado === 'directo' ? `<circle cx="72" cy="62" r="10" fill="${color}"/>` : ''}
<text x="${p.estado === 'directo' ? 94 : 70}" y="73" font-family="${FUENTE}" font-weight="bold" font-size="32" letter-spacing="3" fill="${color}">${esc(etiqueta)}</text>
${logo}
${escudo(p.local, il, 250, 'el')}
${escudo(p.visitante, iv, 950, 'ev')}
<text x="600" y="312" text-anchor="middle" font-family="${FUENTE}" font-weight="bold" font-size="92" fill="#ffffff" fill-opacity="0.92">VS</text>
<text x="250" y="482" text-anchor="middle" font-family="${FUENTE}" font-weight="bold" font-size="${nl.tam}" fill="#ffffff">${esc(nl.s)}</text>
<text x="950" y="482" text-anchor="middle" font-family="${FUENTE}" font-weight="bold" font-size="${nv.tam}" fill="#ffffff">${esc(nv.s)}</text>
<rect x="0" y="540" width="1200" height="90" fill="#000000" fill-opacity="0.35"/>
<text x="600" y="597" text-anchor="middle" font-family="${FUENTE}" font-weight="bold" font-size="34" fill="#a9bdd0">${esc(p.copa ? `Copa de ${String(p.liga.nombre).slice(0, 26)} · ${p.copa.ronda} · Miércoles 20:00`
    : `${String(p.liga.nombre).slice(0, 34)} · Jornada ${p.numero}${p.liga.total ? ` de ${p.liga.total}` : ''} · Domingo 20:00`)}</text>
</svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 86, mozjpeg: true }).toBuffer();
}

export default async function handler(req, res) {
  const url = new URL(req.url, BASE);
  const q = url.searchParams;
  const ligaId = Number(q.get('liga'));
  const crudo = String(q.get('num') || '');
  const esCopa = /^c\d{1,2}$/.test(crudo);
  const numero = Number(esCopa ? crudo.slice(1) : crudo);
  const cl = String(q.get('l') || ''); const cv = String(q.get('v') || '');
  const valido = Number.isInteger(ligaId) && ligaId > 0 && ligaId < 1e7 && Number.isInteger(numero) && numero > 0 && numero < 100
    && /^[0-9a-z]{1,8}$/.test(cl) && /^[0-9a-z]{1,8}$/.test(cv);
  let p = null;
  try { p = valido ? await datosPartido(ligaId, numero, cl, cv, esCopa) : null; } catch (e) { console.error('[futrack] partido', e); }

  if (q.get('img') === '1') {
    if (!p) { res.statusCode = 404; res.setHeader('cache-control', 'no-store'); return res.end(); }
    try {
      const jpg = await imagen(p);
      res.statusCode = 200;
      res.setHeader('content-type', 'image/jpeg');
      res.setHeader('content-length', String(jpg.length));
      // El estado va en la URL (?e=): cada estado es una imagen distinta; un escudo cambiado tarda como mucho un día
      res.setHeader('cache-control', 'public, max-age=86400');
      return res.end(jpg);
    } catch (e) {
      console.error('[futrack] imagen partido', e);
      res.statusCode = 302; res.setHeader('location', `${BASE}/og/futrack.jpg`); return res.end();
    }
  }

  const enQue = p?.copa ? `Copa de ${p.liga.nombre} · ${p.copa.ronda}` : p ? `${p.liga.nombre} · Jornada ${p.numero}` : '';
  const titulo = p ? (p.estado === 'previa' ? `Previa · ${p.local.nombre} - ${p.visitante.nombre}`
    : p.estado === 'directo' ? `🔴 En directo · ${p.local.nombre} - ${p.visitante.nombre}`
      : `${p.local.nombre} - ${p.visitante.nombre} · ${p.copa ? p.copa.ronda : `Jornada ${p.numero}`}`) : 'Futrack · ¿Reconoces su camino?';
  const desc = p ? (p.estado === 'previa' ? `${enQue}. Alineaciones cerradas: el partido empieza a las 20:00.`
    : p.estado === 'directo' ? `${enQue}. Se está jugando ahora mismo: síguelo en directo.`
      : `${enQue}. Mira la repetición sin saber el resultado.`)
    : 'Adivina el futbolista por su trayectoria de clubes. Un reto nuevo cada día.';
  const imagenUrl = p ? `${BASE}${url.pathname.replace(/\/$/, '')}/imagen.jpg?e=${p.estado}` : `${BASE}/og/futrack.jpg`;
  const pre = p?.copa ? 'copa-' : '';
  const destino = p ? (p.estado === 'previa' || p.estado === 'directo'
    ? `/#/directo/${p.liga.id}/${pre}vivo/${encodeURIComponent(p.local.nombre)}`
    : p.estado === 'jugado' ? `/#/directo/${p.liga.id}/${pre}${p.numero}/${encodeURIComponent(p.local.nombre)}` : `/#/liga/${p.liga.id}${p.copa ? '/copa' : ''}`) : '/';
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Futrack"><meta property="og:locale" content="es_ES">
<meta property="og:url" content="${esc(`${BASE}${url.pathname}`)}">
<meta property="og:title" content="${esc(titulo)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(imagenUrl)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(titulo)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(titulo)}">
<meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${esc(imagenUrl)}">
<meta http-equiv="refresh" content="0; url=${esc(destino)}">
<script>location.replace(${JSON.stringify(destino)})</script>
</head><body style="background:#06121f;color:#fff;font-family:system-ui;text-align:center;padding:40px">
<p><a href="${esc(destino)}" style="color:#2ee66b">Ir al partido en Futrack</a></p></body></html>`;
  res.setHeader('content-type', 'text/html; charset=utf-8');
  res.setHeader('cache-control', 'public, max-age=300'); // el estado (previa, directo…) cambia: poco rato en la CDN
  res.statusCode = 200;
  res.end(html);
}
