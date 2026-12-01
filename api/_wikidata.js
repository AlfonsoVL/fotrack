// Importador de futbolistas desde Wikidata (CC0). Solo en el servidor.
// 1) buscarQid(nombre): entidades de wbsearchentities que sean futbolistas (P106 = Q937857); gana la de más sitelinks.
// 2) leerFutbolista(qid): datos básicos + todas las etapas de P54 (equipo) con sus calificadores.
// 3) limpiar(...): quita canteras, filiales y selecciones inferiores; suma los partidos con la selección
//    absoluta; marca cesiones (P1642 = préstamo); junta etapas seguidas en el mismo club.
// El resultado entra como `verificado = false`: se revisa a mano antes de programarlo en un reto.

const UA = 'Futrack/1.0 (https://fotrack.vercel.app; juego diario de futbol) node-fetch';
const SPARQL = 'https://query.wikidata.org/sparql?format=json&query=';
const API = 'https://www.wikidata.org/w/api.php';

const espera = (ms) => new Promise((r) => setTimeout(r, ms));

async function pedir(url, intentos = 3) {
  for (let i = 0; i < intentos; i += 1) {
    let r;
    try {
      r = await fetch(url, { headers: { 'user-agent': UA, accept: 'application/sparql-results+json, application/json' }, signal: AbortSignal.timeout(25000) });
    } catch (e) { if (i === intentos - 1) throw new Error('Wikidata tarda demasiado'); continue; }
    if (r.status === 429 || r.status >= 500) { await espera(1500 * (i + 1)); continue; }
    if (!r.ok) throw new Error(`Wikidata respondió ${r.status}`);
    return r.json();
  }
  throw new Error('Wikidata no responde (demasiadas peticiones)');
}
const sparql = async (q) => (await pedir(SPARQL + encodeURIComponent(q))).results.bindings;
const v = (b, k) => b?.[k]?.value ?? null;
const qidDe = (uri) => String(uri || '').split('/').pop();

export const normalizar = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
export const slug = (t) => normalizar(t).replace(/ /g, '-').slice(0, 40);

/** Qid del futbolista con ese nombre (el más conocido si hay varios). */
export async function buscarQid(nombre) {
  const url = `${API}?action=wbsearchentities&format=json&language=es&uselang=es&type=item&limit=12&search=${encodeURIComponent(nombre)}`;
  const ids = ((await pedir(url)).search || []).map((x) => x.id);
  if (!ids.length) return null;
  const filas = await sparql(`SELECT ?p ?sl WHERE { VALUES ?p { ${ids.map((i) => `wd:${i}`).join(' ')} }
    ?p wdt:P106 wd:Q937857; wikibase:sitelinks ?sl . }`);
  const mejor = filas.map((b) => ({ qid: qidDe(v(b, 'p')), sl: Number(v(b, 'sl')) })).sort((a, b) => b.sl - a.sl)[0];
  return mejor?.qid || null;
}

