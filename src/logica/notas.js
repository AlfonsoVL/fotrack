// Notas de los partidos y jugador de la semana (4 dic, decidido con el usuario).
// Nota de 1 a 10 (puede pasar de 10) de cada futbolista de un equipo en un partido guardado (simularPartido v2: goles,
// tarjetas y cambios llevan `id`). Cuenta lo que hizo y premia la sorpresa: un gol vale más cuanto más atrás juega y
// un cromo modesto que destaca suma un plus. El jugador de la semana de cada entrenador es su mejor nota del domingo
// en todas sus ligas; se lleva un galón (recuerdo en la carta, sin media) y el entrenador, 1 sobre de regalo.

/** Lunes de la primera semana con jugador de la semana (la jornada del domingo 6 dic). */
export const JUGADOR_SEMANA_DESDE = '2026-11-30';
export const NOTA_BASE = 6;
/** Lo que vale un gol según el sitio donde juega quien lo marca. */
export const GOL_POR_POS = { DEL: 1, MC: 1.3, DEF: 1.6, POR: 3 };
/** Plus por cromo modesto, solo si destacó (gol, MVP o portería a cero). */
export const PLUS_RAREZA = { bronce: 0.5, plata: 0.25 };
/** Forma extra del jugador de la semana en la semana siguiente («crecido»; 4 dic, a petición del usuario). */
export const FORMA_CRECIDO = 2;
export const NOTA = { mvp: 1, porteriaACero: 1, parada: 0.3, paradaPenalti: 1, penaltiFallado: -0.5, victoria: 0.5, amarilla: -0.5, roja: -2, marcaje: 0.5 };
const NOMBRE_POS = { POR: 'portero', DEF: 'defensa', MC: 'centrocampista', DEL: 'delantero' };
const ORDEN_RAREZA = { cantera: 0, bronce: 1, plata: 2, oro: 3, leyenda: 4 };

const redondea = (x) => Math.round(x * 10) / 10;
const veces = (n, uno, varios) => (n === 1 ? uno : `${n} ${varios}`);

/**
 * Notas de los futbolistas (con id: los canteranos no cuentan) de un lado ('local' | 'visitante') de un partido.
 * Juegan los titulares y los suplentes que entraron. Devuelve [{ id, nombre, pos, rareza, nota, goles, motivo: [] }],
 * de mejor a peor nota.
 */
