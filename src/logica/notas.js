// Notas de los partidos y jugador de la semana (4 dic, decidido con el usuario).
// Nota de 1 a 10 (tope 10 desde el 20 dic; `bruta`, sin tope, solo para desempatar) de cada futbolista de un equipo en un partido guardado (simularPartido v2: goles,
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
export const NOTA = { mvp: 1, porteriaACero: 1, parada: 0.3, paradaPenalti: 1, penaltiFallado: -0.5, victoria: 0.5, amarilla: -0.5, roja: -2, marcaje: 0.5, asistencia: 0.5 };
const NOMBRE_POS = { POR: 'portero', DEF: 'defensa', MC: 'centrocampista', DEL: 'delantero' };
const ORDEN_RAREZA = { cantera: 0, bronce: 1, plata: 2, oro: 3, leyenda: 4 };

const redondea = (x) => Math.round(x * 10) / 10;
/** Nota máxima que se enseña (20 dic, aviso del usuario: salían MVP con 10,5). */
export const NOTA_MAX = 10;
const tope = (x) => Math.min(NOTA_MAX, x);
const veces = (n, uno, varios) => (n === 1 ? uno : `${n} ${varios}`);

/**
 * Notas de los futbolistas (con id: los canteranos no cuentan) de un lado ('local' | 'visitante') de un partido.
 * Juegan los titulares y los suplentes que entraron. Devuelve [{ id, nombre, pos, rareza, nota, goles, motivo: [] }],
 * de mejor a peor nota.
 */
export function notasPartido(p, lado, { todos = false, sinMvp = false } = {}) {
  const eq = p?.equipos?.[lado];
  if (!eq) return [];
  const rival = lado === 'local' ? 'visitante' : 'local';
  const golesMios = (p.goles || []).filter((g) => g.equipo === lado);
  const golesRival = (p.goles || []).filter((g) => g.equipo === rival).length;
  const gana = golesMios.length > golesRival;
  const hechos = p.hechos || [];
  const entraron = new Set(hechos.filter((h) => h.tipo === 'cambio' && h.equipo === lado && h.id).map((h) => h.id));
  const entraronNombre = new Set(hechos.filter((h) => h.tipo === 'cambio' && h.equipo === lado).map((h) => h.entra));
  // `todos` (para elegir el MVP): también los que no tienen id (canteranos, compañeros automáticos), por su nombre
  const jugaron = todos ? [
    ...(eq.jugadores || []).filter((j) => j && j.nombre),
    ...(eq.suplentes || []).filter((j) => j && j.nombre && entraronNombre.has(j.nombre)),
  ] : [
    ...(eq.jugadores || []).filter((j) => j.id && !j.cantera),
    ...(eq.suplentes || []).filter((j) => j.id && entraron.has(j.id)),
  ];
  const vistos = new Set();
  const out = [];
  for (const j of jugaron) {
    const clave = j.id || `n:${j.nombre}`;
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    const es = (x) => (j.id ? x.id === j.id : !x.id && x.autor === j.nombre); // suyo: por id o, sin id, por nombre
    const pos = j.pos || j.posNatural || 'MC';
    const motivo = [];
    let nota = NOTA_BASE;
    const goles = golesMios.filter((g) => es(g)).length;
    if (goles) {
      nota += goles * (GOL_POR_POS[pos] || 1);
      motivo.push(`${veces(goles, 'un gol', 'goles')}${pos !== 'DEL' ? ` siendo ${NOMBRE_POS[pos] || pos}` : ''}`);
      const deFalta = golesMios.filter((g) => es(g) && g.jugada === 'falta').length;
      if (deFalta) motivo.push(deFalta === 1 ? 'uno de falta directa' : `${deFalta} de falta directa`);
    }
    const fallados = hechos.filter((h) => h.tipo === 'penalti' && h.equipo === lado && es(h)).length;
    if (fallados) { nota += fallados * NOTA.penaltiFallado; motivo.push(veces(fallados, 'falló un penalti', 'penaltis fallados')); }
    const mvp = !sinMvp && !!j.id && p.mvp?.id === j.id && p.mvp?.equipo === lado;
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
    const marca = hechos.find((h) => h.tipo === 'marcaje' && !h.libre && h.equipo === lado && es(h));
    if (marca) {
      const susGoles = (p.goles || []).filter((g) => g.equipo === rival && g.autor === marca.objetivo).length;
      const susTiros = hechos.filter((h) => h.equipo === rival && h.autor === marca.objetivo && ['parada', 'palo', 'fuera', 'penalti', 'falta_directa'].includes(h.tipo)).length;
      if (!susGoles && susTiros <= 1) { nota += NOTA.marcaje; motivo.push(`anuló a ${marca.objetivo}`); }
    }
    if (gana) { nota += NOTA.victoria; motivo.push('victoria'); }
    const plus = PLUS_RAREZA[j.rareza];
    if (plus && (goles || mvp || aCero)) { nota += plus; motivo.push(`cromo de ${j.rareza}`); }
    const amarillas = hechos.filter((h) => h.tipo === 'amarilla' && h.equipo === lado && es(h)).length;
    if (amarillas) { nota += amarillas * NOTA.amarilla; motivo.push(veces(amarillas, 'amarilla', 'amarillas')); }
    if (hechos.some((h) => h.tipo === 'roja' && h.equipo === lado && es(h))) { nota += NOTA.roja; motivo.push('expulsado'); }
    const bruta = redondea(Math.max(1, nota));
    out.push({ id: j.id || null, nombre: j.nombre, pos, rareza: j.rareza || null, nota: tope(bruta), bruta, goles, motivo });
  }
  return out.sort(compararNotas);
}

