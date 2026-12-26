// Duelo de retos y quiniela del domingo (4 dic, decididos con el usuario).
//
// Duelo de retos: en cada liga, clasificación semanal (lunes a domingo) con los retos diarios de sus miembros.
// Acierto = 7 − intentos (6 a la primera … 1 a la sexta) + bono por nivel (Fácil 0, Normal 1, Difícil 2, Leyenda 3);
// fallo = 0. El que más suma se lleva un sobre (si empatan, todos los empatados). La semana se cierra el lunes a las
// 00:00, cuando acaba el reto del domingo.
//
// Quiniela del domingo: antes del cierre (domingo 20:00) cada uno pronostica su partido en cada liga: ganar, empatar o
// perder, y si quiere el marcador exacto. Signo acertado = +1 punto de habilidad (como mucho 1 por domingo aunque
// aciertes en varias ligas); marcador exacto = además 1 sobre. Desde el 26 dic, quien descansa pronostica otro partido de
// su liga (`local` = id del equipo local de ese partido; el signo y los goles son entonces los del local).

export const DUELO_DESDE = '2026-11-30';
export const BONO_NIVEL = { facil: 0, normal: 1, dificil: 2, leyenda: 3 };

/** Puntos de un reto jugado: { estado, intentos, nivel }. */
export const puntosReto = (p) => (p?.estado === 'ganado' ? 7 - Math.min(6, Math.max(1, p.intentos || 6)) + (BONO_NIVEL[p.nivel] || 0) : 0);

/**
 * Clasificación del duelo de una semana. miembros = [{ jugador, equipo }]; partidas = [{ jugador, fecha, nivel,
 * estado, intentos }] de esa semana (solo terminadas). Devuelve [{ jugador, equipo, puntos, jugados, aciertos }].
 */
export function tablaDuelo(miembros, partidas) {
  const filas = new Map(miembros.map((m) => [m.jugador, { jugador: m.jugador, equipo: m.equipo, puntos: 0, jugados: 0, aciertos: 0 }]));
  for (const p of partidas || []) {
    const f = filas.get(p.jugador);
    if (!f) continue;
    f.jugados += 1;
    if (p.estado === 'ganado') f.aciertos += 1;
    f.puntos += puntosReto(p);
  }
  return [...filas.values()].sort((a, b) => b.puntos - a.puntos || b.aciertos - a.aciertos || String(a.equipo).localeCompare(String(b.equipo)));
}

/** Ganadores de una semana cerrada: los que más suman (empatados incluidos), con al menos 1 punto. */
export function ganadoresDuelo(tabla) {
  const max = Math.max(0, ...tabla.map((f) => f.puntos));
  return max > 0 ? tabla.filter((f) => f.puntos === max) : [];
}

// ── Quiniela ──
export const SIGNOS = { G: 'Gano', E: 'Empato', P: 'Pierdo' };
const signoDe = (mios, suyos) => (mios > suyos ? 'G' : mios === suyos ? 'E' : 'P');
const gol = (x) => (Number.isInteger(x) && x >= 0 && x <= 9 ? x : null);

/** Pronóstico válido { signo, mios, suyos } (el marcador es opcional y tiene que cuadrar con el signo) o null. */
export function quinielaLimpia(q) {
  if (!q || !SIGNOS[q.signo]) return null;
  const mios = gol(q.mios); const suyos = gol(q.suyos);
  const exacto = mios != null && suyos != null && signoDe(mios, suyos) === q.signo;
  return { signo: q.signo, mios: exacto ? mios : null, suyos: exacto ? suyos : null };
}

/**
 * Goles [mios, suyos] del partido que pronosticó `jugador` en una jornada, o null. Sin `q.local`, el suyo; con él (la
 * semana que descansa), el del equipo local que eligió, y solo si de verdad descansó.
 */
export function golesQuiniela(q, jornada, jugador) {
  const partidos = jornada?.partidos || [];
  const mio = partidos.find((x) => x.local === jugador || x.visitante === jugador);
  if (q.local) {
    const p = mio ? null : partidos.find((x) => x.local === q.local);
    return p ? [p.golesLocal, p.golesVisitante] : null;
  }
  if (!mio) return null;
  return mio.local === jugador ? [mio.golesLocal, mio.golesVisitante] : [mio.golesVisitante, mio.golesLocal];
}

/** Cómo salió un pronóstico con el resultado (goles tuyos y del rival). */
export function resultadoQuiniela(q, mios, suyos) {
  if (!q) return null;
  const signo = q.signo === signoDe(mios, suyos);
  const exacto = signo && q.mios === mios && q.suyos === suyos;
  return { signo, exacto };
}
