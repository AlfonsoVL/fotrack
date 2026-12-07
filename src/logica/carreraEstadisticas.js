// Estadísticas de los jugadores del modo carrera (7 dic, a petición del usuario): de los partidos ya terminados del
// club en la temporada. Partido a partido, nota (la de la liga de cromos más lo de los momentos clave), goles,
// asistencias, tarjetas, lesiones, MVP y momentos ganados o perdidos. Función pura.

import { notasPartido } from './notas.js';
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
    const notas = new Map(notasPartido(p, lado).map((n) => [refDe(n.id), n]));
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
      const nota = r1(Math.max(1, Math.min(10, n.nota + gan * NOTA_MOMENTO.ganado + per * NOTA_MOMENTO.perdido + asist * NOTA_MOMENTO.asistencia)));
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
