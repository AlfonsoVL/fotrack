// Estadísticas de los jugadores del modo carrera (7 dic, a petición del usuario): de los partidos ya terminados del
// club en la temporada. Partido a partido, nota (la de la liga de cromos más lo de los momentos clave), goles,
// asistencias, tarjetas, lesiones, MVP y momentos ganados o perdidos. Función pura.

import { notasPartido } from './notas.js';
import { paisDe } from './carreraSeleccion.js';

const nombrePais = (id) => paisDe(id).nombre;
import { DEFENSIVOS } from './carreraMomentos.js';

export const NOTA_MOMENTO = { ganado: 0.5, perdido: -0.5, asistencia: 0.7 };
const r1 = (x) => Math.round(x * 10) / 10;

/** ¿Cómo le fue en un momento? 'ganado' | 'perdido' | 'neutro'. */
export function balanceMomento(tipo, resultado) {
  if (resultado === 'gol' || resultado === 'atajada') return 'ganado';
  if (resultado === 'gol_rival') return 'perdido';
  if (DEFENSIVOS.has(tipo) && (resultado === 'nada' || resultado === 'amarilla')) return 'ganado'; // cortó la jugada
  return 'neutro';
}

/**
 * Notas de un lado de un partido del modo carrera: la de `notasPartido` más los momentos clave (±0,5) y las
 * asistencias (+0,7), entre 1 y 10 y de mejor a peor. Es LA nota del modo carrera (19 dic, aviso del usuario: la
 * ficha del partido enseñaba la nota sin momentos ni asistencias y las estadísticas, con ellos): la usan la ficha
 * (mejores del partido y alineación), las estadísticas, «Tu temporada», la selección y los premios.
 * Cada nota lleva además `ref`, `asistencias`, `ganados` y `perdidos`.
 */
export function notasCarrera(p, lado) {
  const refDe = (id) => (typeof id === 'string' && id.startsWith('h:') ? id.slice(2) : null);
  const todo = [...(p.goles || []), ...(p.hechos || [])];
  return notasPartido(p, lado).map((n) => {
    const ref = refDe(n.id);
    const asistencias = (p.goles || []).filter((g) => g.equipo === lado && g.asistencia && g.asistencia === n.nombre).length;
    let ganados = 0; let perdidos = 0;
    if (ref) for (const m of todo.filter((x) => x.momento?.ref === ref)) { const b = balanceMomento(m.momento.tipo, m.momento.resultado); if (b === 'ganado') ganados += 1; if (b === 'perdido') perdidos += 1; }
    const nota = r1(Math.max(1, Math.min(10, n.nota + ganados * NOTA_MOMENTO.ganado + perdidos * NOTA_MOMENTO.perdido + asistencias * NOTA_MOMENTO.asistencia)));
    return { ...n, base: n.nota, nota, ref, asistencias, ganados, perdidos };
  }).sort((a, b) => b.nota - a.nota);
}

/**
 * partidos = [{ jornada, local, visitante, goles, hechos, equipos, mvp, … }] (los del club, terminados);
 * humanos = [{ ref, nombre, posicion }]. → { jugadores: { ref: totales }, porPartido: { ref: [fila] } }
 */
