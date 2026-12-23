// GET /api/admin/nombres?clave=<ADMIN_CLAVE>&min=<n>[&max=<n>][&paises=Q29,Q414][&guardar=1]
// Carga en el buscador (futrack.nombres_buscador) los futbolistas de Wikidata con entre `min` y `max` artículos en
// Wikipedia (sitelinks = medida de fama): así se pueden escribir jugadores que no están en el juego (p. ej. Van Bommel).
// Nombre en español de Wikidata (o en inglés si no lo tiene); `fama` = sitelinks, para ordenar las sugerencias.
// `paises` (QIDs de nacionalidad, P27) parte la consulta: sin ella, por debajo de 40 sitelinks pasa de 60 s.
// `juego=1`: solo pone su fama a los futbolistas del juego (por su QID en futbolistas.wikidata), cuyo nombre en el
// juego no siempre es el de Wikidata («Ronaldo Nazário»), para que no queden detrás de otros menos conocidos.
// `archivo=1`: carga db/nombres/futbolistas.tsv (los mismos datos, ya bajados con tools/nombres_wikidata.py).
// Sin guardar=1 solo cuenta y enseña una muestra. Hombres (P21 = Q6581097), como los retos. Solo para el administrador.
import { db, enviar } from '../_comun.js';
import { timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';

export const config = { maxDuration: 60 };

const UA = 'Futrack/1.0 (https://fotrack.vercel.app; juego diario de futbol) node-fetch';
const SPARQL = 'https://query.wikidata.org/sparql';

function claveValida(dada) {
  const buena = process.env.ADMIN_CLAVE || '';
  if (!buena || !dada) return false;
  const a = Buffer.from(String(dada)); const b = Buffer.from(buena);
  return a.length === b.length && timingSafeEqual(a, b);
}

const consulta = (min, max, paises) => `SELECT DISTINCT ?p ?es ?en ?s WHERE {
  ${paises.length ? `VALUES ?pais { ${paises.map((q) => `wd:${q}`).join(' ')} } ?p wdt:P27 ?pais .` : ''}
  ?p wdt:P106 wd:Q937857 ; wikibase:sitelinks ?s .
  FILTER(?s >= ${min} && ?s <= ${max})
  ?p wdt:P21 wd:Q6581097 .
  OPTIONAL { ?p rdfs:label ?es FILTER(lang(?es) = "es") }
  OPTIONAL { ?p rdfs:label ?en FILTER(lang(?en) = "en") }
}`;

// Nombres que no sirven para el buscador: con paréntesis, comas, cifras o demasiado largos
const valido = (n) => n && n.length >= 3 && n.length <= 40 && !/[(),\d]/.test(n);

export default async function handler(req, res) {
  const url = new URL(req.url, 'http://x');
  if (!claveValida(url.searchParams.get('clave'))) return enviar(res, 403, { error: 'clave' });
  const min = Math.max(5, Number(url.searchParams.get('min')) || 40);
  const max = Math.max(min, Number(url.searchParams.get('max')) || 9999);
  const guardar = url.searchParams.get('guardar') === '1';
  const paises = (url.searchParams.get('paises') || '').split(',').map((q) => q.trim()).filter((q) => /^Q\d+$/.test(q)).slice(0, 12);

  const t0 = Date.now();
  if (url.searchParams.get('archivo') === '1') return cargarArchivo(res);
  if (url.searchParams.get('juego') === '1') return famaDelJuego(res, t0);
  let datos;
  try {
    const r = await fetch(`${SPARQL}?query=${encodeURIComponent(consulta(min, max, paises))}`, {
      headers: { 'user-agent': UA, accept: 'application/sparql-results+json' }, signal: AbortSignal.timeout(55000),
    });
    if (!r.ok) return enviar(res, 502, { error: `wikidata ${r.status}`, ms: Date.now() - t0 });
    datos = await r.json();
  } catch (e) {
    return enviar(res, 504, { error: String(e?.message || e), ms: Date.now() - t0 });
  }

  // Un nombre por entidad (español, si no inglés); si dos entidades dan el mismo nombre, se queda la más famosa
  const porNombre = new Map();
  for (const b of datos.results.bindings) {
    const nombre = (b.es?.value || b.en?.value || '').trim();
    if (!valido(nombre)) continue;
    const fama = Number(b.s.value);
    if ((porNombre.get(nombre) || 0) < fama) porNombre.set(nombre, fama);
  }
  const nombres = [...porNombre.keys()];
  const famas = nombres.map((n) => porNombre.get(n));
  const resumen = { min, max, paises, filas: datos.results.bindings.length, nombres: nombres.length, ms: Date.now() - t0,
    muestra: nombres.slice(0, 15) };
  if (!guardar) return enviar(res, 200, resumen);

  // Los que ya estaban (por nombre o por clave normalizada) solo suben su fama; los nuevos se añaden
  const [r] = await db().query(`with v as (select n, f from unnest($1::text[], $2::int[]) as t(n, f)),
    sube as (update futrack.nombres_buscador nb set fama = greatest(nb.fama, v.f) from v
      where nb.clave = futrack.normalizar(v.n) returning 1),
    nuevos as (insert into futrack.nombres_buscador (nombre, clave, fama)
      select distinct on (futrack.normalizar(v.n)) v.n, futrack.normalizar(v.n), v.f from v
      where not exists (select 1 from futrack.nombres_buscador nb where nb.clave = futrack.normalizar(v.n))
      order by futrack.normalizar(v.n), v.f desc
      on conflict do nothing returning 1)
    select (select count(*) from sube) as actualizados, (select count(*) from nuevos) as nuevos,
      (select count(*) from futrack.nombres_buscador) as total`, [nombres, famas]);
  return enviar(res, 200, { ...resumen, ...r });
}

async function famaDelJuego(res, t0) {
  const sql = db();
  const filas = await sql.query("select nombre, wikidata from futrack.futbolistas where wikidata ~ '^Q[0-9]+$'");
  const qids = [...new Set(filas.map((f) => f.wikidata))];
  const fama = {};
  const etiquetas = {};
  for (let i = 0; i < qids.length; i += 200) {
    const q = `SELECT ?p ?s ?es ?en WHERE { VALUES ?p { ${qids.slice(i, i + 200).map((x) => `wd:${x}`).join(' ')} } ?p wikibase:sitelinks ?s .
      OPTIONAL { ?p rdfs:label ?es FILTER(lang(?es) = "es") } OPTIONAL { ?p rdfs:label ?en FILTER(lang(?en) = "en") } }`;
    const r = await fetch(`${SPARQL}?query=${encodeURIComponent(q)}`, { headers: { 'user-agent': UA, accept: 'application/sparql-results+json' }, signal: AbortSignal.timeout(25000) });
    if (!r.ok) return enviar(res, 502, { error: `wikidata ${r.status}` });
    for (const b of (await r.json()).results.bindings) {
      const q2 = b.p.value.split('/').pop();
      fama[q2] = Number(b.s.value);
      etiquetas[q2] = [b.es?.value, b.en?.value].filter(Boolean);
    }
  }
  const nombres = filas.filter((f) => fama[f.wikidata]).map((f) => f.nombre);
  const famas = filas.filter((f) => fama[f.wikidata]).map((f) => fama[f.wikidata]);
  const [r] = await sql.query(`with v as (select n, f from unnest($1::text[], $2::int[]) as t(n, f))
    , sube as (update futrack.nombres_buscador nb set fama = greatest(nb.fama, v.f) from v where nb.clave = futrack.normalizar(v.n) returning 1)
    select (select count(*) from sube) as actualizados`, [nombres, famas]);
  // Sus nombres de Wikidata (que ahora salen en el buscador) cuentan como acierto: se añaden a sus alias si faltan
  const ids = []; const alias = [];
  for (const f of filas) for (const e of etiquetas[f.wikidata] || []) { ids.push(f.wikidata); alias.push(e); }
  const nuevos = await sql.query(`with v as (select q, a from unnest($1::text[], $2::text[]) as t(q, a))
    update futrack.futbolistas fu set alias = coalesce(fu.alias, '{}') || array[v.a] from v
    where fu.wikidata = v.q and futrack.normalizar(v.a) <> futrack.normalizar(fu.nombre)
      and not exists (select 1 from unnest(coalesce(fu.alias, '{}')) x where futrack.normalizar(x) = futrack.normalizar(v.a))
    returning fu.id, v.a`, [ids, alias]);
  return enviar(res, 200, { futbolistas: filas.length, con_fama: nombres.length, ms: Date.now() - t0, ...r, alias_nuevos: nuevos });
}

// Cada línea del archivo: fama <tab> nombre. Se puede repetir sin duplicar nada.
async function cargarArchivo(res) {
  const texto = readFileSync(new URL('../../db/nombres/futbolistas.tsv', import.meta.url), 'utf8');
  const sql = db();
  const filas = texto.trim().split('\n').map((l) => l.split('\t'));
  for (let i = 0; i < filas.length; i += 10000) {
    const lote = filas.slice(i, i + 10000);
    // Los nombres con apellido que son un alias de alguien del juego no entran: sería la misma persona dos veces
    await sql.query(`with alias as (
        select distinct futrack.normalizar(a) as clave from futrack.futbolistas fu, unnest(fu.alias) a
        except select futrack.normalizar(nombre) from futrack.futbolistas)
      insert into futrack.nombres_buscador as nb (nombre, clave, fama)
      select distinct on (v.clave) v.n, v.clave, v.f
      from (select n, f, futrack.normalizar(n) as clave from unnest($1::text[], $2::int[]) as t(n, f)) v
      where length(v.clave) >= 3 and not (v.clave like '% %' and v.clave in (select clave from alias))
      order by v.clave, v.f desc
      on conflict (clave) do update set fama = excluded.fama`, [lote.map((f) => f[1]), lote.map((f) => Number(f[0]))]);
  }
  const [{ total }] = await sql.query('select count(*)::int as total from futrack.nombres_buscador');
  return enviar(res, 200, { archivo: filas.length, total });
}
