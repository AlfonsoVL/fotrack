// GET /api/imagen/<clave>: escudos subidos por los jugadores (club y liga; migración 040). La clave es el hash de la
// imagen: no dice de quién es y nunca cambia, así que el navegador la guarda un año (privada: nunca en la CDN).
import { db, mismoOrigen } from '../_comun.js';

// La imagen de una clave no cambia nunca: se guarda en la memoria de la función para no volver a bajarla de la base
const MEMORIA = new Map();

export default async function handler(req, res) {
  const fin = (estado) => { res.statusCode = estado; res.setHeader('Cache-Control', 'private, no-store'); res.end(); };
  if (req.method !== 'GET' && req.method !== 'HEAD') return fin(405);
  if (!mismoOrigen(req)) return fin(403);
  const clave = String(req.query?.clave || '');
  if (!/^[a-f0-9]{32}$/.test(clave)) return fin(404);
  try {
    let x = MEMORIA.get(clave);
    if (!x) {
      const [fila] = await db().query('select tipo, datos from futrack.imagenes where clave = $1', [clave]);
      if (!fila) return fin(404);
      x = { tipo: fila.tipo, datos: Buffer.from(fila.datos, 'base64') };
      if (MEMORIA.size >= 300) MEMORIA.clear();
      MEMORIA.set(clave, x);
    }
    const { datos } = x;
    res.statusCode = 200;
    res.setHeader('Content-Type', x.tipo === 'webp' ? 'image/webp' : 'image/png');
    res.setHeader('Content-Length', String(datos.length));
    res.setHeader('Cache-Control', 'private, max-age=31536000, immutable');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'");
    return res.end(req.method === 'HEAD' ? undefined : datos);
  } catch (e) {
    console.error('[futrack] imagen', e);
    return fin(500);
  }
}
