// GET /api/admin/importar?clave=<ADMIN_CLAVE>&nivel=<facil|normal|dificil|leyenda>&nombres=Nombre1|Nombre2…
//     [&qid=Q123] (forzar la entidad de Wikidata, con un solo nombre) [&guardar=1] [&rehacer=1]
// `rehacer=1` borra antes al futbolista si lo creó el importador, no está verificado ni en ningún reto.
// Sin `guardar=1` solo enseña lo que importaría (vista previa, no escribe nada).
// Con `guardar=1` crea los clubes que falten, el futbolista (verificado = false), su trayectoria y su
// nombre en el buscador. Un futbolista que ya existe no se toca. Solo para el administrador.
import { db, enviar } from '../_comun.js';
import { timingSafeEqual } from 'node:crypto';
import { buscarQid, leerFutbolista, limpiar, posicionDe, bandera, normalizar, slug, siglasClub } from '../_wikidata.js';

export const config = { maxDuration: 60 };
const NIVELES = ['facil', 'normal', 'dificil', 'leyenda'];
const MAX_POR_LLAMADA = 5;

function claveValida(dada) {
  const buena = process.env.ADMIN_CLAVE || '';
  if (!buena || !dada) return false;
  const a = Buffer.from(String(dada)); const b = Buffer.from(buena);
  return a.length === b.length && timingSafeEqual(a, b);
}

// Palabras que no cuentan al comparar nombres de club («FC Barcelona» = «Fútbol Club Barcelona»).
const RELLENO = new Set(['fc', 'cf', 'club', 'futbol', 'football', 'de', 'del', 'the', 'afc', 'sc', 'ac', 'cd', 'sd', 'ud', 'sad', 'calcio', 'fk', 'sk', 'if', 'bk']);
const huella = (t) => normalizar(t).split(' ').filter((p) => p && !RELLENO.has(p)).join(' ');

async function clubesConocidos(sql) {
  const filas = await sql.query('select id, nombre, busqueda, wikidata from futrack.clubes');
  const porQid = new Map(); const porHuella = new Map();
  for (const c of filas) {
    if (c.wikidata) porQid.set(c.wikidata, c.id);
    for (const n of [c.nombre, c.busqueda]) if (n && huella(n)) porHuella.set(huella(n), c.id);
  }
  return { porQid, porHuella, ids: new Set(filas.map((c) => c.id)) };
}

function casarClub(t, conocidos) {
  if (conocidos.porQid.has(t.team)) return { id: conocidos.porQid.get(t.team), existe: true };
  for (const n of [t.nombre, t.nombreLargo, t.busqueda]) {
    const h = huella(n);
    if (h && conocidos.porHuella.has(h)) return { id: conocidos.porHuella.get(h), existe: true, porNombre: true };
  }
  if (conocidos.nuevos?.has(t.team)) return { id: conocidos.nuevos.get(t.team), existe: false };
  let id = slug(t.nombre) || t.team.toLowerCase();
  for (let i = 2; conocidos.ids.has(id) || [...(conocidos.nuevos?.values() || [])].includes(id); i += 1) id = `${slug(t.nombre)}-${i}`;
  (conocidos.nuevos ||= new Map()).set(t.team, id);
  return { id, existe: false };
}

const PATRON_DEFECTO = 'liso';