/** Mejor nota primero (sin tope: dos 10 se desempatan por lo que hicieron); a igualdad, el cromo más modesto (la sorpresa), luego más goles y luego por nombre. */
export function compararNotas(a, b) {
  return b.nota - a.nota || (b.bruta ?? b.nota) - (a.bruta ?? a.nota) || (ORDEN_RAREZA[a.rareza] ?? 9) - (ORDEN_RAREZA[b.rareza] ?? 9) || b.goles - a.goles || String(a.nombre).localeCompare(String(b.nombre));
}

/**
 * Jugador de la semana de un entrenador: la mejor nota entre sus partidos de ese domingo (uno por liga).
 * partidos = [{ liga: { id, nombre }, partido, lado }]. Devuelve null si no jugó ninguno con cromos.
 */
export function jugadorDeLaSemana(partidos) {
  const candidatos = [];
  for (const { liga, partido, lado } of partidos) {
    const rival = lado === 'local' ? 'visitante' : 'local';
    for (const n of notasCompletas(partido, lado)) { // con asistencias (30 dic)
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

// ── Momentos clave (modo carrera) y asistencias (también en los partidos de 7 desde el 30 dic) ────────────────────────────────────────────────────────────────
export const NOTA_MOMENTO = { ganado: 0.5, perdido: -0.5, asistencia: 0.7 };
// Situaciones en las que se defiende (también las usa carreraMomentos.js; están aquí para no hacer un ciclo con liga.js)
export const MOMENTOS_DEFENSIVOS = new Set(['corte', 'salida', 'aereo', 'cobertura', 'marca']);
/** ¿Cómo le fue en un momento? 'ganado' | 'perdido' | 'neutro'. */
export function balanceMomento(tipo, resultado) {
  if (resultado === 'gol' || resultado === 'atajada') return 'ganado';
  if (resultado === 'gol_rival') return 'perdido';
  if (MOMENTOS_DEFENSIVOS.has(tipo) && (resultado === 'nada' || resultado === 'amarilla')) return 'ganado'; // cortó la jugada
  return 'neutro';
}
const refDe = (id) => (typeof id === 'string' && id.startsWith('h:') ? id.slice(2) : null);
/**
 * La nota completa de un lado: la de `notasPartido` más asistencias (+0,5; +0,7 las de un momento clave) y, en el
 * modo carrera, momentos clave (±0,5), entre 1 y 10. Cada nota lleva `base`, `ref`, `asistencias`, `ganados` y
 * `perdidos`. La usan el modo carrera (ficha, estadísticas…) y el motor para elegir el MVP.
 */
export function notasCompletas(p, lado, opciones) {
  const todo = [...(p.goles || []), ...(p.hechos || [])];
  return notasPartido(p, lado, opciones).map((n) => {
    const ref = refDe(n.id);
    const pases = (p.goles || []).filter((g) => g.equipo === lado && g.asistencia && g.asistencia === n.nombre);
    const asistencias = pases.length; const deMomento = pases.filter((g) => g.jugada === 'momento').length; // las del modo carrera
    let ganados = 0; let perdidos = 0;
    if (ref) for (const m of todo.filter((x) => x.momento?.ref === ref)) { const b = balanceMomento(m.momento.tipo, m.momento.resultado); if (b === 'ganado') ganados += 1; if (b === 'perdido') perdidos += 1; }
    if (asistencias) n.motivo.push(veces(asistencias, 'una asistencia', 'asistencias'));
    const extra = ganados * NOTA_MOMENTO.ganado + perdidos * NOTA_MOMENTO.perdido + deMomento * NOTA_MOMENTO.asistencia + (asistencias - deMomento) * NOTA.asistencia;
    const bruta = extra ? redondea(Math.max(1, n.bruta + extra)) : n.bruta;
    return { ...n, base: n.nota, nota: tope(bruta), bruta, ref, asistencias, ganados, perdidos };
  }).sort((a, b) => b.nota - a.nota || compararNotas(a, b));
}
/**
 * MVP de un partido (19 dic, a petición del usuario: «que no se lo lleve siempre el que marca más goles»): la mejor
 * nota —sin contar el punto del propio MVP— del equipo ganador o, en un empate, de los dos. Cuentan todos los que
 * jugaron menos los expulsados. A igual nota, más goles; luego más media. → { nombre, equipo } o null.
 */
export function elegirMvp(p, ganador = null) {
  const cands = [];
  for (const lado of ganador ? [ganador] : ['local', 'visitante']) {
    const medias = new Map([...(p.equipos?.[lado]?.jugadores || []), ...(p.equipos?.[lado]?.suplentes || [])].filter(Boolean).map((j) => [j.nombre, j.media || 0]));
    for (const n of notasCompletas(p, lado, { todos: true, sinMvp: true })) {
      if ((p.hechos || []).some((h) => h.tipo === 'roja' && h.equipo === lado && h.autor === n.nombre)) continue;
      cands.push({ nombre: n.nombre, equipo: lado, nota: n.bruta, goles: n.goles, media: medias.get(n.nombre) || 0 });
    }
  }
  cands.sort((a, b) => b.nota - a.nota || b.goles - a.goles || b.media - a.media || (a.equipo === b.equipo ? 0 : a.equipo === 'local' ? -1 : 1) || String(a.nombre).localeCompare(String(b.nombre)));
  return cands[0] ? { nombre: cands[0].nombre, equipo: cands[0].equipo } : null;
}
