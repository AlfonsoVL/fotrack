// Utilidades de las funciones de Vercel: base de datos (Neon por HTTP), sesión por cookie y respuestas.
// Las funciones no tienen lógica de juego: llaman a las funciones de Postgres del esquema futrack
// (db/migraciones), que deciden qué se puede ver en cada momento.
import { neon } from '@neondatabase/serverless';
import { randomBytes } from 'node:crypto';

let sql = null;
export function db() {
  if (!sql) {
    if (!process.env.DATABASE_URL) throw Object.assign(new Error('Falta DATABASE_URL'), { estado: 500 });
    sql = neon(process.env.DATABASE_URL);
  }
  return sql;
}

/** Ejecuta una función de Postgres que devuelve jsonb y devuelve ese valor. */
export async function llamar(funcion, params = []) {
  const marcadores = params.map((_, i) => `$${i + 1}`).join(', ');
  const filas = await db().query(`select futrack.${funcion}(${marcadores}) as r`, params);
  return filas[0]?.r;
}

const COOKIE = 'ft_sesion';
const SESIONES = new Map(); // token → { id, hasta }
const DOS_ANIOS = 60 * 60 * 24 * 730;

function leerCookie(req) {
  const c = req.headers.cookie || '';
  const m = c.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([A-Za-z0-9_-]{32,128})`));
  return m ? m[1] : null;
}

/** Devuelve el id del jugador; si no hay cookie, crea una sesión anónima nueva. */
export async function jugador(req, res) {
  let token = leerCookie(req);
  if (!token) {
    token = randomBytes(32).toString('base64url');
    res.setHeader('Set-Cookie', `${COOKIE}=${token}; Path=/; Max-Age=${DOS_ANIOS}; HttpOnly; Secure; SameSite=Lax`);
  }
  // Un token siempre es del mismo jugador: se recuerda en la memoria de la función (19 dic) para no preguntar a la base
  // en cada petición (los directos preguntan cada 3-4 s). Cada media hora se vuelve a preguntar, y así `visto_at` sigue al día.
  const ahora = Date.now();
  const s = SESIONES.get(token);
  if (s && s.hasta > ahora) return s.id;
  const filas = await db().query('select futrack.sesion($1) as id', [token]);
  if (SESIONES.size >= 5000) SESIONES.clear();
  SESIONES.set(token, { id: filas[0].id, hasta: ahora + 30 * 60 * 1000 });
  return filas[0].id;
}

/** Fija la cookie de sesión con un token nuevo (traspaso de cuenta: el token queda atado a un jugador que ya existe). */
export function nuevaSesion(res) {
  const token = randomBytes(32).toString('base64url');
  res.setHeader('Set-Cookie', `${COOKIE}=${token}; Path=/; Max-Age=${DOS_ANIOS}; HttpOnly; Secure; SameSite=Lax`);
  return token;
}

/** Solo peticiones del propio sitio (frena a otras webs; no a scripts que falsifiquen cabeceras). */
export function mismoOrigen(req) {
  const sitio = req.headers['sec-fetch-site'];
  if (sitio) return sitio === 'same-origin' || sitio === 'none';
  const origen = req.headers.origin;
  if (!origen) return true;
  try { return new URL(origen).host === req.headers.host; } catch { return false; }
}

export function enviar(res, estado, cuerpo) {
  res.statusCode = estado;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'private, no-store');
  res.end(JSON.stringify(cuerpo));
}

/** Traduce los errores de Postgres (raise exception) a un tipo que la interfaz sabe pintar. */
export function error(res, e) {
  const m = String(e?.message || '');
  if (e?.name === 'Error' && e?.tipo && e?.estado) {
    // Rechazos que la pantalla no debería provocar (23 dic: el fallo al guardar el plan B no dejó rastro en Vercel)
    if (e.tipo === 'servidor') console.warn('[futrack] rechazado:', m);
    return enviar(res, e.estado, { error: m, tipo: e.tipo });
  }
  const tipos = [
    ['No hay reto', 'sin_reto', 404], ['ya ha terminado', 'terminada', 409], ['Ya lo has probado', 'repetido', 409],
    ['No hay partida', 'sin_reto', 404], ['Hoy ya has elegido', 'ya_elegido', 409], ['Escribe un jugador', 'vacio', 400], ['Sesión no válida', 'sesion', 401], ['Demasiados intentos', 'limite', 429],
  ];
  const t = tipos.find(([texto]) => m.includes(texto));
  if (!t) console.error('[futrack]', e);
  enviar(res, t?.[2] || e?.estado || 500, { error: t ? m : 'Error del servidor', tipo: t?.[1] || 'servidor' });
}

export async function leerCuerpo(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch { return {}; } }
  return {};
}
