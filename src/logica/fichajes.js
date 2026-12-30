// Mercado de fichajes: cambios de cromos entre miembros de las mismas ligas. Funciones puras.
// Desde el 30 dic (a petición del usuario: con más de 1.000 futbolistas casi no salían repetidos y nadie usaba el mercado)
// se cambia cualquier cromo que al otro le falte, uno por uno o varios por uno. Reglas:
//  · El fichado llega sin sello ni estrellas (media de base), para que el mercado no llene los equipos de cracks, y cuenta como
//    cromo de la semana en que llega. Si ya lo tuviste antes, vuelve como veterano y con los partidos que ya gastó.
//  · Como mucho MAX_RECIBIDOS_SEMANA cromos recibidos por semana (un 3 por 1 gasta los tres del que recibe tres).
//  · Uno por uno: del mismo color o uno de diferencia. Varios por uno: ver `cambioValido`.
//  · El hueco del cromo que das sigue pegado en tu álbum, aunque ya no lo puedas alinear.
//  · Los cromos conseguidos hoy se pueden cambiar desde mañana (el resultado del reto los enseña).
// Los fichados antes (cromo sin `fresco`) siguen como estaban: veteranos y con el sello de su reto.

import { extraCromo } from './atributos.js';

export const MAX_RECIBIDOS_SEMANA = 3; // cromos recibidos por jugador y semana (de lunes a domingo, Madrid)
export const MAX_POR_LADO = 3;
export const CADUCA_HORAS = 48; // una propuesta sin contestar caduca
export const MAX_PENDIENTES = 5; // propuestas enviadas a la vez
export const MAX_INTERES = 10; // «Me interesa» a la vez
export const INTERES_DIAS = 7;
export const MAX_BUSCO = 3;
/** Lo que vale cada color al cambiar varios por uno. */
export const VALOR_COLOR = { bronce: 1, plata: 2, oro: 3, leyenda: 4 };

/** Copias de cada futbolista: { id: n }. Los de consolación no cuentan como copia (se reciclan aparte). */
export function copias(cromos) {
  const t = {};
  for (const c of cromos) if (c.origen !== 'consuelo') t[c.jugador] = (t[c.jugador] || 0) + 1;
  return t;
}

/** La copia que se cambiaría de un futbolista (la que menos sube la media; a igualdad, la más reciente), o null. */
export function copiaParaCambiar(cromos, futbolista, hoy) {
  const suyas = cromos.map((c, i) => ({ c, i })).filter((x) => x.c.jugador === futbolista && String(x.c.fecha).slice(0, 10) !== hoy);
  suyas.sort((a, b) => extraCromo(a.c) - extraCromo(b.c) || b.i - a.i);
  return suyas[0]?.c || null;
}

/** Cómo es ese cromo para quien lo recibe: sin sello ni estrellas. */
export const comoFichado = (futbolista, fecha = null) => ({ id: `f:${futbolista}`, jugador: futbolista, origen: 'fichaje', fresco: true, calidadFija: 1, fecha });

/**
 * ¿Se puede cambiar `a` por `b` (listas de colores)? Devuelve null o el motivo. Uno por uno, un color de diferencia como mucho.
 * Varios por uno (2 o 3): los varios suman al menos lo que vale el uno (VALOR_COLOR) y ninguno es de más color que él, para que
 * nadie se lleve tres cracks por un bronce ni una leyenda por dos bronces.
 */
export function cambioValido(a, b) {
  if (!a.length || !b.length) return 'Elige al menos un cromo de cada lado';
  if (Math.min(a.length, b.length) > 1) return 'En uno de los dos lados tiene que haber un solo cromo';
  if (Math.max(a.length, b.length) > MAX_POR_LADO) return `Como mucho, ${MAX_POR_LADO} cromos por uno`;
  const v = (c) => VALOR_COLOR[c] || 1;
  if (a.length === 1 && b.length === 1) return Math.abs(v(a[0]) - v(b[0])) <= 1 ? null : 'Uno por uno tienen que ser del mismo color o con un solo color de diferencia';
  const [uno, varios] = a.length === 1 ? [v(a[0]), b.map(v)] : [v(b[0]), a.map(v)];
  if (varios.some((x) => x > uno)) return 'En un varios por uno, ninguno de los varios puede ser de más color que el que va solo';
  if (varios.reduce((s, x) => s + x, 0) < uno) return 'Es poco a cambio: añade otro cromo o uno de más color';
  return null;
}

/** Fecha 'YYYY-MM-DD' en Madrid de un instante ISO. */
export function diaMadrid(iso) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}

/** ¿Caducada? (pendiente desde hace más de CADUCA_HORAS) */
export const caducada = (p, ahora = new Date()) => p.estado === 'pendiente' && ahora - new Date(p.creada) > CADUCA_HORAS * 3600 * 1000;

/** Cromos recibidos en fichajes por un jugador en la semana que empieza en `lunes` (`pide` y `da`, listas). */
export function recibidosSemana(propuestas, jugador, lunes) {
  const domingo = new Date(Date.parse(`${lunes}T12:00:00Z`) + 6 * 86400000).toISOString().slice(0, 10);
  return propuestas.filter((p) => p.estado === 'aceptada' && p.resuelta && diaMadrid(p.resuelta) >= lunes && diaMadrid(p.resuelta) <= domingo)
    .reduce((s, p) => s + (p.de === jugador ? p.pide.length : p.para === jugador ? p.da.length : 0), 0);
}

/**
 * Cambios uno por uno que mejoran a los dos. `mios` y `suyos`: [{ id, color, mio, suyo }] = lo que vale cada futbolista
 * esta semana para mí y para el otro (media con la que jugaría). Devuelve [{ da, pide, gano, gana }] de mejor a peor.
 */
export function cambiosBuenos(mios, suyos) {
  const out = [];
  for (const m of mios) {
    for (const s of suyos) {
      const gano = s.mio - m.mio; const gana = m.suyo - s.suyo;
      if (gano >= 1 && gana >= 1 && !cambioValido([m.color], [s.color])) out.push({ da: m.id, pide: s.id, gano, gana });
    }
  }
  return out.sort((a, b) => Math.min(b.gano, b.gana) - Math.min(a.gano, a.gana) || (b.gano + b.gana) - (a.gano + a.gana));
}