export default async function handler(req, res) {
  if (!claveValida(req.query?.clave)) return enviar(res, 403, { error: 'No autorizado' });
  const nivel = String(req.query?.nivel || '');
  if (!NIVELES.includes(nivel)) return enviar(res, 400, { error: 'nivel: facil | normal | dificil | leyenda' });
  const nombres = String(req.query?.nombres || '').split('|').map((x) => x.trim()).filter(Boolean).slice(0, MAX_POR_LLAMADA);
  if (!nombres.length) return enviar(res, 400, { error: 'Faltan nombres (separados por |)' });
  const qidForzado = nombres.length === 1 && /^Q\d+$/.test(String(req.query?.qid || '')) ? String(req.query.qid) : null;
  const guardar = req.query?.guardar === '1';
  const sql = db();
  const conocidos = await clubesConocidos(sql);
  const salida = [];

  for (const buscado of nombres) {
    const t0 = Date.now();
    try {
      const qid = qidForzado || await buscarQid(buscado);
      if (!qid) { salida.push({ buscado, error: 'No encontrado en Wikidata como futbolista' }); continue; }
      const d = await leerFutbolista(qid);
      const l = limpiar(d);
      // El nombre del juego es el de la lista (el conocido: «Raúl»); el de Wikidata queda como alias.
      const nombre = buscado.length >= 3 ? buscado : d.nombre;
      const id = slug(nombre);
      if (guardar && req.query?.rehacer === '1') {
        const borrables = await sql.query(`select id from futrack.futbolistas f where (id = $1 or wikidata = $2) and wikidata is not null and not verificado
          and not exists (select 1 from futrack.retos r where r.futbolista_id = f.id) and not exists (select 1 from futrack.cromos c where c.futbolista_id = f.id)`, [id, qid]);
        for (const b of borrables) {
          await sql.transaction([
            sql.query('delete from futrack.trayectorias where futbolista_id = $1', [b.id]),
            sql.query('delete from futrack.futbolistas where id = $1', [b.id]),
          ]);
        }
      }
      const [ya] = await sql.query('select id from futrack.futbolistas where id = $1 or wikidata = $2', [id, qid]);
      conocidos.nuevos = new Map();
      const trayectoria = l.trayectoria.map((t) => ({ ...t, ...casarClub(t, conocidos) }));
      const ficha = {
        buscado, qid, id, nombre, nombreWikidata: d.nombre, posicion: posicionDe(d.posicionEn), posicionWikidata: d.posicionEn,
        nacimiento: d.nacimiento, pais: d.pais.es, bandera: bandera(d.pais.iso, d.pais.sub),
        seleccion: l.seleccion, alias: [d.nombre, ...d.alias].filter((a, i, t) => a && a.length >= 3 && normalizar(a) !== normalizar(nombre) && t.findIndex((x) => normalizar(x) === normalizar(a)) === i).slice(0, 4),
        trayectoria: trayectoria.map((t) => ({ club: t.id, nombre: t.nombre, nuevo: !t.existe, desde: t.desde, hasta: t.hasta, cedido: t.cedido })),
        descartadas: l.descartadas, avisos: l.avisos, yaExiste: !!ya,
      };
      if (guardar && !ya && trayectoria.length >= 2) {
        // Todo en una transacción: o entra entero o no entra nada.
        const q = [];
        for (const t of trayectoria) {
          if (t.existe) {
            q.push(sql.query('update futrack.clubes set wikidata = coalesce(wikidata, $2) where id = $1 and (wikidata is null or wikidata = $2)', [t.id, t.team]));
            continue;
          }
          if (conocidos.ids.has(t.id)) continue; // ya lo crea otra etapa de este mismo futbolista
          const [c1, c2] = [t.colores[0] ? `#${t.colores[0]}` : '#2a587f', t.colores[1] ? `#${t.colores[1]}` : '#ffffff'];
          q.push(sql.query(`insert into futrack.clubes (id, nombre, siglas, color1, color2, patron, busqueda, pais, wikidata)
            values ($1, $2, $3, $4, $5, $6, $7, $8, $9) on conflict (id) do nothing`,
          [t.id, t.nombre, siglasClub(t.nombre), c1.toLowerCase(), c2.toLowerCase(), PATRON_DEFECTO, t.busqueda, t.pais, t.team]));
          conocidos.ids.add(t.id);
        }
        q.push(sql.query(`insert into futrack.futbolistas (id, nombre, alias, posicion, pais, bandera, nacimiento, seleccion_pais, seleccion_partidos, nivel, verificado, wikidata)
          values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, false, $11)`,
        [id, nombre, ficha.alias, ficha.posicion, ficha.pais, ficha.bandera, d.nacimiento, l.seleccion.pais, l.seleccion.partidos || 0, nivel, qid]));
        trayectoria.forEach((t, i) => q.push(sql.query('insert into futrack.trayectorias (futbolista_id, orden, club_id, desde, hasta, cedido) values ($1, $2, $3, $4, $5, $6)',
          [id, i + 1, t.id, t.desde, t.hasta, t.cedido])));
        q.push(sql.query(`insert into futrack.nombres_buscador (nombre, clave) select $1, futrack.normalizar($1)
          where not exists (select 1 from futrack.nombres_buscador where clave = futrack.normalizar($1))`, [nombre]));
        await sql.transaction(q);
        for (const t of trayectoria) if (!t.existe) { conocidos.porQid.set(t.team, t.id); }
        ficha.guardado = true;
      } else if (guardar) {
        ficha.guardado = false;
        ficha.motivo = ya ? 'Ya existe' : 'Menos de dos clubes: revisar a mano';
      }
      ficha.ms = Date.now() - t0;
      salida.push(ficha);
    } catch (e) {
      salida.push({ buscado, error: String(e?.message || e) });
    }
  }
  if (req.query?.resumen === '1') {
    const linea = (f) => (f.error ? `✗ ${f.buscado}: ${f.error}` : `${f.guardado ? '✓' : f.yaExiste ? '=' : '·'} ${f.nombre} [${f.qid}] ${f.posicion} ${f.nacimiento} ${f.bandera} sel ${f.seleccion.partidos} | `
      + f.trayectoria.map((t) => `${t.nombre}${t.nuevo ? '*' : ''} ${t.desde}-${t.hasta}${t.cedido ? ' (c)' : ''}`).join(' → ')
      + (f.avisos.length ? ` | ⚠ ${f.avisos.join('; ')}` : '') + (f.motivo ? ` | ${f.motivo}` : ''));
    res.setHeader('content-type', 'text/plain; charset=utf-8');
    res.setHeader('cache-control', 'private, no-store');
    return res.status(200).send(`${nivel}\n${salida.map(linea).join('\n')}\n`);
  }
  return enviar(res, 200, { nivel, guardar, futbolistas: salida });
}