export function estadisticasCarrera(partidos, humanos) {
  const base = () => ({ pj: 0, titular: 0, goles: 0, asistencias: 0, amarillas: 0, rojas: 0, lesiones: 0, mvp: 0, notas: [], ganados: 0, perdidos: 0, momentos: 0 });
  const tot = Object.fromEntries(humanos.map((x) => [x.ref, base()]));
  const filas = Object.fromEntries(humanos.map((x) => [x.ref, []]));
  for (const p of [...partidos].sort((a, b) => a.jornada - b.jornada)) {
    const lado = p.local === 'club' ? 'local' : 'visitante';
    const rival = lado === 'local' ? 'visitante' : 'local';
    const eq = p.equipos?.[lado]; if (!eq) continue;
    const refDe = (id) => (typeof id === 'string' && id.startsWith('h:') ? id.slice(2) : null);
    const porNombre = new Map([...(eq.jugadores || []), ...(eq.suplentes || [])].filter((j) => j.ref).map((j) => [j.nombre, j.ref]));
    const notas = new Map(notasCarrera(p, lado).map((n) => [n.ref, n]));
    const titulares = new Set((eq.jugadores || []).map((j) => j.ref).filter(Boolean));
    const hechos = p.hechos || [];
    const nuestros = p.goles.filter((g) => g.equipo === lado).length; const suyos = p.goles.length - nuestros;
    for (const [ref, n] of notas) {
      if (!ref || !tot[ref]) continue;
      const t = tot[ref];
      const goles = p.goles.filter((g) => g.equipo === lado && refDe(g.id) === ref).length;
      const asist = p.goles.filter((g) => g.equipo === lado && g.asistencia && porNombre.get(g.asistencia) === ref).length;
      const am = hechos.filter((h) => h.tipo === 'amarilla' && h.equipo === lado && refDe(h.id) === ref).length;
      const ro = hechos.filter((h) => h.tipo === 'roja' && h.equipo === lado && refDe(h.id) === ref).length;
      const les = hechos.filter((h) => h.tipo === 'lesion' && h.equipo === lado && refDe(h.id) === ref).length;
      const mvp = p.mvp?.equipo === lado && refDe(p.mvp?.id) === ref ? 1 : 0;
      const mis = [...p.goles, ...hechos].filter((x) => x.momento?.ref === ref);
      let gan = 0; let per = 0;
      for (const m of mis) { const b = balanceMomento(m.momento.tipo, m.momento.resultado); if (b === 'ganado') gan += 1; if (b === 'perdido') per += 1; }
      const nota = n.nota; // la misma que enseña la ficha del partido (notasCarrera)
      Object.assign(t, { pj: t.pj + 1, titular: t.titular + (titulares.has(ref) ? 1 : 0), goles: t.goles + goles, asistencias: t.asistencias + asist,
        amarillas: t.amarillas + am, rojas: t.rojas + ro, lesiones: t.lesiones + les, mvp: t.mvp + mvp, ganados: t.ganados + gan, perdidos: t.perdidos + per, momentos: t.momentos + mis.length });
      t.notas.push(nota);
      filas[ref].push({ jornada: p.jornada, rival: p[rival], casa: lado === 'local', marcador: [nuestros, suyos], nota, goles, asistencias: asist, amarillas: am, roja: ro > 0, lesion: les > 0, mvp: !!mvp, titular: titulares.has(ref), momentos: mis.map((m) => ({ minuto: m.minuto, frase: m.frase, balance: balanceMomento(m.momento.tipo, m.momento.resultado) })) });
    }
  }
  const jugadores = Object.fromEntries(Object.entries(tot).map(([ref, t]) => [ref, { ...t, notas: undefined, nota: t.notas.length ? r1(t.notas.reduce((a, b) => a + b, 0) / t.notas.length) : null }]));
  return { jugadores, porPartido: filas };
}

/** Líderes del club: goleador, asistente, mejor nota (con 3 partidos o más) y más MVP. */
export function lideresCarrera(jugadores, nombres) {
  const lista = Object.entries(jugadores).map(([ref, t]) => ({ ref, nombre: nombres[ref] || '—', ...t }));
  const primero = (k, filtro = () => true) => lista.filter((x) => filtro(x) && (x[k] || 0) > 0).sort((a, b) => b[k] - a[k] || b.pj - a.pj)[0] || null;
  const corto = (x, k) => (x ? { ref: x.ref, nombre: x.nombre, valor: x[k] } : null);
  return { goles: corto(primero('goles'), 'goles'), asistencias: corto(primero('asistencias'), 'asistencias'), nota: corto(primero('nota', (x) => x.pj >= 3), 'nota'), mvp: corto(primero('mvp'), 'mvp') };
}

