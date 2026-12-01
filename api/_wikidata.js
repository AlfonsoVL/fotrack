// Importador de futbolistas desde Wikidata (CC0). Solo en el servidor.
// Usa la API de Wikidata (wbsearchentities / wbgetentities), no SPARQL: responde en milisegundos.
// 1) buscarQid(nombre): entidades de wbsearchentities que sean futbolistas (P106 = Q937857); gana la de más sitelinks.
// 2) leerFutbolista(qid): datos básicos + todas las etapas de P54 (equipo) con sus calificadores.
// 3) limpiar(...): quita canteras, filiales y selecciones inferiores; suma los partidos con la selección
//    absoluta; marca cesiones (P1642 = préstamo); junta etapas seguidas en el mismo club.
// El resultado entra como `verificado = false`: se revisa a mano antes de programarlo en un reto.

const UA = 'Futrack/1.0 (https://fotrack.vercel.app; juego diario de futbol) node-fetch';
const API = 'https://www.wikidata.org/w/api.php';

const espera = (ms) => new Promise((r) => setTimeout(r, ms));

async function pedir(url, intentos = 3) {
  for (let i = 0; i < intentos; i += 1) {
    let r;
    try {
      r = await fetch(url, { headers: { 'user-agent': UA, accept: 'application/json' }, signal: AbortSignal.timeout(25000) });
    } catch (e) { if (i === intentos - 1) throw new Error('Wikidata tarda demasiado'); continue; }
    if (r.status === 429 || r.status >= 500) { await espera(1500 * (i + 1)); continue; }
    if (!r.ok) throw new Error(`Wikidata respondió ${r.status}`);
    return r.json();
  }
  throw new Error('Wikidata no responde (demasiadas peticiones)');
}

/** Entidades de Wikidata (máximo 50 por petición, se trocea solo). */
async function entidades(ids, props = 'labels|claims|sitelinks', idiomas = 'es|en') {
  const out = {};
  const lista = [...new Set(ids)].filter((q) => /^Q\d+$/.test(q));
  for (let i = 0; i < lista.length; i += 50) {
    const url = `${API}?action=wbgetentities&format=json&ids=${lista.slice(i, i + 50).join('|')}&props=${encodeURIComponent(props)}&languages=${encodeURIComponent(idiomas)}`;
    Object.assign(out, (await pedir(url)).entities || {});
  }
  return out;
}
const etiqueta = (e, l) => e?.labels?.[l]?.value || null;
const valores = (e, p) => (e?.claims?.[p] || []).filter((c) => c.rank !== 'deprecated');
const qidValor = (c) => c?.mainsnak?.datavalue?.value?.id || null;
const anio = (c) => { const t = c?.datavalue?.value?.time; const n = t ? Number(t.slice(1, 5)) : null; return n && n >= 1880 && n <= 2100 ? n : null; };
const calif = (c, p) => c?.qualifiers?.[p] || [];

const FUTBOLISTA = 'Q937857';

export const normalizar = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
export const slug = (t) => normalizar(t).replace(/ /g, '-').slice(0, 40);

/** Qid del futbolista con ese nombre (el más conocido si hay varios). */
export async function buscarQid(nombre) {
  const url = `${API}?action=wbsearchentities&format=json&language=es&uselang=es&type=item&limit=12&search=${encodeURIComponent(nombre)}`;
  const ids = ((await pedir(url)).search || []).map((x) => x.id);
  if (!ids.length) return null;
  const e = await entidades(ids, 'claims|sitelinks', 'es');
  const candidatos = ids.map((id) => e[id]).filter((x) => x && valores(x, 'P106').some((c) => qidValor(c) === FUTBOLISTA));
  candidatos.sort((x, y) => Object.keys(y.sitelinks || {}).length - Object.keys(x.sitelinks || {}).length);
  return candidatos[0]?.id || null;
}

