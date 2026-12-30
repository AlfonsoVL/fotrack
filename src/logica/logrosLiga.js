// Medallas de los partidos de liga (5 dic, idea del usuario: «máxima goleada de la jornada o portería a 0»).
// Se cuentan con las jornadas guardadas y terminadas (nunca con el directo en marcha: sería un spoiler) y entran en la
// vitrina como métricas extra calculadas en el servidor (`metricasLogros` en servicio.js → `logros_vitrina`).

export const GOLEADA_MINIMA = 3; // la mayor goleada de la jornada solo cuenta ganando por 3 o más
export const MANITA = 5;
export const MINUTO_BOCINA = 85;

/**
 * jornadas: [{ partidos: [{ local, visitante, golesLocal, golesVisitante, goles: [{ minuto, equipo }] }] }] de todas
 * sus ligas, cada una con su `liga` y su `semana` (para la racha sin perder, que va por liga).
 */
export function metricasLiga(jugador, jornadas) {
  const m = { porterias_cero: 0, goleadas_jornada: 0, manitas: 0, remontadas: 0, hat_tricks: 0, goles_bocina: 0, goles_asistidos: 0, victorias_con_roja: 0, racha_invicto: 0 };
  const rachas = {}; // partidos seguidos sin perder en cada liga (la jornada de descanso ni suma ni corta)
  for (const j of [...jornadas].sort((a, b) => String(a.semana).localeCompare(String(b.semana)))) {
    const partidos = (j.partidos || []).filter((p) => p.local && p.visitante);
    const p = partidos.find((x) => x.local === jugador || x.visitante === jugador);
    if (!p) continue;
    const lado = p.local === jugador ? 'local' : 'visitante';
    const mios = lado === 'local' ? p.golesLocal : p.golesVisitante;
    const suyos = lado === 'local' ? p.golesVisitante : p.golesLocal;
    if (suyos === 0) m.porterias_cero += 1;
    const ventaja = mios - suyos;
    if (ventaja >= MANITA) m.manitas += 1;
    rachas[j.liga] = ventaja < 0 ? 0 : (rachas[j.liga] || 0) + 1;
    m.racha_invicto = Math.max(m.racha_invicto, rachas[j.liga]);
    const misGoles = (p.goles || []).filter((g) => g.equipo === lado);
    const porAutor = {};
    for (const g of misGoles) porAutor[g.id || g.autor] = (porAutor[g.id || g.autor] || 0) + 1;
    if (Object.values(porAutor).some((n) => n >= 3)) m.hat_tricks += 1;
    m.goles_asistidos += misGoles.filter((g) => g.asistencia).length;
    if (ventaja > 0 && (p.hechos || []).some((h) => h.tipo === 'roja' && h.equipo === lado)) m.victorias_con_roja += 1;
    // La mayor goleada de la jornada (los empatados en la mayor diferencia, todos)
    const mayor = Math.max(...partidos.map((x) => Math.abs(x.golesLocal - x.golesVisitante)));
    if (ventaja >= GOLEADA_MINIMA && ventaja === mayor) m.goleadas_jornada += 1;
    // Remontada: gana un partido en el que fue perdiendo en algún momento
    if (ventaja > 0) {
      let a = 0; let b = 0; let perdio = false; let decisivo = 0; // minuto del gol que le puso por delante para siempre
      for (const g of [...(p.goles || [])].sort((x, y) => x.minuto - y.minuto)) {
        if (g.equipo === lado) a += 1; else b += 1;
        if (g.equipo === lado && a === b + 1) decisivo = g.minuto;
        if (a < b) perdio = true;
      }
      if (perdio) m.remontadas += 1;
      if (decisivo >= MINUTO_BOCINA) m.goles_bocina += 1;
    }
  }
  return m;
}
