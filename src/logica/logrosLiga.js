// Medallas de los partidos de liga (5 dic, idea del usuario: «máxima goleada de la jornada o portería a 0»).
// Se cuentan con las jornadas guardadas y terminadas (nunca con el directo en marcha: sería un spoiler) y entran en la
// vitrina como métricas extra calculadas en el servidor (`metricasLogros` en servicio.js → `logros_vitrina`).

export const GOLEADA_MINIMA = 3; // la mayor goleada de la jornada solo cuenta ganando por 3 o más
export const MANITA = 5;

/**
 * jornadas: [{ partidos: [{ local, visitante, golesLocal, golesVisitante, goles: [{ minuto, equipo }] }] }] de todas
 * sus ligas. Devuelve { porterias_cero, goleadas_jornada, manitas, remontadas }.
 */
export function metricasLiga(jugador, jornadas) {
  const m = { porterias_cero: 0, goleadas_jornada: 0, manitas: 0, remontadas: 0 };
  for (const j of jornadas) {
    const partidos = (j.partidos || []).filter((p) => p.local && p.visitante);
    const p = partidos.find((x) => x.local === jugador || x.visitante === jugador);
    if (!p) continue;
    const lado = p.local === jugador ? 'local' : 'visitante';
    const mios = lado === 'local' ? p.golesLocal : p.golesVisitante;
    const suyos = lado === 'local' ? p.golesVisitante : p.golesLocal;
    if (suyos === 0) m.porterias_cero += 1;
    const ventaja = mios - suyos;
    if (ventaja >= MANITA) m.manitas += 1;
    // La mayor goleada de la jornada (los empatados en la mayor diferencia, todos)
    const mayor = Math.max(...partidos.map((x) => Math.abs(x.golesLocal - x.golesVisitante)));
    if (ventaja >= GOLEADA_MINIMA && ventaja === mayor) m.goleadas_jornada += 1;
    // Remontada: gana un partido en el que fue perdiendo en algún momento
    if (ventaja > 0) {
      let a = 0; let b = 0; let perdio = false;
      for (const g of [...(p.goles || [])].sort((x, y) => x.minuto - y.minuto)) {
        if (g.equipo === lado) a += 1; else b += 1;
        if (a < b) perdio = true;
      }
      if (perdio) m.remontadas += 1;
    }
  }
  return m;
}
