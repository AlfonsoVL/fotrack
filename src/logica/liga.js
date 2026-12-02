// Ligas de amigos: emparejamientos por jornada, simulación de partidos y clasificación. Puras.
// Cada domingo a las 20:00 (cierre de la semana) se juega una jornada: cada equipo contra otro de
// la liga (todos contra todos en rotación; con número impar, uno descansa). El resultado sale de una
// fórmula con algo de azar, siempre igual para la misma liga, semana y equipos (semilla fija).
// Además de la puntuación cuentan la táctica de cada uno (piedra-papel-tijera) y las habilidades
// del entrenador (ataque, defensa, contraataque).

import { tactica, ventajaTactica } from './manager.js';

function hash(texto) {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i += 1) { h ^= texto.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function azar(semilla) {
  let a = semilla;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function poisson(lambda, r) {
  const L = Math.exp(-lambda); let k = 0; let p = 1;
  do { k += 1; p *= r(); } while (p > L && k < 9);
  return k - 1;
}

/** Parejas de la jornada n (0, 1, 2…) con el método del círculo. miembros = [id] en orden de llegada. */
export function emparejar(miembros, n) {
  const lista = [...miembros];
  if (lista.length < 2) return { partidos: [], descansa: lista[0] || null };
  if (lista.length % 2) lista.push(null);
  const fijo = lista[0];
  const resto = lista.slice(1);
  const giro = n % resto.length;
  const rotado = [...resto.slice(resto.length - giro), ...resto.slice(0, resto.length - giro)];
  const ronda = [fijo, ...rotado];
  const partidos = [];
  let descansa = null;
  for (let i = 0; i < ronda.length / 2; i += 1) {
    const a = ronda[i]; const b = ronda[ronda.length - 1 - i];
    if (a === null || b === null) { descansa = a ?? b; continue; }
    partidos.push(n % 2 ? [b, a] : [a, b]);
  }
  return { partidos, descansa };
}

/** Multiplicador de ocasiones de un equipo frente a otro por táctica y habilidades. */
export function factorOcasiones(e, rival) {
  const h = e.habilidades || {}; const hr = rival.habilidades || {};
  const v = ventajaTactica(e.tactica, rival.tactica);
  let f = v > 0 ? 1.3 : v < 0 ? 0.8 : 1;
  f *= Math.sqrt(tactica(e.tactica).ritmo * tactica(rival.tactica).ritmo);
  f *= 1 + 0.05 * (h.ataque || 0);
  f *= 1 - 0.05 * (hr.defensa || 0);
  if (['presion', 'posesion'].includes(tactica(rival.tactica).id)) f *= 1 + 0.06 * (h.contra || 0);
  return f;
}

function lineaTactica(local, visitante) {
  if (!local.tactica && !visitante.tactica) return '';
  const tl = tactica(local.tactica); const tv = tactica(visitante.tactica);
  const v = ventajaTactica(tl.id, tv.id);
  if (v === 0) {
    return tl.id === tv.id
      ? ` Los dos salieron con ${tl.con} y se anularon.`
      : ` ${tl.con[0].toUpperCase()}${tl.con.slice(1)} de ${local.nombre} y ${tv.con} de ${visitante.nombre} se neutralizaron.`;
  }
  const [g, p] = v > 0 ? [local, visitante] : [visitante, local];
  return ` La pizarra la ganó ${g.nombre}: ${tactica(g.tactica).con} desarmó ${tactica(p.tactica).con} de ${p.nombre}.`;
}

/** equipo = { id, nombre, puntuacion, tactica?, habilidades?, jugadores: [{ nombre, pos, ataque, media }] } */
export function simularPartido(local, visitante, semilla) {
  const r = azar(hash(semilla));
  const fuerza = (e) => Math.max(20, e.puntuacion || 60);
  const ratio = fuerza(local) / fuerza(visitante);
  const lambdaL = Math.min(4, Math.max(0.3, (1.35 * ratio ** 2.2 + 0.15) * factorOcasiones(local, visitante)));
  const lambdaV = Math.min(4, Math.max(0.3, (1.35 / ratio ** 2.2) * factorOcasiones(visitante, local)));
  const golesL = poisson(lambdaL, r);
  const golesV = poisson(lambdaV, r);
  const goleador = (e) => {
    const candidatos = (e.jugadores || []).filter((j) => j.pos !== 'POR');
    if (!candidatos.length) return { nombre: 'un canterano', pos: 'DEL' };
    const peso = (j) => ({ DEL: 3, MC: 1.6, DEF: 0.6 }[j.pos] || 1) * (j.ataque || 50);
    const total = candidatos.reduce((s, j) => s + peso(j), 0);
    let x = r() * total;
    return candidatos.find((j) => (x -= peso(j)) <= 0) || candidatos[0];
  };
  const goles = [];
  const minutos = new Set();
  const minuto = () => { let m; do { m = 1 + Math.floor(r() * 90); } while (minutos.has(m)); minutos.add(m); return m; };
  for (let i = 0; i < golesL; i += 1) goles.push({ minuto: minuto(), equipo: 'local', autor: goleador(local).nombre });
  for (let i = 0; i < golesV; i += 1) goles.push({ minuto: minuto(), equipo: 'visitante', autor: goleador(visitante).nombre });
  goles.sort((a, b) => a.minuto - b.minuto);
  let l = 0; let v = 0;
  for (const g of goles) { if (g.equipo === 'local') l += 1; else v += 1; g.marcador = `${l}-${v}`; }
  const ganador = golesL > golesV ? local : golesV > golesL ? visitante : null;
  const cuenta = {};
  for (const g of goles) if (!ganador || (g.equipo === 'local') === (ganador === local)) cuenta[g.autor] = (cuenta[g.autor] || 0) + 1;
  const masGoles = Object.entries(cuenta).sort((a, b) => b[1] - a[1])[0]?.[0];
  const mejorMedia = [...((ganador || local).jugadores || [])].sort((a, b) => (b.media || 0) - (a.media || 0))[0];
  const mvp0 = masGoles ? ((ganador || local).jugadores || []).find((j) => j.nombre === masGoles) || { nombre: masGoles } : mejorMedia || null;
  const mvp = mvp0 ? { ...mvp0, equipo: ganador === visitante ? 'visitante' : 'local' } : null;
  const { hechos, estadisticas } = hechosDelPartido(local, visitante, { lambdaL, lambdaV, golesL, golesV, ratio, minutos, r });
  const resumen = golesL === golesV
    ? 'Partido igualado de principio a fin: ninguno de los dos equipos consiguió romper el empate.'
    : `Partido muy disputado que se decidió ${goles.length > 2 ? 'en el tramo final' : 'por detalles'}. ${(ganador === local ? local : visitante).nombre} supo aprovechar mejor sus ocasiones.`;
  return {
    tacticas: { local: local.tactica || null, visitante: visitante.tactica || null }, resumen: resumen + lineaTactica(local, visitante),
    local: local.id, visitante: visitante.id, golesLocal: golesL, golesVisitante: golesV, goles, mvp, hechos, estadisticas,
  };
}

/**
 * Lo que pasó además de los goles: ocasiones falladas (parada del portero, al palo, fuera), tarjetas y
 * estadísticas (posesión, tiros, a puerta, tarjetas). Se sortea DESPUÉS de los goles con el mismo azar,
 * así que el resultado de una semilla no cambia respecto a las jornadas de antes de añadir esto.
 * hechos = [{ minuto, equipo: 'local' | 'visitante', tipo: 'parada' | 'palo' | 'fuera' | 'amarilla' | 'roja', autor, portero? }]
 */
function hechosDelPartido(local, visitante, { lambdaL, lambdaV, golesL, golesV, ratio, minutos, r }) {
  const campo = (e) => (e.jugadores || []).filter((j) => j.pos !== 'POR');
  const portero = (e) => (e.jugadores || []).find((j) => j.pos === 'POR')?.nombre || 'el portero';
  const elegir = (lista, peso) => {
    if (!lista.length) return { nombre: 'un canterano' };
    const total = lista.reduce((t, j) => t + peso(j), 0);
    let x = r() * total;
    return lista.find((j) => (x -= peso(j)) <= 0) || lista[0];
  };
  const tirador = (e) => elegir(campo(e), (j) => ({ DEL: 3, MC: 1.6, DEF: 0.6 }[j.pos] || 1) * (j.ataque || 50));
  const duro = (e) => elegir(campo(e), (j) => ({ DEF: 3, MC: 2, DEL: 1 }[j.pos] || 1));
  const minuto = () => { let m; let n = 0; do { m = 1 + Math.floor(r() * 90); n += 1; } while (minutos.has(m) && n < 50); minutos.add(m); return m; };
  const hechos = [];
  const lado = (e, rival, equipo, lambda) => {
    const fallos = poisson(Math.min(5, lambda * 1.1 + 0.4), r);
    let paradas = 0;
    for (let i = 0; i < fallos; i += 1) {
      const x = r();
      const tipo = x < 0.55 ? 'parada' : x < 0.67 ? 'palo' : 'fuera';
      if (tipo === 'parada') paradas += 1;
      hechos.push({ minuto: minuto(), equipo, tipo, autor: tirador(e).nombre, ...(tipo === 'parada' ? { portero: portero(rival) } : {}) });
    }
    const agresivo = ['presion', 'contra'].includes(tactica(e.tactica).id) ? 1.3 : 1;
    const amarillas = poisson(1.1 * agresivo, r);
    for (let i = 0; i < amarillas; i += 1) hechos.push({ minuto: minuto(), equipo, tipo: 'amarilla', autor: duro(e).nombre });
    const rojas = r() < 0.04 * agresivo ? 1 : 0;
    if (rojas) hechos.push({ minuto: minuto(), equipo, tipo: 'roja', autor: duro(e).nombre });
    return { fallos, paradas, amarillas, rojas };
  };
  const l = lado(local, visitante, 'local', lambdaL);
  const v = lado(visitante, local, 'visitante', lambdaV);
  hechos.sort((a, b) => a.minuto - b.minuto);
  const pesoPosesion = { posesion: 8, presion: 3, contra: -5, autobus: -8 };
  const posesion = Math.round(Math.min(70, Math.max(30, 50 + (ratio - 1) * 25
    + ((pesoPosesion[tactica(local.tactica).id] || 0) - (pesoPosesion[tactica(visitante.tactica).id] || 0)) / 2 + (r() - 0.5) * 6)));
  const extra = () => Math.floor(r() * 4);
  const estadisticas = {
    posesion: [posesion, 100 - posesion],
    tiros: [golesL + l.fallos + extra(), golesV + v.fallos + extra()],
    aPuerta: [golesL + l.paradas, golesV + v.paradas],
    tarjetas: [l.amarillas + l.rojas, v.amarillas + v.rojas],
  };
  return { hechos, estadisticas };
}

/**
 * Clasificación a partir de las jornadas jugadas. nombres = { id: nombreEquipo }.
 * ventajas = { id: { pts, pj, g, e, p, gf, gc } }: balance con el que empieza quien entró con la temporada empezada.
 */
export function clasificacion(miembros, jornadas, nombres, ventajas = {}) {
  const base = (id) => { const v = ventajas[id] || {}; return { pts: v.pts || 0, pj: v.pj || 0, g: v.g || 0, e: v.e || 0, p: v.p || 0, gf: v.gf || 0, gc: v.gc || 0 }; };
  const t = Object.fromEntries(miembros.map((id) => [id, { id, equipo: nombres[id] || 'Equipo', ...base(id) }]));
  for (const j of jornadas) {
    for (const p of j.partidos || []) {
      const a = t[p.local]; const b = t[p.visitante];
      if (!a || !b) continue;
      a.pj += 1; b.pj += 1; a.gf += p.golesLocal; a.gc += p.golesVisitante; b.gf += p.golesVisitante; b.gc += p.golesLocal;
      if (p.golesLocal > p.golesVisitante) { a.g += 1; b.p += 1; a.pts += 3; }
      else if (p.golesLocal < p.golesVisitante) { b.g += 1; a.p += 1; b.pts += 3; }
      else { a.e += 1; b.e += 1; a.pts += 1; b.pts += 1; }
    }
  }
  return Object.values(t).map((x) => ({ ...x, dg: x.gf - x.gc }))
    .sort((a, b) => b.pts - a.pts || b.dg - a.dg || b.gf - a.gf || a.equipo.localeCompare(b.equipo))
    .map((x, i) => ({ ...x, posicion: i + 1 }));
}

/**
 * Trofeos de equipo de una temporada (no hay premios individuales: las alineaciones cambian cada semana).
 * goleador = más goles a favor, defensa = menos goles en contra (con el balance de la tabla, como los puntos),
 * racha = más partidos seguidos sin perder (solo partidos jugados). A igualdad, el mejor clasificado.
 * tabla = clasificacion(…) (con id); jornadas = las de esa temporada. → { goleador, defensa, racha } con { id, equipo, valor } o null.
 */
export function trofeosTemporada(tabla, jornadas) {
  if (!tabla.length || !jornadas.length) return null;
  const primero = (cmp) => [...tabla].sort((a, b) => cmp(a, b) || a.posicion - b.posicion)[0];
  const goleador = primero((a, b) => b.gf - a.gf);
  const defensa = primero((a, b) => a.gc - b.gc);
  const ids = new Set(tabla.map((x) => x.id));
  const actual = {};
  const mejor = {};
  for (const j of [...jornadas].sort((a, b) => String(a.semana).localeCompare(String(b.semana)))) {
    for (const p of j.partidos || []) {
      for (const [id, gf, gc] of [[p.local, p.golesLocal, p.golesVisitante], [p.visitante, p.golesVisitante, p.golesLocal]]) {
        if (!ids.has(id)) continue;
        actual[id] = gf >= gc ? (actual[id] || 0) + 1 : 0;
        mejor[id] = Math.max(mejor[id] || 0, actual[id]);
      }
    }
  }
  const racha = primero((a, b) => (mejor[b.id] || 0) - (mejor[a.id] || 0));
  const t = (x, valor) => ({ id: x.id, equipo: x.equipo, valor });
  return { goleador: t(goleador, goleador.gf), defensa: t(defensa, defensa.gc), racha: t(racha, mejor[racha.id] || 0) };
}

const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function codigoLiga(rnd = Math.random) {
  let c = '';
  for (let i = 0; i < 6; i += 1) c += LETRAS[Math.floor(rnd() * LETRAS.length)];
  return c;
}