/** Bandera emoji a partir del código ISO (ES, FR…) o de la subdivisión británica (GB-ENG, GB-SCT, GB-WLS). */
export function bandera(iso2, subdivision) {
  if (iso2 && /^[A-Z]{2}$/.test(iso2)) return String.fromCodePoint(...[...iso2].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
  const m = /^GB-(ENG|SCT|WLS)$/.exec(subdivision || '');
  if (m) return String.fromCodePoint(0x1f3f4, ...[...`gb${m[1].toLowerCase()}`].map((c) => 0xe0000 + c.charCodeAt(0)), 0xe007f);
  return '🏳️';
}

const texto = (e, p) => valores(e, p)[0]?.mainsnak?.datavalue?.value;

export async function leerFutbolista(qid) {
  if (!/^Q\d+$/.test(qid)) throw new Error('Qid no válido');
  const j = (await entidades([qid], 'labels|aliases|claims', 'es|en'))[qid];
  if (!j) throw new Error('No existe esa entidad');
  const etapasRaw = valores(j, 'P54');
  const paisId = qidValor(valores(j, 'P1532')[0]) || qidValor(valores(j, 'P27')[0]);
  const paisCivil = qidValor(valores(j, 'P27')[0]);
  const equipos = etapasRaw.map(qidValor).filter(Boolean);
  const adquisiciones = etapasRaw.flatMap((c) => calif(c, 'P1642').map((q) => q?.datavalue?.value?.id)).filter(Boolean);
  // Equipos (etiquetas, tipo, colores, nombre corto, país) + país y posición del jugador en una sola tanda.
  const posIds = valores(j, 'P413').map(qidValor).filter(Boolean);
  const e1 = await entidades([...equipos, ...adquisiciones, paisId, paisCivil, ...posIds].filter(Boolean), 'labels|claims', 'es|en|mul|pt|it|fr|de|ca|nl');
  // Segunda tanda: etiquetas de los tipos (P31), colores (P6364 → P465) y países de los equipos (P17).
  const segunda = [];
  for (const id of equipos) {
    const t = e1[id];
    segunda.push(...valores(t, 'P31').map(qidValor), ...valores(t, 'P6364').map(qidValor), qidValor(valores(t, 'P17')[0]));
  }
  const e2 = await entidades(segunda.filter(Boolean), 'labels|claims', 'en');
  const pais = e1[paisId];
  const infoEquipo = (id) => {
    const t = e1[id] || {};
    const corto = valores(t, 'P1813').map((c) => c.mainsnak?.datavalue?.value).find((x) => x && ['es', 'en', 'mul'].includes(x.language))?.text || null;
    return {
      es: etiqueta(t, 'es'), en: etiqueta(t, 'en') || etiqueta(t, 'mul') || Object.values(t.labels || {})[0]?.value || null, corto,
      tipos: valores(t, 'P31').map((c) => etiqueta(e2[qidValor(c)], 'en') || '').join('|').toLowerCase(),
      colores: valores(t, 'P6364').map((c) => texto(e2[qidValor(c)], 'P465')).filter(Boolean),
      pais: etiqueta(e2[qidValor(valores(t, 'P17')[0])], 'en'),
    };
  };
  return {
    qid,
    nombre: etiqueta(j, 'es') || etiqueta(j, 'en'),
    nombreEn: etiqueta(j, 'en'),
    alias: (j.aliases?.es || []).map((x) => x.value).slice(0, 6),
    nacimiento: anio(valores(j, 'P569')[0]?.mainsnak),
    posicionEn: posIds.map((id) => etiqueta(e1[id], 'en') || '').join('|'),
    // Bandera: ISO del país deportivo; si no tiene (p. ej. «Reino de los Países Bajos»), el de la nacionalidad.
    pais: { es: etiqueta(pais, 'es'), iso: texto(pais, 'P297') || (texto(pais, 'P300') ? null : texto(e1[paisCivil], 'P297')) || null, sub: texto(pais, 'P300') || null },
    etapas: etapasRaw.map((c, i) => {
      const team = qidValor(c);
      const x = infoEquipo(team);
      const acq = calif(c, 'P1642').map((q) => etiqueta(e1[q?.datavalue?.value?.id], 'en') || '').join(' ');
      const apps = calif(c, 'P1350')[0]?.datavalue?.value?.amount;
      return {
        st: c.id || String(i), team, ...x,
        desde: anio(calif(c, 'P580')[0]), hasta: anio(calif(c, 'P582')[0]),
        partidos: apps != null ? Number(apps) : null, cesion: /loan/i.test(acq),
      };
    }).filter((e) => e.team),
  };
}

// ── Limpieza (pura: se puede probar sin red) ──
const ES_SELECCION = (e) => /national (association )?football team|national team/.test(e.tipos) || /national (football|soccer) team|selecci[oó]n/i.test(`${e.en} ${e.es}`);
const ES_INFERIOR = (e) => /under-?\d\d|\bu-?\d\d\b|sub-?\d\d|olympic|ol[ií]mpic|youth|\bb\b team/i.test(`${e.en} ${e.es} ${e.tipos}`);
const ES_FILIAL = (e) => /reserve|youth|academy|farm team|b team|second team/.test(e.tipos)
  || /\s(b|c|ii|iii)$|"[bc]"|castilla|atl[eè]tic$|juvenil|primavera|youth|academy|reserves|\bjong\b|promesas|\bu-?\d\d\b|sub-?\d\d|under-?\d\d|filial|mestalla|bilbao athletic|fabril|sevilla atl[eé]tico|vetusta|\bsanse\b/i.test(`${e.en || ''}`.trim())
  || /\s(b|c)$|"[bc]"|castilla|juvenil|promesas|filial|mestalla|bilbao athletic|fabril|sevilla atl[eé]tico|vetusta/i.test(`${e.es || ''}`.trim());

/** Nombre corto del club para el juego: el «nombre corto» de Wikidata o el más breve sin coletillas. */
export function nombreCorto(e) {
  const limpio = (t) => String(t || '').replace(/\s+(Club de F[uú]tbol|F[uú]tbol Club|Football Club|Sports? Club|Soccer Club|Calcio|S\.A\.D\.|de Football|de F[uú]tbol)$/i, '')
    .replace(/^(Club de F[uú]tbol|F[uú]tbol Club|Club)\s+/i, '').trim();
  const opciones = [limpio(e.es), limpio(e.en)].filter((x) => x && x.length >= 3).sort((a, b) => a.length - b.length);
  const sigla = (x) => !x || x.length < 4 || (x.match(/\./g) || []).length >= 2 || /^[A-Z.\s]+$/.test(x);
  if ((!opciones[0] || opciones[0].length > 22) && !sigla(e.corto)) return e.corto;
  return opciones[0] || e.corto || e.team;
}

/** Posición a partir de todas las de Wikidata (separadas por |): portero > delantero > centrocampista > defensa. */
export function posicionDe(en) {
  const t = String(en || '').toLowerCase();
  if (/goalkeeper/.test(t)) return 'Portero';
  if (/forward|striker|attacker/.test(t)) return 'Delantero';
  if (/midfield|playmaker|wing half/.test(t)) return 'Centrocampista';
  if (/winger/.test(t)) return 'Delantero';
  if (/defender|back|sweeper|libero/.test(t)) return 'Defensa';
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
    // Cantera: etapas que empiezan antes de los 15 años (Agüero debutó con 15). Si acaba antes de los 19 se quita; si sigue
    // (canterano que subió al primer equipo) se deja desde los 17.
    if (d.nacimiento && e.desde - d.nacimiento < 15) {
      if ((e.hasta ?? e.desde) - d.nacimiento < 19) { descartadas.push(`${nombre} (con ${e.desde - d.nacimiento} años: cantera)`); continue; }
      avisos.push(`${nombre}: empezaba en la cantera (${e.desde}); puesto desde ${d.nacimiento + 17}`);
      e.desde = d.nacimiento + 17;
    }
    clubes.push(e);
  }
  clubes.sort((a, b) => a.desde - b.desde || Number(a.cesion) - Number(b.cesion) || (a.hasta ?? 9999) - (b.hasta ?? 9999));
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