/**
 * Premios de final de temporada (fase 4, 7 dic, a petición del usuario): pichichi de toda la liga (también los
 * rivales automáticos), mejor jugador del club (mejor nota media con al menos un tercio de los partidos) y máximo
 * asistente del club. jornadas = las de la temporada (con todos los partidos); jugadores = estadisticasCarrera().jugadores;
 * nombres = { ref: nombre } de la gente del club; equipos = { id: nombre }. Con empate gana quien jugó menos (más
 * eficaz) y luego el orden alfabético, para que sea siempre el mismo.
 */
export function premiosTemporada(jornadas, jugadores, nombres, equipos, totalJornadas = 18) {
  const goles = new Map();
  for (const j of jornadas) for (const p of j.partidos || []) {
    if (p.pendiente) continue;
    for (const g of p.goles || []) {
      const equipo = p[g.equipo]; const ref = typeof g.id === 'string' && g.id.startsWith('h:') ? g.id.slice(2) : null;
      const k = ref ? `h:${ref}` : `${equipo}|${g.autor}`;
      const x = goles.get(k) || { nombre: ref ? (nombres[ref] || g.autor) : g.autor, equipo, ref, goles: 0 };
      x.goles += 1; goles.set(k, x);
    }
  }
  const pichichi = [...goles.values()].sort((a, b) => b.goles - a.goles || a.nombre.localeCompare(b.nombre))[0] || null;
  const lista = Object.entries(jugadores).map(([ref, t]) => ({ ref, nombre: nombres[ref] || '—', ...t }));
  const minimo = Math.max(1, Math.ceil(totalJornadas / 3));
  const mejor = lista.filter((x) => x.nota != null && x.pj >= minimo).sort((a, b) => b.nota - a.nota || b.pj - a.pj || a.nombre.localeCompare(b.nombre))[0] || null;
  const asist = lista.filter((x) => x.asistencias > 0).sort((a, b) => b.asistencias - a.asistencias || a.pj - b.pj || a.nombre.localeCompare(b.nombre))[0] || null;
  return {
    pichichi: pichichi ? { ...pichichi, equipoNombre: equipos[pichichi.equipo] || '', delClub: pichichi.equipo === 'club' } : null,
    mejorJugador: mejor ? { ref: mejor.ref, nombre: mejor.nombre, nota: mejor.nota, pj: mejor.pj } : null,
    asistente: asist ? { ref: asist.ref, nombre: asist.nombre, asistencias: asist.asistencias } : null,
  };
}

/** Trofeos de un jugador (por su ref) en el palmarés del club: [{ temporada, tipo, texto }]. */
export function trofeosDe(palmares, ref) {
  const out = [];
  for (const t of palmares || []) {
    const div = t.divisionNombre || '';
    const estuvo = !t.miembros || t.miembros.includes(ref);
    if (estuvo && t.puesto === 1) out.push({ temporada: t.temporada, tipo: 'campeon', texto: `Campeón de ${div || 'liga'}` });
    if (estuvo && t.movimiento === 'asciende') out.push({ temporada: t.temporada, tipo: 'ascenso', texto: `Ascenso a ${t.siguienteNombre || 'la categoría de arriba'}` });
    const p = t.premios || {};
    if (p.pichichi?.ref === ref) out.push({ temporada: t.temporada, tipo: 'pichichi', texto: `Pichichi (${p.pichichi.goles} goles)` });
    if (p.mejorJugador?.ref === ref) out.push({ temporada: t.temporada, tipo: 'mejor', texto: `Mejor jugador del club (${String(p.mejorJugador.nota).replace('.', ',')})` });
    if (t.internacionales?.[ref]) out.push({ temporada: t.temporada, tipo: 'seleccion', texto: `Internacional${t.paises?.[ref] ? ` con ${nombrePais(t.paises[ref])}` : ''} (${t.internacionales[ref]} ${t.internacionales[ref] === 1 ? 'partido' : 'partidos'})` });
    if (p.asistente?.ref === ref) out.push({ temporada: t.temporada, tipo: 'asistente', texto: `Máximo asistente (${p.asistente.asistencias})` });
  }
  return out;
}