/** Bandera emoji a partir del código ISO (ES, FR…) o de la subdivisión británica (GB-ENG, GB-SCT, GB-WLS). */
export function bandera(iso2, subdivision) {
  if (iso2 && /^[A-Z]{2}$/.test(iso2)) return String.fromCodePoint(...[...iso2].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
  const m = /^GB-(ENG|SCT|WLS)$/.exec(subdivision || '');
  if (m) return String.fromCodePoint(0x1f3f4, ...[...`gb${m[1].toLowerCase()}`].map((c) => 0xe0000 + c.charCodeAt(0)), 0xe007f);
  return '🏳️';
}

export async function leerFutbolista(qid) {
  if (!/^Q\d+$/.test(qid)) throw new Error('Qid no válido');
  const [basePromesa, etapasPromesa] = [
    sparql(`SELECT ?es ?en ?nac ?posEn ?paisEs ?iso ?sub ?pais2Es ?iso2 ?sub2 WHERE {
      BIND(wd:${qid} AS ?p)
      OPTIONAL { ?p rdfs:label ?es FILTER(lang(?es) = 'es') }
      OPTIONAL { ?p rdfs:label ?en FILTER(lang(?en) = 'en') }
      OPTIONAL { ?p wdt:P569 ?nac }
      OPTIONAL { ?p wdt:P413 ?pos . ?pos rdfs:label ?posEn FILTER(lang(?posEn) = 'en') }
      OPTIONAL { ?p wdt:P1532 ?pais . ?pais rdfs:label ?paisEs FILTER(lang(?paisEs) = 'es') OPTIONAL { ?pais wdt:P297 ?iso } OPTIONAL { ?pais wdt:P300 ?sub } }
      OPTIONAL { ?p wdt:P27 ?pais2 . ?pais2 rdfs:label ?pais2Es FILTER(lang(?pais2Es) = 'es') OPTIONAL { ?pais2 wdt:P297 ?iso2 } OPTIONAL { ?pais2 wdt:P300 ?sub2 } }
    } LIMIT 1`),
    sparql(`SELECT ?st ?team ?teamEs ?teamEn ?start ?end ?apps ?acqEn WHERE {
      wd:${qid} p:P54 ?st . ?st ps:P54 ?team .
      OPTIONAL { ?st pq:P580 ?start } OPTIONAL { ?st pq:P582 ?end } OPTIONAL { ?st pq:P1350 ?apps }
      OPTIONAL { ?st pq:P1642 ?acq . ?acq rdfs:label ?acqEn FILTER(lang(?acqEn) = 'en') }
      OPTIONAL { ?team rdfs:label ?teamEs FILTER(lang(?teamEs) = 'es') }
      OPTIONAL { ?team rdfs:label ?teamEn FILTER(lang(?teamEn) = 'en') }
    }`),
  ];
  const [[base], etapas] = await Promise.all([basePromesa, etapasPromesa]);
  const alias = (await sparql(`SELECT ?alt WHERE { wd:${qid} skos:altLabel ?alt FILTER(lang(?alt) = 'es') } LIMIT 6`)).map((b) => v(b, 'alt'));
  const equipos = [...new Set(etapas.map((b) => qidDe(v(b, 'team'))))].filter((q) => /^Q\d+$/.test(q));
  const info = {};
  if (equipos.length) {
    const filas = await sparql(`SELECT ?team (GROUP_CONCAT(DISTINCT ?tl; separator='|') AS ?tipos) (GROUP_CONCAT(DISTINCT ?hex; separator='|') AS ?colores)
      (SAMPLE(?corto) AS ?c) (SAMPLE(?paisEn) AS ?pais) WHERE {
      VALUES ?team { ${equipos.map((q) => `wd:${q}`).join(' ')} }
      OPTIONAL { ?team wdt:P31 ?t . ?t rdfs:label ?tl FILTER(lang(?tl) = 'en') }
      OPTIONAL { ?team wdt:P6364 ?col . ?col wdt:P465 ?hex }
      OPTIONAL { ?team wdt:P1813 ?corto FILTER(lang(?corto) IN ('es', 'en', 'mul')) }
      OPTIONAL { ?team wdt:P17 ?tp . ?tp rdfs:label ?paisEn FILTER(lang(?paisEn) = 'en') }
    } GROUP BY ?team`);
    for (const b of filas) info[qidDe(v(b, 'team'))] = { tipos: (v(b, 'tipos') || '').toLowerCase(), colores: (v(b, 'colores') || '').split('|').filter(Boolean), corto: v(b, 'c'), pais: v(b, 'pais') };
  }
  const pais = v(base, 'paisEs') ? { es: v(base, 'paisEs'), iso: v(base, 'iso'), sub: v(base, 'sub') } : { es: v(base, 'pais2Es'), iso: v(base, 'iso2'), sub: v(base, 'sub2') };
  return {
    qid,
    nombre: v(base, 'es') || v(base, 'en'),
    nombreEn: v(base, 'en'),
    alias: alias.filter(Boolean),
    nacimiento: v(base, 'nac') ? Number(v(base, 'nac').slice(0, 4)) : null,
    posicionEn: v(base, 'posEn'),
    pais,
    etapas: etapas.map((b) => {
      const team = qidDe(v(b, 'team')); const x = info[team] || {};
      return {
        st: v(b, 'st'), team, es: v(b, 'teamEs'), en: v(b, 'teamEn'), corto: x.corto || null,
        desde: v(b, 'start') ? Number(v(b, 'start').slice(0, 4)) : null, hasta: v(b, 'end') ? Number(v(b, 'end').slice(0, 4)) : null,
        partidos: v(b, 'apps') != null ? Number(v(b, 'apps')) : null, cesion: /loan/i.test(v(b, 'acqEn') || ''),
        pais: x.pais || null, tipos: x.tipos || '', colores: x.colores || [],
      };
    }),
  };
}

// ── Limpieza (pura: se puede probar sin red) ──
const ES_SELECCION = (e) => /national (association )?football team|national team/.test(e.tipos) || /national (football|soccer) team|selecci[oó]n/i.test(`${e.en} ${e.es}`);
const ES_INFERIOR = (e) => /under-?\d\d|\bu-?\d\d\b|sub-?\d\d|olympic|ol[ií]mpic|youth|\bb\b team/i.test(`${e.en} ${e.es} ${e.tipos}`);
const ES_FILIAL = (e) => /reserve|youth|academy|farm team|b team|second team/.test(e.tipos)
  || /\s(b|c|ii|iii)$|castilla|atl[eè]tic$|juvenil|primavera|youth|academy|reserves|\bjong\b|promesas|\bu-?\d\d\b|sub-?\d\d|filial/i.test(`${e.en || ''}`.trim())
  || /\s(b|c)$|castilla|juvenil|promesas|filial/i.test(`${e.es || ''}`.trim());

/** Nombre corto del club para el juego: el «nombre corto» de Wikidata o el más breve sin coletillas. */
export function nombreCorto(e) {
  const limpio = (t) => String(t || '').replace(/\s+(Club de F[uú]tbol|F[uú]tbol Club|Football Club|Sports? Club|Soccer Club|Calcio|S\.A\.D\.)$/i, '')
    .replace(/^(Real Club Deportivo|Club Deportivo|Club Atl[eé]tico|Club de F[uú]tbol|F[uú]tbol Club|Sociedad Deportiva|Uni[oó]n Deportiva)\s+/i, (m) => m).trim();
  const opciones = [e.corto, limpio(e.es), limpio(e.en)].filter((x) => x && x.length >= 3);
  return opciones.sort((a, b) => a.length - b.length)[0] || e.es || e.en;
}

export function posicionDe(en) {
  const t = String(en || '').toLowerCase();
  if (/goalkeeper/.test(t)) return 'Portero';
  if (/defender|back|sweeper|libero/.test(t)) return 'Defensa';
  if (/midfield|playmaker/.test(t)) return 'Centrocampista';
  if (/forward|striker|winger|attacker/.test(t)) return 'Delantero';
  return 'Centrocampista';
}

/** De las etapas en bruto a { trayectoria, seleccion, descartadas, avisos }. */
export function limpiar(d) {
  const vistas = new Map();
  for (const e of d.etapas) if (!vistas.has(e.st)) vistas.set(e.st, e); // filas repetidas por varias etiquetas
  const etapas = [...vistas.values()];
  const avisos = [];
  const descartadas = [];
  const selecciones = [];
  const clubes = [];
  for (const e of etapas) {
    const nombre = e.es || e.en || e.team;
    if (ES_SELECCION(e)) {
      if (ES_INFERIOR(e)) { descartadas.push(`${nombre} (selección inferior)`); continue; }
      // Puede haber varias absolutas (p. ej. España y Cataluña): cuenta la de más partidos.
      selecciones.push({ partidos: e.partidos || 0, pais: (e.es || '').replace(/^Selecci[oó]n (de f[uú]tbol )?(masculina )?(de )?(la |el |los )?/i, '').replace(/ ?\(.*\)$/, '') || null });
      descartadas.push(`${nombre} (selección absoluta: ${e.partidos ?? '?'} partidos)`);
      continue;
    }
    if (ES_FILIAL(e)) { descartadas.push(`${nombre} (filial o cantera)`); continue; }
    if (!e.desde) { avisos.push(`${nombre}: sin año de inicio`); descartadas.push(`${nombre} (sin fechas)`); continue; }
    clubes.push(e);
  }
  clubes.sort((a, b) => a.desde - b.desde || (a.hasta ?? 9999) - (b.hasta ?? 9999));
  // Sin año de fin: hasta el inicio de la siguiente etapa (o el mismo año si es la última)
  // (la última etapa sin fin = sigue en activo: hasta el año actual)
  const ahora = new Date().getUTCFullYear();
  clubes.forEach((e, i) => {
    if (e.hasta != null) return;
    const ultima = i === clubes.length - 1;
    e.hasta = ultima ? ahora : clubes[i + 1].desde;
    avisos.push(`${e.es || e.en}: sin año de fin (${ultima ? `en activo, puesto ${ahora}` : `puesto ${e.hasta}`})`);
  });
  // Juntar etapas seguidas en el mismo club (sin cesión de por medio)
  const tray = [];
  for (const e of clubes) {
    const ult = tray[tray.length - 1];
    if (ult && ult.team === e.team && !ult.cesion && !e.cesion && e.desde <= ult.hasta + 1) { ult.hasta = Math.max(ult.hasta, e.hasta); continue; }
    tray.push({ ...e });
  }
  if (!tray.length) avisos.push('Sin clubes con fechas: revisar a mano');
  const sel = selecciones.sort((a, b) => b.partidos - a.partidos)[0] || null;
  if (!sel?.partidos) avisos.push('Sin partidos con la selección absoluta en Wikidata');
  return {
    trayectoria: tray.map((e) => ({
      team: e.team, nombre: nombreCorto(e), nombreLargo: e.es || e.en, busqueda: e.en || e.es,
      pais: e.pais === 'United Kingdom' ? null : e.pais, colores: e.colores, desde: e.desde, hasta: e.hasta, cedido: !!e.cesion,
    })),
    seleccion: { pais: sel?.pais || d.pais.es, partidos: sel?.partidos || 0 },
    descartadas, avisos,
  };
}

export function siglasClub(nombre) {
  const palabras = normalizar(nombre).toUpperCase().split(' ').filter((p) => p && !['DE', 'DEL', 'LA', 'EL', 'Y', 'CLUB', 'FUTBOL', 'FOOTBALL', 'THE'].includes(p));
  const sig = palabras.filter((p) => !['FC', 'CF', 'CD', 'SD', 'UD', 'AC', 'SC', 'AS', 'SS', 'RC', 'RCD', 'CA', 'SE', 'AFC'].includes(p));
  const base = sig.length ? sig : palabras;
  return (base.length >= 2 ? base.slice(0, 3).map((p) => p[0]).join('') : (base[0] || '???').slice(0, 3)) || '???';
}
