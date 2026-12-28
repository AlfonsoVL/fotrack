// Amistosos del viernes (24 dic 2026, a petición del usuario): un partido opcional por semana, el viernes a las 20:00,
// contra otro míster (de tu liga o de otra, nunca tu rival del domingo) que tiene que aceptar, o contra la IA. Desde el
// 26 dic es un ensayo táctico (antes recuperaba la mala forma y pisaba «Gestión de vestuario»): eliges tu táctica solo
// para ese partido y, contra la IA, la del rival y su nivel, o una copia del último equipo de tu rival del domingo. Deja:
//  · partido preparado (`PARTIDO_PREPARADO` en liga.js) si el rival del domingo juega con la táctica ensayada;
//  · familiaridad con la táctica que has jugado (`FAMILIARIDAD.ensayo` en manager.js);
//  · el informe del segundo entrenador (informeAmistoso.js); y el lesionado se pierde la jornada de la liga
//    con cuya alineación has jugado.
// Sin puntos, sobres ni partidos de veterano.
// Aquí solo lo puro; los partidos, en servicio.js, y los retos (con bloqueo), en la migración 119 y en mock.js.
import { TACTICAS, tactica } from './manager.js';

/** Lunes de la primera semana con amistosos: antes, los viernes son Navidad y Año Nuevo. */
export const AMISTOSOS_DESDE = '2027-01-04';

/** Nivel del equipo de la IA respecto a la media de tu once. */
export const NIVELES_IA = [{ id: 'flojo', nombre: 'Flojo', suma: -6 }, { id: 'igualado', nombre: 'Igualado', suma: 0 }, { id: 'fuerte', nombre: 'Fuerte', suma: 6 }];
export const nivelIA = (id) => NIVELES_IA.find((n) => n.id === id) || NIVELES_IA[1];
export const tacticaValida = (id) => (TACTICAS.some((t) => t.id === id) ? id : null);
/** Rival de la IA que se guarda: { domingo: <liga> } (copia de tu rival) o { tactica, nivel }; null = el de por defecto. */
export function rivalIALimpio(x) {
  if (x?.domingo != null) return { domingo: String(x.domingo).slice(0, 40) };
  return tacticaValida(x?.tactica) ? { tactica: x.tactica, nivel: nivelIA(x.nivel).id } : null;
}

/** Lado de `jugador` en un amistoso jugado, o null. */
export const ladoDe = (p, jugador) => (p?.local === jugador ? 'local' : p?.visitante === jugador ? 'visitante' : null);

/** Lo que deja el amistoso a un equipo: la táctica que ha jugado, la que ha ensayado (la de salida del rival), los lesionados (id → nombre) y la liga de su alineación, la única que se pierden (null: todas). */
export function efectosAmistoso(p, jugador) {
  const lado = ladoDe(p, jugador);
  if (!lado) return null;
  const lesiones = (p.hechos || []).filter((h) => h.equipo === lado && h.tipo === 'lesion' && h.id);
  return { tactica: tactica(p.equipos[lado].tactica).id, ensayada: tactica(p.equipos[lado === 'local' ? 'visitante' : 'local'].tactica).id,
    liga: p.ligas?.[lado] ?? null, lesionados: new Map(lesiones.map((h) => [h.id, h.autor])) };
}

/** Mensajes de los códigos que devuelven los retos. */
export const ERRORES_AMISTOSO = {
  ya_tienes: 'Ya tienes amistoso cerrado esta semana', ocupado: 'Ese míster ya tiene amistoso esta semana: elige a otro',
  jugado: 'El amistoso de esta semana ya se ha jugado', no: 'Ese reto ya no está disponible',
};

// ── Los mismos retos en memoria (demo): `filas` = [{ id, semana, de, para, estado, tacticaDe, tacticaPara, rival, datos }], se modifican en el sitio ──
const ocupado = (filas, j, semana) => filas.some((a) => a.semana === semana && a.estado === 'aceptado' && a.para && (a.de === j || a.para === j));
function cerrar(filas, a) {
  a.estado = 'aceptado';
  const dos = [a.de, a.para];
  for (const x of filas) {
    if (x === a || x.semana !== a.semana || x.datos) continue;
    if ((x.estado === 'pendiente' && (dos.includes(x.de) || dos.includes(x.para))) || (x.estado === 'aceptado' && !x.para && dos.includes(x.de))) x.estado = dos.includes(x.de) ? 'retirado' : 'rechazado';
  }
}
const nueva = (filas, semana, de, para, estado, tacticaDe = null, rival = null) => filas.push({ id: String(filas.length + 1), semana, de, para, estado, tacticaDe, tacticaPara: null, rival, datos: null });
export function retar(filas, de, para, semana, miTactica = null, rival = null) {
  if (ocupado(filas, de, semana)) return 'ya_tienes';
  if (filas.some((a) => a.semana === semana && a.de === de && a.datos)) return 'jugado';
  if (para) {
    if (ocupado(filas, para, semana)) return 'ocupado';
    const suyo = filas.find((a) => a.semana === semana && a.de === para && a.para === de && a.estado === 'pendiente');
    if (suyo) { suyo.tacticaPara = miTactica; cerrar(filas, suyo); return 'aceptado'; }
  }
  for (const a of filas) if (a.semana === semana && a.de === de && (a.estado === 'pendiente' || (a.estado === 'aceptado' && !a.para))) a.estado = 'retirado';
  nueva(filas, semana, de, para || null, para ? 'pendiente' : 'aceptado', miTactica, para ? null : rival);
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
  if (estaba === 'aceptado' && a.para) nueva(filas, semana, a.de === jugador ? a.para : a.de, null, 'aceptado', a.de === jugador ? a.tacticaPara : a.tacticaDe);
  return 'ok';
}
/** Cambia tu táctica del viernes en el partido o el reto que tengas. */
export function ponerTactica(filas, jugador, semana, miTactica) {
  const mios = filas.filter((x) => x.semana === semana && !x.datos);
  const a = mios.find((x) => x.estado === 'aceptado' && (x.de === jugador || x.para === jugador)) || mios.find((x) => x.estado === 'pendiente' && x.de === jugador);
  if (!a) return 'no';
  a[a.de === jugador ? 'tacticaDe' : 'tacticaPara'] = miTactica;
  return 'ok';
}
