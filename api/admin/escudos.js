// GET /api/admin/escudos?clave=<ADMIN_CLAVE>[&lote=7][&rehacer=<club_id>][&ids=<id>,<id>]
// Busca en TheSportsDB el escudo de los clubes que aún no lo tienen y lo guarda en futrack.clubes.
// Devuelve qué equipo eligió para cada club, para revisarlo. Solo para el administrador.
import { db, enviar } from '../_comun.js';
import { timingSafeEqual } from 'node:crypto';

export const config = { maxDuration: 60 };

const API = 'https://www.thesportsdb.com/api/v1/json/123/searchteams.php?t=';
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function claveValida(dada) {
  const buena = process.env.ADMIN_CLAVE || '';
  if (!buena || !dada) return false;
  const a = Buffer.from(String(dada)); const b = Buffer.from(buena);
  return a.length === b.length && timingSafeEqual(a, b);
}

function elegir(equipos, club) {
  const futbol = (equipos || []).filter((e) => (e.strSport || 'Soccer') === 'Soccer');
  const delPais = futbol.filter((e) => !club.pais || norm(e.strCountry) === norm(club.pais));
  const lista = delPais.length ? delPais : futbol;
  // Preferir el que no sea filial, femenino ni juvenil
  const limpio = lista.find((e) => !/(women|femen|feminino|\bb\b|ii|u19|u21|u23|youth|reserves)/i.test(e.strTeam || ''));
  return limpio || lista[0] || null;
}

export default async function handler(req, res) {
  if (!claveValida(req.query?.clave)) return enviar(res, 403, { error: 'No autorizado' });
  const lote = Math.min(7, Math.max(1, Number.parseInt(req.query?.lote, 10) || 7));
  const sql = db();
  if (req.query?.rehacer) await sql.query('update futrack.clubes set escudo_url = null, escudo_equipo = null where id = $1', [String(req.query.rehacer)]);
  // &ids=a,b,c: solo esos clubes (los que aún no tienen escudo), en vez de los primeros por orden
  const ids = String(req.query?.ids || '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 20);
  const clubes = ids.length
    ? await sql.query(
      'select id, nombre, busqueda, pais from futrack.clubes where escudo_url is null and busqueda is not null and id = any($2) order by id limit $1', [lote, ids])
    : await sql.query(
      'select id, nombre, busqueda, pais from futrack.clubes where escudo_url is null and busqueda is not null order by id limit $1', [lote]);
  const resultados = [];
  for (const club of clubes) {
    try {
      let r = await fetch(API + encodeURIComponent(club.busqueda), { headers: { accept: 'application/json' } });
      if (r.status === 429) {
        await espera(Math.min(20, Number(r.headers.get('retry-after')) || 15) * 1000);
        r = await fetch(API + encodeURIComponent(club.busqueda), { headers: { accept: 'application/json' } });
      }
      if (r.status === 429) { resultados.push({ id: club.id, error: 'límite de TheSportsDB, prueba en unos minutos' }); break; }
      const datos = await r.json().catch(() => ({}));
      const e = elegir(datos.teams, club);
      const url = e ? (e.strBadge || e.strTeamBadge || null) : null;
      if (url) {
        await sql.query('update futrack.clubes set escudo_url = $2, escudo_equipo = $3 where id = $1',
          [club.id, `${url}/small`, `${e.strTeam} (${e.strCountry || '?'})`]);
      }
      resultados.push({ id: club.id, buscado: club.busqueda, encontrado: e ? `${e.strTeam} · ${e.strCountry}` : null, url });
    } catch (err) {
      resultados.push({ id: club.id, error: String(err?.message || err) });
    }
    await espera(6500); // la clave gratuita corta a partir de unas 10 peticiones por minuto
  }
  const [{ quedan }] = await sql.query('select count(*)::int as quedan from futrack.clubes where escudo_url is null and busqueda is not null');
  return enviar(res, 200, { procesados: resultados.length, quedan, resultados });
}