export function notasPartido(p, lado) {
  const eq = p?.equipos?.[lado];
  if (!eq) return [];
  const rival = lado === 'local' ? 'visitante' : 'local';
  const golesMios = (p.goles || []).filter((g) => g.equipo === lado);
  const golesRival = (p.goles || []).filter((g) => g.equipo === rival).length;
  const gana = golesMios.length > golesRival;
  const hechos = p.hechos || [];
  const entraron = new Set(hechos.filter((h) => h.tipo === 'cambio' && h.equipo === lado && h.id).map((h) => h.id));
  const jugaron = [
    ...(eq.jugadores || []).filter((j) => j.id && !j.cantera),
    ...(eq.suplentes || []).filter((j) => j.id && entraron.has(j.id)),
  ];
  const vistos = new Set();
  const out = [];
  for (const j of jugaron) {
    if (vistos.has(j.id)) continue;
    vistos.add(j.id);
    const pos = j.pos || j.posNatural || 'MC';
    const motivo = [];
    let nota = NOTA_BASE;
    const goles = golesMios.filter((g) => g.id === j.id).length;
    if (goles) {
      nota += goles * (GOL_POR_POS[pos] || 1);
      motivo.push(`${veces(goles, 'un gol', 'goles')}${pos !== 'DEL' ? ` siendo ${NOMBRE_POS[pos] || pos}` : ''}`);
      const deFalta = golesMios.filter((g) => g.id === j.id && g.jugada === 'falta').length;
      if (deFalta) motivo.push(deFalta === 1 ? 'uno de falta directa' : `${deFalta} de falta directa`);
    }
    const fallados = hechos.filter((h) => h.tipo === 'penalti' && h.equipo === lado && h.id === j.id).length;
    if (fallados) { nota += fallados * NOTA.penaltiFallado; motivo.push(veces(fallados, 'falló un penalti', 'penaltis fallados')); }
    const mvp = p.mvp?.id === j.id && p.mvp?.equipo === lado;
    if (mvp) { nota += NOTA.mvp; motivo.push('MVP'); }
    const aCero = golesRival === 0 && (pos === 'POR' || pos === 'DEF');
    if (aCero) { nota += NOTA.porteriaACero; motivo.push('portería a cero'); }
    if (pos === 'POR') {
      const paradas = hechos.filter((h) => (h.tipo === 'parada' || (h.tipo === 'falta_directa' && h.resultado === 'parada')) && h.equipo === rival && h.portero === j.nombre).length;
      if (paradas) { nota += paradas * NOTA.parada; motivo.push(veces(paradas, 'una parada', 'paradas')); }
      const penaltis = hechos.filter((h) => h.tipo === 'penalti' && h.resultado === 'parada' && h.equipo === rival && h.portero === j.nombre).length;
      if (penaltis) { nota += penaltis * NOTA.paradaPenalti; motivo.push(veces(penaltis, 'paró un penalti', 'penaltis parados')); }
    }
    // Marcaje al hombre (6 dic): anular a su par (sin gol y como mucho un tiro) suma
    const marca = hechos.find((h) => h.tipo === 'marcaje' && !h.libre && h.equipo === lado && h.id === j.id);
    if (marca) {
      const susGoles = (p.goles || []).filter((g) => g.equipo === rival && g.autor === marca.objetivo).length;
      const susTiros = hechos.filter((h) => h.equipo === rival && h.autor === marca.objetivo && ['parada', 'palo', 'fuera', 'penalti', 'falta_directa'].includes(h.tipo)).length;
      if (!susGoles && susTiros <= 1) { nota += NOTA.marcaje; motivo.push(`anuló a ${marca.objetivo}`); }
    }
    if (gana) { nota += NOTA.victoria; motivo.push('victoria'); }
    const plus = PLUS_RAREZA[j.rareza];
    if (plus && (goles || mvp || aCero)) { nota += plus; motivo.push(`cromo de ${j.rareza}`); }
    const amarillas = hechos.filter((h) => h.tipo === 'amarilla' && h.equipo === lado && h.id === j.id).length;
    if (amarillas) { nota += amarillas * NOTA.amarilla; motivo.push(veces(amarillas, 'amarilla', 'amarillas')); }
    if (hechos.some((h) => h.tipo === 'roja' && h.equipo === lado && h.id === j.id)) { nota += NOTA.roja; motivo.push('expulsado'); }
    out.push({ id: j.id, nombre: j.nombre, pos, rareza: j.rareza || null, nota: redondea(Math.max(1, nota)), goles, motivo });
  }
  return out.sort(compararNotas);
}

/** Mejor nota primero; a igualdad, el cromo más modesto (la sorpresa), luego más goles y luego por nombre. */
export function compararNotas(a, b) {
  return b.nota - a.nota || (ORDEN_RAREZA[a.rareza] ?? 9) - (ORDEN_RAREZA[b.rareza] ?? 9) || b.goles - a.goles || String(a.nombre).localeCompare(String(b.nombre));
}

/**
 * Jugador de la semana de un entrenador: la mejor nota entre sus partidos de ese domingo (uno por liga).
 * partidos = [{ liga: { id, nombre }, partido, lado }]. Devuelve null si no jugó ninguno con cromos.
 */
export function jugadorDeLaSemana(partidos) {
  const candidatos = [];
  for (const { liga, partido, lado } of partidos) {
    const rival = lado === 'local' ? 'visitante' : 'local';
    for (const n of notasPartido(partido, lado)) {
      candidatos.push({ ...n, liga: { id: liga.id, nombre: liga.nombre }, rival: partido.equipos?.[rival]?.nombre || null,
        marcador: lado === 'local' ? `${partido.golesLocal}-${partido.golesVisitante}` : `${partido.golesVisitante}-${partido.golesLocal}` });
    }
  }
  if (!candidatos.length) return null;
  const mejor = candidatos.sort(compararNotas)[0];
  return { futbolista: mejor.id, nombre: mejor.nombre, pos: mejor.pos, rareza: mejor.rareza, nota: mejor.nota, goles: mejor.goles,
    motivo: mejor.motivo, liga: mejor.liga, rival: mejor.rival, marcador: mejor.marcador };
}

/** Galones por futbolista (veces que ha sido jugador de la semana) a partir de las filas guardadas. */
export function galonesDe(filas) {
  const g = {};
  for (const f of filas || []) if (f.futbolista) g[f.futbolista] = (g[f.futbolista] || 0) + 1;
  return g;
}

/** Texto de la nota con coma decimal (10,2). */
export const textoNota = (n) => (Number.isInteger(n) ? String(n) : String(n).replace('.', ','));
