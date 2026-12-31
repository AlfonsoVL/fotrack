// Resumen del año (31 dic, a petición del usuario: «un resumen del 2026 como hacen aplicaciones como Spotify»): lo que
// ha hecho cada jugador en Futrack, para la pantalla animada #/resumen. Funciones puras: el servicio les da los retos,
// los cromos y los partidos ya jugados del año.
import { notasCompletas } from './notas.js';

/** El año que se resume. `abre` = primer día en que se puede ver; `portada` = último día con tarjeta en el inicio. */
export const RESUMEN = { anio: 2026, desde: '2026-11-30', hasta: '2026-12-31', abre: '2027-01-01', portada: '2027-01-10' };

const dia = (iso, n) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

/** Retos del año: [{ fecha, nivel, estado, intentos }] → cifras y un punto por día (`dias`: G acertado, P fallado, null sin jugar). */
export function resumenRetos(retos) {
  const jugados = retos.filter((r) => r.estado === 'ganado' || r.estado === 'perdido');
  const bien = jugados.filter((r) => r.estado === 'ganado');
  const porDia = {};
  for (const r of jugados) porDia[r.fecha] = r.estado === 'ganado' || porDia[r.fecha] === 'G' ? 'G' : 'P';
  const dias = [];
  let racha = 0; let mejorRacha = 0;
  for (let f = RESUMEN.desde; f <= RESUMEN.hasta; f = dia(f, 1)) {
    const x = porDia[f] || null;
    dias.push({ fecha: f, x });
    racha = x === 'G' ? racha + 1 : 0;
    mejorRacha = Math.max(mejorRacha, racha);
  }
  const cuenta = (n) => ({ id: n, jugados: jugados.filter((r) => r.nivel === n).length, acertados: bien.filter((r) => r.nivel === n).length });
  const niveles = ['facil', 'normal', 'dificil', 'leyenda'].map(cuenta).filter((n) => n.jugados);
  return {
    jugados: jugados.length, acertados: bien.length, porcentaje: jugados.length ? Math.round((bien.length / jugados.length) * 100) : 0,
    mejorRacha, aLaPrimera: bien.filter((r) => r.intentos === 1).length, alUltimo: bien.filter((r) => r.intentos === 6).length,
    primero: jugados.map((r) => r.fecha).sort()[0] || null, dias, niveles,
    favorito: [...niveles].sort((a, b) => b.jugados - a.jugados || b.acertados - a.acertados)[0]?.id || null,
  };
}

/**
 * Partidos de liga del año, desde el lado del jugador. partidos = [{ semana, liga, p, lado }].
 * → { jugados, g, e, p, gf, gc, limpias, tactica, goleada, tropiezo, usado, goleador, asistente, mejorNota } (null lo que no haya)
 */
export function resumenPartidos(partidos) {
  if (!partidos.length) return null;
  const r = { jugados: partidos.length, g: 0, e: 0, p: 0, gf: 0, gc: 0, limpias: 0 };
  const jug = new Map(); const tacticas = {};
  let goleada = null; let tropiezo = null; let mejorNota = null;
  for (const { semana, liga, p, lado } of partidos) {
    const rival = lado === 'local' ? 'visitante' : 'local';
    const mios = lado === 'local' ? p.golesLocal : p.golesVisitante;
    const suyos = lado === 'local' ? p.golesVisitante : p.golesLocal;
    r[mios > suyos ? 'g' : mios < suyos ? 'p' : 'e'] += 1;
    r.gf += mios; r.gc += suyos; if (!suyos) r.limpias += 1;
    const t = p.tacticas?.[lado] || p.equipos?.[lado]?.tactica; if (t) tacticas[t] = (tacticas[t] || 0) + 1;

    const eq = p.equipos?.[lado] || {};
    const goles = (p.goles || []).filter((g) => g.equipo === lado);
    const entran = new Map((p.hechos || []).filter((x) => x.tipo === 'cambio' && x.equipo === lado && x.id).map((x) => [x.id, x.nombre]));
    const suplentes = (eq.suplentes || []).filter((j) => j?.id && entran.has(j.id));
    const enCampo = new Map([...(eq.jugadores || []), ...suplentes].filter((j) => j?.id && !j.cantera).map((j) => [j.id, j.nombre]));
    const notas = notasCompletas(p, lado);
    for (const [id, nombre] of enCampo) {
      const x = jug.get(id) || { id, nombre, partidos: 0, goles: 0, asistencias: 0, mvp: 0, notas: [] };
      x.partidos += 1;
      x.goles += goles.filter((g) => g.id === id).length;
      x.asistencias += goles.filter((g) => g.asistencia === nombre).length;
      if (p.mvp?.equipo === lado && p.mvp.id === id) x.mvp += 1;
      const n = notas.find((y) => y.id === id);
      if (n) {
        x.notas.push(n.nota);
        if (!mejorNota || (n.bruta ?? n.nota) > mejorNota.bruta) mejorNota = { id, nombre, nota: n.nota, bruta: n.bruta ?? n.nota, rival: p.equipos?.[rival]?.nombre || '', marcador: [mios, suyos], semana };
      }
      jug.set(id, x);
    }
    const ficha = { semana, liga, lado, mios, suyos, p };
    const dif = mios - suyos;
    if (dif > 0 && (!goleada || dif > goleada.mios - goleada.suyos || (dif === goleada.mios - goleada.suyos && mios > goleada.mios))) goleada = ficha;
    if (dif < 0 && (!tropiezo || dif < tropiezo.mios - tropiezo.suyos || (dif === tropiezo.mios - tropiezo.suyos && suyos > tropiezo.suyos))) tropiezo = ficha;
  }
  const lista = [...jug.values()].map(({ notas, ...x }) => ({ ...x, nota: notas.length ? Math.round((notas.reduce((a, b) => a + b, 0) / notas.length) * 10) / 10 : null }));
  const primero = (k) => lista.filter((x) => x[k] > 0).sort((a, b) => b[k] - a[k] || a.partidos - b.partidos || (b.nota || 0) - (a.nota || 0))[0] || null;
  const [tactica] = Object.entries(tacticas).sort((a, b) => b[1] - a[1]);
  return {
    ...r, tactica: tactica ? { id: tactica[0], veces: tactica[1] } : null, goleada, tropiezo,
    usado: [...lista].sort((a, b) => b.partidos - a.partidos || b.goles + b.asistencias - a.goles - a.asistencias || (b.nota || 0) - (a.nota || 0))[0] || null,
    goleador: primero('goles'), asistente: primero('asistencias'), mejorNota,
  };
}
