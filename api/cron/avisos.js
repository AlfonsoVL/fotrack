// GET /api/cron/avisos: manda los avisos al móvil que tocan ahora (13 dic; ver `avisosPush` en servicio.js). Lo llama
// cada 10 minutos la tarea de GitHub Actions `.github/workflows/avisos.yml`.
// Cada aviso tiene una clave y se apunta en push_enviados antes de mandarlo: nunca sale dos veces. Por eso no hace falta
// secreto: llamarlo de más no adelanta ni repite nada (solo manda lo que toca en su ventana) y, además, como mucho hace una
// pasada cada 4 minutos (fila 'reloj' de push_enviados). Si se define CRON_SECRET en Vercel, se exige «Bearer <secreto>».
import { timingSafeEqual } from 'node:crypto';
import { servicio, almacen } from '../_futrack.js';
import { enviarPush, clavesVapid } from '../_push.js';
import { quiereAviso } from '../../src/logica/avisosTipos.js';

const autorizado = (req) => {
  const secreto = process.env.CRON_SECRET || '';
  const dado = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!secreto) return true;
  if (dado.length !== secreto.length) return false;
  return timingSafeEqual(Buffer.from(dado), Buffer.from(secreto));
};

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (!autorizado(req)) { res.statusCode = 401; return res.end('{"error":"no autorizado"}'); }
  try {
    const claves = await clavesVapid(() => almacen.clavePushPrivada());
    if (!claves) { res.statusCode = 500; return res.end('{"error":"faltan las claves VAPID"}'); }
    if (!(await almacen.turnoAvisos())) { res.statusCode = 200; return res.end('{"saltado":"pasada reciente"}'); }
    const avisos = await servicio.avisosPush();
    const subs = await almacen.pushDe([...new Set(avisos.map((a) => a.jugador))]);
    let enviados = 0; let fallidos = 0; let nuevos = 0;
    for (const a of avisos) {
      // cada navegador recibe solo los tipos que eligió en Ajustes (null = todos)
      const suyas = subs.filter((s) => s.jugador === a.jugador && quiereAviso(s.tipos, a.tipo));
      if (!suyas.length) continue;
      if (!(await almacen.marcarAviso(a.clave))) continue; // ya salió
      nuevos += 1;
      for (const s of suyas) {
        try {
          const r = await enviarPush(s, { titulo: a.titulo, cuerpo: a.cuerpo, url: a.url, etiqueta: a.clave.split('|').slice(0, 2).join('|') }, claves);
          if (r.caducada) await almacen.borrarPush(s.endpoint);
          else await almacen.resultadoPush(s.endpoint, r.ok);
          if (r.ok) enviados += 1; else fallidos += 1;
        } catch (e) { fallidos += 1; console.error('[futrack] push', e?.message); }
      }
    }
    res.statusCode = 200;
    return res.end(JSON.stringify({ avisos: avisos.length, nuevos, enviados, fallidos }));
  } catch (e) {
    console.error('[futrack] cron avisos', e);
    res.statusCode = 500; return res.end('{"error":"fallo"}');
  }
}
