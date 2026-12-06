// ENSAYO TEMPORAL (6 dic, antes de la primera jornada real): GET /api/admin/ensayo?clave=<ADMIN_CLAVE>[&hora=<ISO>]
// Juega la jornada de hoy de cada liga en juego con el reloj adelantado, con los datos reales pero SIN GUARDAR NADA
// (todas las escrituras del almacén se ignoran), y devuelve un resumen o el error. Borrar después de la jornada,
// junto con el `export { almacen }` de api/_futrack.js.
import { db, enviar } from '../_comun.js';
import { almacen } from '../_futrack.js';
import { crearServicio } from '../../src/logica/servicio.js';
import { timingSafeEqual } from 'node:crypto';

export const config = { maxDuration: 60 };

function claveValida(dada) {
  const buena = process.env.ADMIN_CLAVE || '';
  if (!buena || !dada) return false;
  const a = Buffer.from(String(dada)); const b = Buffer.from(buena);
  return a.length === b.length && timingSafeEqual(a, b);
}
const LECTURA = new Set(['catalogo', 'cromos', 'entrenador', 'equipoGuardado', 'tacticasUsadas', 'favorita', 'ligasDe', 'ligaPorCodigo', 'liga', 'ofertas',
  'oferta', 'propuestas', 'propuesta', 'reciclajes', 'miembros', 'jornadas', 'charlas', 'retosDeJugadores', 'quinielasDe', 'premios', 'jugadoresSemana']);
const escrituras = [];
const soloLectura = new Proxy(almacen, {
  get(obj, k) {
    const v = obj[k];
    if (typeof v !== 'function' || LECTURA.has(k)) return typeof v === 'function' ? v.bind(obj) : v;
    return async (...args) => { escrituras.push(k); return null; };
  },
});

export default async function handler(req, res) {
  const u = new URL(req.url, 'http://x');
  if (!claveValida(u.searchParams.get('clave'))) return enviar(res, 403, { error: 'clave' });
  escrituras.length = 0;
  const horas = u.searchParams.get('hora') ? [u.searchParams.get('hora')]
    : ['2026-12-06T18:30:00Z', '2026-12-06T19:03:00Z', '2026-12-06T19:10:00Z']; // previa 19:30, directo 20:03, terminado 20:10 (Madrid)
  const ligas = await db().query("select id, nombre from futrack.ligas where estado = 'jugando'");
  const salida = [];
  for (const hora of horas) {
    const servicio = crearServicio(soloLectura, { reloj: () => new Date(hora) });
    for (const l of ligas) {
      const miembros = await almacen.miembros(l.id);
      const yo = miembros[0]?.jugador;
      const r = { hora, liga: l.nombre, miembros: miembros.length };
      try {
        const d = await servicio.directo(yo, { id: l.id, previa: true });
        r.modo = d.previa ? 'previa' : d.terminado ? 'terminado' : d.enCurso ? 'en curso' : 'otro';
        r.partidos = (d.partidos || []).map((p) => ({
          partido: `${p.equipos?.local?.nombre} ${p.golesLocal ?? ''}-${p.golesVisitante ?? ''} ${p.equipos?.visitante?.nombre}`,
          goles: (p.goles || []).length, hechos: Object.entries((p.hechos || []).reduce((m, h) => ({ ...m, [h.tipo]: (m[h.tipo] || 0) + 1 }), {})).map(([k, v]) => `${k} ${v}`).join(', '),
          condiciones: p.condiciones ? `${p.condiciones.clima} · ${p.condiciones.espectadores ?? '?'} esp. · árbitro ${p.condiciones.arbitro?.nombre ?? '—'} (${p.condiciones.arbitro?.estilo ?? '—'})` : null,
          previa: p.previa ? `${p.previa.espectadores?.total} esp. · árbitro ${p.previa.arbitro?.nombre ?? '—'} · ${p.previa.intro?.titular ?? ''}` : null,
          resumen: p.resumen ? p.resumen.slice(0, 220) : null,
          raro: /undefined|NaN|\{[A-Z]+\}/.test(JSON.stringify(p)) || null,
        }));
        if (d.terminado) {
          const lg = await servicio.liga(yo, { id: l.id });
          r.clasificacion = (lg.clasificacion || []).slice(0, 4).map((f) => `${f.posicion}. ${f.equipo} ${f.pts}`).join(' · ');
          const eq = await servicio.equipo(yo);
          r.equipo = eq?.equipo ? `ok (${eq.equipo.formacion}, cerrada ${!!eq.semana?.cerrada})` : 'sin equipo';
        }
      } catch (e) { r.error = `${e?.message || e}`; r.pila = String(e?.stack || '').split('\n').slice(0, 5).join(' | '); }
      salida.push(r);
    }
  }
  return enviar(res, 200, { ligas: ligas.length, escriturasIgnoradas: [...new Set(escrituras)], resultados: salida });
}
