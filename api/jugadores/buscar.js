// GET /api/jugadores/buscar?q= → { resultados: [{ id, nombre }] }. Solo nombres, sin datos que den pistas.
import { llamar, mismoOrigen, enviar, error } from '../_comun.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return enviar(res, 405, { error: 'Método no permitido' });
  if (!mismoOrigen(req)) return enviar(res, 403, { error: 'Origen no permitido' });
  const q = String(req.query?.q || '').trim().slice(0, 60);
  if (q.length < 2) return enviar(res, 200, { resultados: [] });
  try {
    return enviar(res, 200, { resultados: await llamar('buscar_jugadores', [q]) });
  } catch (e) {
    return error(res, e);
  }
}
