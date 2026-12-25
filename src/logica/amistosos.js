// Amistosos del viernes (24 dic 2026, a petición del usuario): un partido opcional por semana, el viernes a las 20:00,
// contra otro míster (de tu liga o de otra, nunca tu rival del domingo) que tiene que aceptar, o contra un equipo de la
// IA de tu nivel. Es un entrenamiento: sin puntos, sobres, familiaridad ni partidos de veterano. Quien juega y llega en
// mala forma la recupera para el domingo; quien se lesiona se pierde la jornada de liga.
// Simulado (34 equipos de la jornada del 20 dic, 20.000 partidos por variante y equipo): +0,03 puntos por partido el
// domingo; el 7,6 % de los equipos acaba el amistoso con un lesionado (−0,08 ese domingo).
// Aquí solo lo puro; los partidos, en servicio.js, y los retos (con bloqueo), en la migración 119 y en mock.js.

/** Lunes de la primera semana con amistosos: antes, los viernes son Navidad y Año Nuevo. */
export const AMISTOSOS_DESDE = '2027-01-04';
/** Lo que recupera quien juega en mala forma, como mucho hasta 0. */
export const RECUPERA = 2;
export const formaTrasAmistoso = (forma) => (forma < 0 ? Math.min(0, forma + RECUPERA) : forma);

/** Lado de `jugador` en un amistoso jugado, o null. */
export const ladoDe = (p, jugador) => (p?.local === jugador ? 'local' : p?.visitante === jugador ? 'visitante' : null);

/** Lo que deja el amistoso a un equipo: { jugaron: Set(ids), lesionados: Map(id → nombre) }. El banquillo sin salir no cuenta. */
export function efectosAmistoso(p, jugador) {
  const lado = ladoDe(p, jugador);
  if (!lado) return null;
  const e = p.equipos[lado];
  const hechos = (p.hechos || []).filter((h) => h.equipo === lado);
  const entraron = new Set(hechos.filter((h) => h.tipo === 'cambio' && h.entra).map((h) => h.entra));
  const jugaron = new Set([...e.jugadores, ...(e.suplentes || []).filter((s) => entraron.has(s.nombre))].map((j) => j.id).filter(Boolean));
  return { jugaron, lesionados: new Map(hechos.filter((h) => h.tipo === 'lesion' && h.id).map((h) => [h.id, h.autor])) };
}

/** Mensajes de los códigos que devuelven los retos. */
export const ERRORES_AMISTOSO = {
  ya_tienes: 'Ya tienes amistoso cerrado esta semana', ocupado: 'Ese míster ya tiene amistoso esta semana: elige a otro',
  jugado: 'El amistoso de esta semana ya se ha jugado', no: 'Ese reto ya no está disponible',
};

// ── Los mismos retos en memoria (demo): `filas` = [{ id, semana, de, para, estado, datos }], se modifican en el sitio ──
const ocupado = (filas, j, semana) => filas.some((a) => a.semana === semana && a.estado === 'aceptado' && a.para && (a.de === j || a.para === j));
function cerrar(filas, a) {
  a.estado = 'aceptado';
  const dos = [a.de, a.para];
  for (const x of filas) {
    if (x === a || x.semana !== a.semana || x.datos) continue;
    if ((x.estado === 'pendiente' && (dos.includes(x.de) || dos.includes(x.para))) || (x.estado === 'aceptado' && !x.para && dos.includes(x.de))) x.estado = dos.includes(x.de) ? 'retirado' : 'rechazado';
  }
}
const nueva = (filas, semana, de, para, estado) => filas.push({ id: String(filas.length + 1), semana, de, para, estado, datos: null });
export function retar(filas, de, para, semana) {
  if (ocupado(filas, de, semana)) return 'ya_tienes';
  if (filas.some((a) => a.semana === semana && a.de === de && a.datos)) return 'jugado';
  if (para) {
    if (ocupado(filas, para, semana)) return 'ocupado';
    const suyo = filas.find((a) => a.semana === semana && a.de === para && a.para === de && a.estado === 'pendiente');
    if (suyo) { cerrar(filas, suyo); return 'aceptado'; }
  }
  for (const a of filas) if (a.semana === semana && a.de === de && (a.estado === 'pendiente' || (a.estado === 'aceptado' && !a.para))) a.estado = 'retirado';
  nueva(filas, semana, de, para || null, para ? 'pendiente' : 'aceptado');
  return 'ok';
}
export function responder(filas, id, jugador, acepta) {
  const a = filas.find((x) => x.id === String(id));
  if (!a || a.para !== jugador || a.estado !== 'pendiente') return 'no';
  if (!acepta) { a.estado = 'rechazado'; return 'ok'; }
  if (ocupado(filas, jugador, a.semana)) return 'ya_tienes';
  if (ocupado(filas, a.de, a.semana)) return 'ocupado';
  cerrar(filas, a);
  return 'ok';
}
export function retirar(filas, jugador, semana) {
  const mios = filas.filter((x) => x.semana === semana && !x.datos);
  const a = mios.find((x) => x.estado === 'aceptado' && (x.de === jugador || x.para === jugador)) || mios.find((x) => x.estado === 'pendiente' && x.de === jugador);
  if (!a) return 'no';
  const estaba = a.estado;
  a.estado = 'retirado';
  if (estaba === 'aceptado' && a.para) nueva(filas, semana, a.de === jugador ? a.para : a.de, null, 'aceptado');
  return 'ok';
}
