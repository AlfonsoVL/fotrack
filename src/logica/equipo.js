// Equipo de la semana: formaciones de 7 (portero + 6), química y puntuación. Funciones puras.
// La semana va de lunes a domingo (hora de Madrid). La jornada se juega el domingo a las 20:00 y las decisiones
// (alineación, táctica, césped, quiniela, charla) se cierran CORTE_MINUTOS antes, a las 19:00 (5 dic; del 4 al 5 dic, a las 19:50). De 19:00 a 20:00, la previa del partido.

import { mediaFuera, dominaPuesto } from './posiciones.js';
import { atributosCromo, mediaConForma, POS_CORTA } from './atributos.js';
import { mejoresCromos, cromoVista, escudoDe } from './album.js';
import { QUIMICA_MISTER, puntuacionMaestria } from './manager.js';

export const CIERRE_HORA = 20;
/** Minutos antes de la jornada en los que se cierran alineación, táctica, césped, quiniela y charla. */
export const CORTE_MINUTOS = 60; // 19:00 (5 dic, a petición del usuario; antes 10, las 19:50)
/** Hora límite para tocar el equipo, en texto («19:00»). */
export const HORA_LIMITE = `${CORTE_MINUTOS ? CIERRE_HORA - 1 : CIERRE_HORA}:${String(CORTE_MINUTOS ? 60 - CORTE_MINUTOS : 0).padStart(2, '0')}`;
/** Chavales inventados de la cantera, uno por sitio de la alineación (para la crónica y las alineaciones de la liga). */
export const CANTERANOS = ['Dani Robles', 'Hugo Navas', 'Unai Ortega', 'Adri Lozano', 'Iván Crespo', 'Marcos Peral', 'Rubén Sastre'];
export const MEDIA_CANTERANO = 60;
/** Y los del banquillo (28 dic), con otros nombres: el partido distingue a los jugadores de un equipo por el nombre. */
const CANTERANOS_BANCA = ['Leo Bastida', 'Pau Rovira', 'Nico Salcedo', 'Joel Arnau'];

// Posiciones de cada formación con su sitio en el campo (x, y en %; el portero abajo).
export const FORMACIONES = {
  '2-3-1': [
    { pos: 'POR', x: 50, y: 88 }, { pos: 'DEF', x: 30, y: 68 }, { pos: 'DEF', x: 70, y: 68 },
    { pos: 'MC', x: 18, y: 44 }, { pos: 'MC', x: 50, y: 48 }, { pos: 'MC', x: 82, y: 44 }, { pos: 'DEL', x: 50, y: 18 },
  ],
  '3-2-1': [
    { pos: 'POR', x: 50, y: 88 }, { pos: 'DEF', x: 20, y: 66 }, { pos: 'DEF', x: 50, y: 70 }, { pos: 'DEF', x: 80, y: 66 },
    { pos: 'MC', x: 32, y: 44 }, { pos: 'MC', x: 68, y: 44 }, { pos: 'DEL', x: 50, y: 18 },
  ],
  '2-2-2': [
    { pos: 'POR', x: 50, y: 88 }, { pos: 'DEF', x: 30, y: 68 }, { pos: 'DEF', x: 70, y: 68 },
    { pos: 'MC', x: 30, y: 45 }, { pos: 'MC', x: 70, y: 45 }, { pos: 'DEL', x: 32, y: 20 }, { pos: 'DEL', x: 68, y: 20 },
  ],
  // 13 dic, a petición del usuario: la ofensiva (tres arriba) y la de contragolpe (tres atrás y dos puntas)
  '2-1-3': [
    { pos: 'POR', x: 50, y: 88 }, { pos: 'DEF', x: 30, y: 68 }, { pos: 'DEF', x: 70, y: 68 },
    { pos: 'MC', x: 50, y: 47 }, { pos: 'DEL', x: 18, y: 24 }, { pos: 'DEL', x: 50, y: 17 }, { pos: 'DEL', x: 82, y: 24 },
  ],
  '3-1-2': [
    { pos: 'POR', x: 50, y: 88 }, { pos: 'DEF', x: 20, y: 66 }, { pos: 'DEF', x: 50, y: 70 }, { pos: 'DEF', x: 80, y: 66 },
    { pos: 'MC', x: 50, y: 46 }, { pos: 'DEL', x: 32, y: 20 }, { pos: 'DEL', x: 68, y: 20 },
  ],
};
export const FORMACION_INICIAL = '2-3-1';

// ── Fechas de la semana (todo en fechas 'YYYY-MM-DD' de Madrid) ──
function partes(ahora) {
  const p = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(ahora);
  return Object.fromEntries(p.map((x) => [x.type, x.value]));
}
function sumar(iso, dias) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + dias)).toISOString().slice(0, 10);
}
function diaSemana(iso) { // 0 = lunes … 6 = domingo
  const [y, m, d] = iso.split('-').map(Number);
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
}
export function lunesDe(iso) { return sumar(iso, -diaSemana(iso)); }

/**
 * Semana en juego ahora: { lunes, domingo, cerrada, segundosParaCierre, jugada, segundosParaJornada }. `cerrada`: ya no se
 * puede tocar el equipo (domingo desde las 19:00); `jugada`: ya ha empezado la jornada (domingo desde las 20:00). Tras el
 * cierre sigue siendo la misma semana hasta el lunes.
 */
export function semanaActual(ahora = new Date()) {
  const p = partes(ahora);
  const hoy = `${p.year}-${p.month}-${p.day}`;
  const lunes = lunesDe(hoy);
  const segundosHoy = Number(p.hour) * 3600 + Number(p.minute) * 60 + Number(p.second);
  const restantes = (6 - diaSemana(hoy)) * 86400 + CIERRE_HORA * 3600 - segundosHoy;
  const corte = restantes - CORTE_MINUTOS * 60;
  return { lunes, domingo: sumar(lunes, 6), cerrada: corte <= 0, segundosParaCierre: Math.max(0, corte),
    jugada: restantes <= 0, segundosParaJornada: Math.max(0, restantes), hoy };
}
export function semanaAnterior(lunes) { return sumar(lunes, -7); }

// ── Jornada en directo (3 dic) ──
// La jornada se juega en directo al cierre (domingo a las 20:00 de Madrid) durante DURACION_DIRECTO segundos:
// los 90 minutos pasan en 5 minutos reales (3,3 s por minuto). Mientras dura, el servidor solo enseña lo que
// ha pasado hasta el minuto en curso y la jornada no cuenta para la clasificación (antispoiler).
export const DURACION_DIRECTO = 5 * 60;
// ── Descanso de la cuña (14 dic, a petición del usuario: «que el partido no se reanude hasta que acabe la cuña»):
// desde la semana del 14 dic (DESCANSO_DESDE) cada partido de liga y de copa se para DESCANSO_SEG en el 45', igual
// para todos (el reloj es el del servidor). Cada partido dura DURACION_DIRECTO + DESCANSO_SEG y los escalonados se
// corren lo mismo (20:00, 20:06:10…). Las semanas de antes, sin descanso.
export const DESCANSO_DESDE = '2026-12-14';
export const DESCANSO_SEG = 10;
/** Milisegundos de descanso en el 45' de los partidos de la semana `lunes`. */
export const descansoDe = (lunes) => (lunes && lunes >= DESCANSO_DESDE ? DESCANSO_SEG * 1000 : 0);
/** Milisegundos reales que dura un partido de `duracion` minutos la semana `lunes` (con su descanso). */
export const duracionRealDe = (lunes, duracion = 90) => (DURACION_DIRECTO * 1000 * duracion) / 90 + descansoDe(lunes);
/** Minuto de partido (0-duracion) tras `ms` reales desde su inicio, parado en el 45' durante el descanso. */
export function minutoTranscurrido(ms, descanso = 0, duracion = 90) {
  const mitad = (DURACION_DIRECTO * 1000) / 2;
  const t = ms <= mitad ? ms : ms <= mitad + descanso ? mitad : ms - descanso;
  return Math.max(0, Math.min(duracion, Math.floor((t / (DURACION_DIRECTO * 1000)) * 90)));
}
/** Domingo de la semana que empieza en `lunes`. */
export const domingoDe = (lunes) => sumar(lunes, 6);
/** Instante (Date) del cierre de la semana que empieza en `lunes`: su domingo a las CIERRE_HORA de Madrid. */
export function cierreDe(lunes, dia = 6) {
  const [y, m, d] = sumar(lunes, dia).split('-').map(Number);
  for (const desfase of [1, 2]) {
    const t = new Date(Date.UTC(y, m - 1, d, CIERRE_HORA - desfase));
    if (Number(partes(t).hour) === CIERRE_HORA) return t;
  }
  return new Date(Date.UTC(y, m - 1, d, CIERRE_HORA - 1));
}
// ── Copa (6 dic): los partidos son el miércoles de la semana a la misma hora; mismo directo (90' o 120' con prórroga) ──
export const cierreCopaDe = (lunes) => cierreDe(lunes, 2);
export const limiteCopaDe = (lunes) => new Date(cierreCopaDe(lunes).getTime() - CORTE_MINUTOS * 60000);
/** Directo de una ronda de copa: como `directoDe`, pero el miércoles y con `duracion` minutos de partido (90 o 120). */
export function directoCopaDe(lunes, ahora = new Date(), duracion = 90) {
  const inicio = cierreCopaDe(lunes).getTime();
  const fin = inicio + duracionRealDe(lunes, duracion);
  const t = ahora.getTime();
  return { inicio, fin, enCurso: t >= inicio && t < fin, terminado: t >= fin, previa: t >= inicio - CORTE_MINUTOS * 60000 && t < inicio,
    minuto: minutoTranscurrido(t - inicio, descansoDe(lunes), duracion) };
}
// ── Amistosos (24 dic, amistosos.js): el viernes a la misma hora, con el mismo directo de 90' ──
export const cierreAmistosoDe = (lunes) => cierreDe(lunes, 4);
export const limiteAmistosoDe = (lunes) => new Date(cierreAmistosoDe(lunes).getTime() - CORTE_MINUTOS * 60000);
export function directoAmistosoDe(lunes, ahora = new Date()) {
  const inicio = cierreAmistosoDe(lunes).getTime();
  const fin = inicio + duracionRealDe(lunes);
  const t = ahora.getTime();
  return { inicio, fin, enCurso: t >= inicio && t < fin, terminado: t >= fin, previa: t >= inicio - CORTE_MINUTOS * 60000 && t < inicio,
    minuto: minutoTranscurrido(t - inicio, descansoDe(lunes)) };
}
/** Instante (Date) en que se cierran las decisiones de la semana `lunes`: CORTE_MINUTOS antes de la jornada. */
export function limiteDe(lunes) { return new Date(cierreDe(lunes).getTime() - CORTE_MINUTOS * 60000); }
// ── Partidos escalonados (13 dic, a petición del usuario: «para que todos los entrenadores puedan seguir todos los
// partidos»). Desde la jornada del 13 dic (ESCALONADO_DESDE) los partidos de una jornada ya no se juegan a la vez: el
// primero a las 20:00 y cada uno empieza cuando ha terminado el anterior, con PAUSA_PARTIDOS de descanso (20:00, 20:06,
// 20:12…; con 20 equipos, el último a las 20:54). El cierre de alineaciones (19:00) y la previa no cambian. El orden
// rota cada jornada (`turnoPartido`) para que no abra siempre el mismo equipo. La jornada no cuenta (clasificación,
// temporada…) hasta que acaba el último partido.
export const ESCALONADO_DESDE = '2026-12-07';
// Sin choques entre ligas (17 dic): quien juega en varias ligas no tiene dos partidos a la misma hora (`turnosSemana` en servicio.js)
export const TURNOS_LIGAS_DESDE = '2026-12-14';
export const PAUSA_PARTIDOS = 60;
export const HUECO_PARTIDO = DURACION_DIRECTO + PAUSA_PARTIDOS;
export const MAX_PARTIDOS_JORNADA = 10; // 20 equipos
/** Turno (0 = el primero) del partido `i` de `n` de la jornada `numero`: rota una posición cada jornada. */
export function turnoPartido(i, n, numero = 1) { return n > 0 ? (i + Math.max(0, numero - 1)) % n : 0; }
/** Instante (ms) en que empieza el partido con ese turno en la jornada de la semana `lunes`. */
/**
 * Turnos sin choques entre ligas (17 dic): `ligas` = [{id, partidos: [[a, b]…], base: [turno de siempre…]}] en el
 * orden en que se colocan. La primera se queda con `base`; en cada una de las siguientes, los partidos con equipos que
 * ya juegan en otra liga van primero y cogen, de los turnos libres, el que no choca (o el que menos) más cercano al
 * suyo de siempre. Devuelve Map id -> turnos (por el índice de cada partido).
 */
export function turnosSinChoques(ligas) {
  const ocupado = new Map();
  const out = new Map();
  for (const { id, partidos, base } of ligas) {
    const choques = (i, t) => partidos[i].filter((x) => ocupado.get(x)?.has(t)).length;
    const atado = (i) => partidos[i].reduce((s, x) => s + (ocupado.get(x)?.size || 0), 0);
    const libres = new Set(base);
    const turnos = new Array(partidos.length);
    for (const i of [...base.keys()].sort((a, b) => (atado(b) - atado(a)) || (base[a] - base[b]))) {
      let mejor = null;
      for (const t of libres) {
        const nota = [choques(i, t), Math.abs(t - base[i]), t];
        if (!mejor || nota[0] < mejor.n[0] || (nota[0] === mejor.n[0] && (nota[1] < mejor.n[1] || (nota[1] === mejor.n[1] && nota[2] < mejor.n[2])))) mejor = { n: nota, t };
      }
      turnos[i] = mejor.t;
      libres.delete(mejor.t);
    }
    partidos.forEach((par, i) => par.forEach((x) => { if (!ocupado.has(x)) ocupado.set(x, new Set()); ocupado.get(x).add(turnos[i]); }));
    out.set(id, turnos);
  }
  return out;
}
export function inicioPartidoDe(lunes, turno = 0) {
  const c = cierreDe(lunes).getTime();
  return lunes >= ESCALONADO_DESDE ? c + Math.max(0, turno) * (HUECO_PARTIDO * 1000 + descansoDe(lunes)) : c;
}
/** Un partido de la jornada: { turno, inicio, fin, estado: espera|vivo|final, minuto 0-90 }. */
export function partidoEnJornada(lunes, turno, ahora = new Date()) {
  const inicio = inicioPartidoDe(lunes, turno);
  const fin = inicio + duracionRealDe(lunes);
  const t = ahora.getTime();
  return { turno, inicio, fin, estado: t < inicio ? 'espera' : t < fin ? 'vivo' : 'final',
    minuto: minutoTranscurrido(t - inicio, descansoDe(lunes)) };
}
/** Hora de Madrid (HH:MM) de un instante en ms. */
export function horaDe(ms) {
  const p = partes(new Date(ms));
  return `${p.hour}:${p.minute}`;
}
/**
 * Directo de la jornada de la semana `lunes` con `partidos` partidos: { inicio (el primero), fin (cuando acaba el
 * último), enCurso, terminado, minuto 0-90 (del primero) }. Sin `partidos`, uno (como antes del 13 dic).
 */
export function directoDe(lunes, ahora = new Date(), partidos = 1) {
  const inicio = cierreDe(lunes).getTime();
  const fin = inicioPartidoDe(lunes, Math.max(1, partidos) - 1) + duracionRealDe(lunes);
  const t = ahora.getTime();
  return { inicio, fin, enCurso: t >= inicio && t < fin, terminado: t >= fin,
    minuto: minutoTranscurrido(t - inicio, descansoDe(lunes)) };
}
/** Directo de una jornada guardada (con sus partidos). */
export const directoJornadaDe = (j, ahora = new Date()) => directoDe(j.semana, ahora, j.partidos?.length || 1);
export function semanasEntre(a, b) { return Math.round((Date.parse(b) - Date.parse(a)) / (7 * 86400000)); }

/** Cromos conseguidos esa semana (de lunes a domingo). */
export function cromosDeSemana(cromos, lunes) {
  const domingo = sumar(lunes, 6);
  return cromos.filter((c) => String(c.fecha).slice(0, 10) >= lunes && String(c.fecha).slice(0, 10) <= domingo);
}

/** Cromos de semanas anteriores que se pueden alinear a la vez (para que quien no juega todos los días no se quede sin equipo). */
export const MAX_VETERANOS = 3; // 2 hasta el 14 dic (a petición del usuario, con el tope de partidos por veterano ya puesto)

/**
 * Plantilla de una semana: los cromos de esa semana y, como «veteranos», los de semanas anteriores de
 * futbolistas que no tienen cromo esa semana (nunca los de semanas posteriores). En el equipo caben como
 * mucho MAX_VETERANOS veteranos. → { cromos, veteranos: Set(futbolistaId) }
 */
export function plantillaSemana(cromos, lunes) {
  // Fichados (origen 'fichaje', con la fecha del cambio): desde el 30 dic, `fresco` = cromos de la semana en que llegan
  // (sin sello ni estrellas). Los de antes y los que ya se tuvieron (`fresco` false), veteranos desde el día del cambio.
  const domingo = sumar(lunes, 6);
  // Los reciclados (origen 'reciclaje', con la fecha del reciclaje) contaban igual hasta el 15 dic; desde entonces, a
  // petición del usuario, son cromos de la semana en que se reciclan (como un sobre).
  const traspaso = (c) => c.origen === 'fichaje' && c.fresco !== true;
  const semana = cromosDeSemana(cromos.filter((c) => !traspaso(c)), lunes);
  const deSemana = new Set(semana.map((c) => c.jugador));
  const dia = (c) => String(c.fecha).slice(0, 10);
  const antes = cromos.filter((c) => !deSemana.has(c.jugador) && (traspaso(c) ? dia(c) <= domingo : dia(c) < lunes));
  return { cromos: [...semana, ...antes], veteranos: new Set(antes.map((c) => c.jugador)) };
}

/**
 * Partidos como veterano por temporada (12 dic, a petición del usuario: «para no formar una alineación top, ni
 * desperdiciar jugadores y bonificar a los que eligen Leyenda»). Los cromos de la semana no tienen límite; de semanas
 * anteriores siguen entrando como mucho MAX_VETERANOS (3) por alineación, y además cada uno solo puede jugar como veterano un número de
 * jornadas de liga por temporada, al revés que su rareza (los bronces y platas antiguos tienen más recorrido; el mismo
 * crack no puede ser fijo toda la temporada). Los porteros, EXTRA_PORTERO más (hay menos). El cromo ganado en un reto
 * Leyenda, EXTRA_RETO_LEYENDA más («contrato largo»: un leyenda pasa de 2 a 5). Cuenta si jugó (titular o entrando
 * desde el banquillo); quedarse en el banquillo sin salir no gasta.
 */
export const LIMITE_VETERANO = { bronce: 5, plata: 4, oro: 3, leyenda: 2 };
export const EXTRA_PORTERO = 2;
export const EXTRA_RETO_LEYENDA = 3;
const ORDEN_RAREZA = ['bronce', 'plata', 'oro', 'leyenda'];
/** Límite de un futbolista con sus cromos (`propios`) y su posición. */
export function limiteVeterano(propios, posicion) {
  const rareza = propios.map((c) => c.rareza).sort((a, b) => ORDEN_RAREZA.indexOf(b) - ORDEN_RAREZA.indexOf(a))[0] || 'oro';
  const retoLeyenda = propios.some((c) => c.origen === 'reto' && c.nivel === 'leyenda');
  return { limite: (LIMITE_VETERANO[rareza] ?? 3) + (posicion === 'POR' || POS_CORTA[posicion] === 'POR' ? EXTRA_PORTERO : 0) + (retoLeyenda ? EXTRA_RETO_LEYENDA : 0), retoLeyenda };
}
/**
 * Veces que cada futbolista ha jugado como veterano: `jugadas` = [{ semana, ids }] (los que jugaron en una jornada de
 * liga de la temporada, una entrada por semana aunque juegues en varias ligas). Cuenta solo las semanas en que ese
 * futbolista era veterano (con `plantillaSemana` de entonces). Un fichado que ya se tuvo antes (`fresco` false) cuenta todos los
 * partidos que jugó: volver a ficharlo no lo pone a cero. → Map(id → veces).
 */
export function usosVeteranos(cromos, jugadas) {
  const usos = new Map();
  const vueltos = new Set(cromos.filter((c) => c.origen === 'fichaje' && c.fresco === false).map((c) => c.jugador));
  for (const { semana, ids } of jugadas) {
    const vet = plantillaSemana(cromos, semana).veteranos;
    for (const id of ids) if (vet.has(id) || vueltos.has(id)) usos.set(id, (usos.get(id) || 0) + 1);
  }
  return usos;
}
/**
 * Aplica el límite a una plantilla de `plantillaSemana`: los veteranos agotados salen de la plantilla y quedan en
 * `veteranos.agotados`; `veteranos.usos` = { id: { usados, limite, quedan, retoLeyenda } } de los veteranos.
 */
export function limitarUsosVeteranos(plantilla, cromos, usos, posicionDe) {
  const info = {}; const agotados = [];
  for (const id of plantilla.veteranos) {
    const { limite, retoLeyenda } = limiteVeterano(cromos.filter((c) => c.jugador === id), posicionDe(id));
    const usados = usos.get(id) || 0;
    info[id] = { usados, limite, quedan: Math.max(0, limite - usados), retoLeyenda };
    if (usados >= limite) agotados.push(id);
  }
  const fuera = new Set(agotados);
  const veteranos = new Set([...plantilla.veteranos].filter((id) => !fuera.has(id)));
  veteranos.usos = info; veteranos.agotados = agotados;
  if (plantilla.veteranos.max) veteranos.max = plantilla.veteranos.max;
  return { cromos: plantilla.cromos.filter((c) => !fuera.has(c.jugador)), veteranos };
}

/**
 * Máximo de veteranos para esta plantilla: MAX_VETERANOS o, la semana después de descansar en todas tus ligas,
 * MAX_VETERANOS_DESCANSO (6 dic). Va colgado del propio Set de veteranos (`veteranos.max`, lo pone el servicio), así
 * llega a todas las funciones que ya reciben `opciones.veteranos` sin tocar sus firmas.
 */
export const MAX_VETERANOS_DESCANSO = 5; // 4 hasta el 14 dic
export const maxVeteranosDe = (veteranos) => veteranos?.max || MAX_VETERANOS;

/** Deja como mucho los veteranos permitidos en una alineación (los que sobran, a null), en orden. */
export function limitarVeteranos(alineacion, veteranos) {
  let n = 0;
  return alineacion.map((id) => {
    if (!id || !veteranos?.has(id)) return id;
    n += 1;
    return n <= maxVeteranosDe(veteranos) ? id : null;
  });
}

// ── Química ──
/**
 * Lo que la química suma a la puntuación (12 dic, a petición del usuario: «que usar cracks se note y sea mejor que
 * usar jugadores mediocres pero con mejor química»). Antes era 1 a 1 (puntuación = media + química) y la química
 * (de +13 a +51) pesaba más que la diferencia de media entre equipos (unos 12 puntos). Ahora crece con la raíz: sin
 * tope, cada punto suma un poco menos que el anterior (1,5 × √química: +9 → +5, +16 → +6, +25 → +8, +36 → +9,
 * +51 → +11). Se probó con 2 × √ (+51 → +14), pero un once de bronce de 78 con +50 empataba con uno de oro de 92 sin
 * química; con 1,5 el de oro gana (44 % contra 33 %). Lo negativo (fuera de posición sin vínculos) resta tal cual.
 */
export const FACTOR_QUIMICA = 1.5;
// Nunca más que la química misma (con +1 a +3, que no sume el doble)
export const aporteQuimica = (q) => (q > 0 ? Math.round(Math.min(q, FACTOR_QUIMICA * Math.sqrt(q))) : Math.round(q || 0));
function seSolapan(a, b) {
  return a.desde <= (b.hasta ?? b.desde) && b.desde <= (a.hasta ?? a.desde);
}
/** Lo que suma una pareja de compañeros de verdad que no cuenta como vínculo porque ya están unidos por otros. */
// 12 dic: de +2 a +1 (con 7 jugadores salían muchas parejas y la química hacía bola de nieve)
export const PUNTOS_REFUERZO = 1;
export function vinculo(fa, fb) {
  let mejor = null;
  for (const ta of fa.trayectoria || []) {
    for (const tb of fb.trayectoria || []) {
      if (ta.club !== tb.club) continue;
      if (seSolapan(ta, tb)) {
        const desde = Math.max(ta.desde, tb.desde);
        const hasta = Math.min(ta.hasta ?? ta.desde, tb.hasta ?? tb.desde);
        return { tipo: 'fuerte', puntos: 4, club: ta.club, desde, hasta };
      }
      if (!mejor) mejor = { tipo: 'debil', puntos: 1, club: ta.club };
    }
  }
  if (fa.seleccion?.pais && fa.seleccion.pais === fb.seleccion?.pais) return { tipo: 'medio', puntos: 2, pais: fa.seleccion.pais };
  return mejor;
}

/** Puntos de liderazgo que daría el capitán de la casilla `indice`: por cada relación suya, +1 (hasta
 * el 12 dic, la misma época en un club daba +2). `relacionesTodas` = vínculos + relaciones. */
// 12 dic: la misma época, de +2 a +1 (un capitán bien elegido sumaba +10 o más); ahora +1 por cada relación
export const PUNTOS_LIDERAZGO = { fuerte: 1, medio: 1, debil: 1 };
export function liderazgoDe(relacionesTodas, indice) {
  return relacionesTodas.filter((v) => v.a === indice || v.b === indice).reduce((s, v) => s + PUNTOS_LIDERAZGO[v.tipo], 0);
}

// ── Roles en la pizarra (4 dic) ──
// Cada jugador de campo puede moverse dentro de su línea a una zona que es un rol. El efecto es pequeño:
// cambia el encaje de las tácticas (manager.js), quién tira y marca, quién se cansa, quién hace faltas y, el lateral
// que sube, deja un hueco (un 2 % más de ocasiones para el rival). dx/dy = desplazamiento en % del campo.
export const ROLES = {
  POR: [{ id: 'portero', nombre: 'Portero', dx: 0, dy: 0, defecto: true, texto: 'Bajo palos.' }],
  DEF: [
    { id: 'central', nombre: 'Central', dx: 0, dy: 0, defecto: true, texto: 'Se queda atrás: no deja huecos y cuenta entero para el autobús.',
      huecos: [{ id: 'alto', dy: -8 }, { id: 'bajo', dy: 8 }, { id: 'izq', centro: -13 }, { id: 'der', centro: 13 }, { id: 'banda', fuera: 11 }, { id: 'dentro', fuera: -11 }] },
    { id: 'lateral', nombre: 'Lateral que sube', lado: true, dx: 13, dy: -9, texto: 'Sube por la banda: ayuda a la posesión y llega al área, pero deja hueco atrás y se cansa antes.',
      huecos: [{ id: 'alto', fuera: 2, dy: -8 }, { id: 'bajo', fuera: 2, dy: 7 }] },
  ],
  MC: [
    { id: 'pivote', nombre: 'Pivote', dentro: 10, dy: 10, texto: 'Delante de la defensa: ayuda al autobús y corta con faltas tácticas, pero apenas tira.',
      huecos: [{ id: 'izq', centro: -12 }, { id: 'der', centro: 12 }, { id: 'banda', fuera: 10 }] },
    { id: 'mixto', nombre: 'Box to box', dx: 0, dy: 0, defecto: true, texto: 'Va y viene: hace de todo un poco.',
      huecos: [{ id: 'dentro', fuera: -9 }, { id: 'banda', fuera: 9 }, { id: 'izq', centro: -13 }, { id: 'der', centro: 13 }] },
    { id: 'llegador', nombre: 'Llegador', centro: 10, dy: -11, texto: 'Pisa el área: más tiros y goles y cuenta en el contraataque, pero se cansa antes.',
      huecos: [{ id: 'izq', centro: -20 }, { id: 'medio', centro: -10, dy: -2 }, { id: 'dentro', fuera: -12 }, { id: 'banda', fuera: 8, dy: 2 }] },
  ],
  DEL: [
    { id: 'referencia', nombre: 'Referencia', dx: 0, dy: 0, defecto: true, texto: 'Fijo arriba: el que más remata y cuenta entero en el contraataque.',
      huecos: [{ id: 'izq', centro: -11 }, { id: 'der', centro: 11 }, { id: 'dentro', fuera: -9 }, { id: 'banda', fuera: 9 }] },
    { id: 'falso9', nombre: 'Falso 9', centro: -10, dy: 12, texto: 'Baja a recibir entre líneas: cuenta como un medio más en la posesión y reparte los goles con los demás.',
      huecos: [{ id: 'der', centro: 20 }, { id: 'medio', centro: 10, dy: 1 }, { id: 'dentro', fuera: -10 }] },
  ],
};
/** Rol de un hueco: «llegador:izq» → «llegador» (los huecos de un mismo rol hacen lo mismo en el partido). */
export const rolBase = (id) => String(id ?? '').split(':')[0];
/** Rol válido para un sitio (posición de la formación y su x): el pedido si existe, si no el de por defecto. */
export function rolDe(sitio, pedido) {
  const lista = (ROLES[sitio.pos] || ROLES.POR).filter((r) => !(r.lado && sitio.x === 50)); // por el centro no hay banda
  const base = rolBase(pedido);
  return (lista.find((r) => r.id === base) || lista.find((r) => r.defecto) || lista[0]).id;
}
/** Hueco válido para un sitio: el pedido si existe en ese sitio; si no, el hueco principal de su rol. */
export function zonaDe(sitio, pedido) {
  return zonasDe(sitio).some((z) => z.id === pedido) ? pedido : rolDe(sitio, pedido);
}
/**
 * Huecos (zonas de tiza) de un sitio, con su posición (x, y en %): el principal de cada rol y sus huecos de más
 * (5 dic, a petición del usuario: «más espacios para colocar a los jugadores»; mismos roles y mismos efectos).
 * lado: se abre hacia su banda; dentro: se cierra hacia el centro; centro: solo si juega por el centro, se aparta
 * a un lado (el llegador a la derecha y el falso 9 a la izquierda, para que no se pisen si coinciden).
 * Huecos de más, desde el principal: `centro` (dx, solo en el sitio del centro), `fuera` (dx hacia su banda, solo en
 * los sitios de banda; negativo = hacia dentro) y `dy`. Cada hueco lleva `rol` y `donde` («a la izquierda, más arriba»).
 */
export function zonasDe(sitio) {
  const centrado = sitio.x === 50;
  const haciaFuera = sitio.x < 50 ? -1 : 1;
  const limitar = (v) => Math.max(9, Math.min(91, v));
  const zonas = [];
  for (const r of (ROLES[sitio.pos] || ROLES.POR).filter((x) => !(x.lado && centrado))) {
    const dx = r.lado ? haciaFuera * r.dx : r.dentro ? (centrado ? 0 : -haciaFuera * r.dentro) : r.centro ? (centrado ? r.centro : 0) : (r.dx || 0);
    const principal = { ...r, rol: r.id, x: limitar(sitio.x + dx), y: limitar(sitio.y + r.dy) };
    const huecos = (r.huecos || []).map((hu) => {
      const hx = centrado ? hu.centro : (hu.fuera != null ? haciaFuera * hu.fuera : undefined);
      if (hx === undefined && !(hu.centro == null && hu.fuera == null)) return null; // ese hueco no es para este sitio
      return { ...r, id: `${r.id}:${hu.id}`, rol: r.id, defecto: false, x: limitar(principal.x + (hx || 0)), y: limitar(principal.y + (hu.dy || 0)) };
    }).filter(Boolean);
    // Dónde queda cada hueco (solo si su rol tiene varios): en el sitio del centro, por qué lado; en los de banda,
    // por dentro o pegado a la banda respecto al principal; y más arriba o más atrás
    const donde = (z) => {
      if (!huecos.length) return null;
      const partes = [];
      if (centrado) partes.push(z.x < 46 ? 'por la izquierda' : z.x > 54 ? 'por la derecha' : 'por el centro');
      else if (Math.abs(z.x - principal.x) >= 4) partes.push((z.x - principal.x) * haciaFuera > 0 ? 'pegado a la banda' : 'por dentro');
      if (z.y - principal.y <= -4) partes.push('más arriba');
      else if (z.y - principal.y >= 4) partes.push('más atrás');
      return partes.join(', ') || null;
    };
    for (const z of [principal, ...huecos]) zonas.push({ ...z, donde: donde(z) });
  }
  return zonas;
}
/** Lista de huecos limpia para una formación: un id por sitio (los que no valen, al principal de su rol o al de por defecto). */
export const rolesLimpios = (formacion, roles = []) => (FORMACIONES[formacion] || FORMACIONES[FORMACION_INICIAL]).map((s, i) => zonaDe(s, roles?.[i]));

/**
 * Calcula el equipo: casillas con su cromo (o canterano), vínculos de química y puntuación.
 * alineacion = [futbolistaId | null] en el orden de FORMACIONES[formacion].
 * opciones (mánager): { habilidades, capitan, forma(futbolistaId) → −4…+4, roles: [rol por sitio] }.
 */
export function calcularEquipo(catalogo, cromosSemana, formacion, alineacion = [], opciones = {}) {
  const sitios = FORMACIONES[formacion] || FORMACIONES[FORMACION_INICIAL];
  const mejor = mejoresCromos(cromosSemana);
  const hab = opciones.habilidades || {};
  const formaDe = opciones.forma || (() => 0);
  const veteranos = opciones.veteranos || new Set();
  const usados = new Set();
  let nVeteranos = 0;
  const roles = rolesLimpios(formacion, opciones.roles);
  const casillas = sitios.map((s0, i) => {
    // El rol mueve la ficha a su zona (x, y) dentro de la línea
    const zona = zonasDe(s0).find((z) => z.id === roles[i]) || s0;
    // rol = el del partido; zona = el hueco exacto de la pizarra (5 dic: varios huecos por rol)
    const s = { ...s0, x: zona.x, y: zona.y, rol: rolBase(roles[i]), zona: roles[i], base: { x: s0.x, y: s0.y } };
    const id = alineacion[i];
    const veterano = veteranos.has(id);
    if (id && mejor[id] && !usados.has(id) && catalogo.futbolistas[id] && (!veterano || nVeteranos < maxVeteranosDe(veteranos))) {
      usados.add(id);
      if (veterano) nVeteranos += 1;
      const vista = cromoVista(catalogo, mejor[id]);
      const fuera = vista.pos !== s.pos;
      const forma = formaDe(id);
      // Fuera de su sitio (5 dic): la media del puesto con sus atributos, menos lo que le cuesta y con la ayuda de la táctica
      const adaptado = fuera ? mediaFuera({ atributos: vista.atributos, media: vista.atributos.media, pos: vista.pos, sitio: s.pos, rol: rolBase(roles[i]), tactica: opciones.tactica, especiales: vista.especiales, puestos: vista.puestos }) : null;
      const base = fuera ? adaptado.media : vista.atributos.media;
      return { ...s, indice: i, cromo: vista, fueraDePosicion: fuera && !adaptado.domina, ...(fuera ? { fuera: adaptado } : {}), forma, media: mediaConForma(base, forma), ...(veterano ? { veterano: true, quedan: veteranos.usos?.[id]?.quedan ?? null } : {}) };
    }
    return { ...s, indice: i, cromo: null, canterano: true, forma: 0, media: MEDIA_CANTERANO + 2 * (hab.cantera || 0) };
  });
  const capitan = casillas.find((c) => c.cromo && c.cromo.jugador === opciones.capitan) || null;
  if (capitan) capitan.capitan = true;
  // Todas las parejas con vínculo; luego cada jugador aporta un vínculo: se eligen de más fuerte a más débil
  // sin cerrar círculos (árbol de máximo peso, algoritmo de Kruskal). Así la química no depende del sitio en que
  // pongas a cada uno (4 dic: antes, con vínculos empatados, el orden de las casillas cambiaba el total) y siempre
  // es la mejor posible con esos jugadores.
  const posibles = [];
  const conCromo = casillas.filter((c) => c.cromo);
  for (let i = 0; i < conCromo.length; i += 1) {
    for (let j = i + 1; j < conCromo.length; j += 1) {
      const v = vinculo(catalogo.futbolistas[conCromo[i].cromo.jugador], catalogo.futbolistas[conCromo[j].cromo.jugador]);
      if (v) posibles.push({ ...v, a: conCromo[i].indice, b: conCromo[j].indice, nombreA: conCromo[i].cromo.nombre, nombreB: conCromo[j].cromo.nombre,
        clubNombre: v.club ? catalogo.clubes[v.club]?.nombre || v.club : null });
    }
  }
  posibles.sort((x, y) => y.puntos - x.puntos);
  const grupo = new Map();
  const raiz = (x) => { let r = x; while (grupo.has(r) && grupo.get(r) !== r) r = grupo.get(r); return r; };
  const vinculos = [];
  for (const v of posibles) {
    const ra = raiz(v.a); const rb = raiz(v.b);
    if (ra === rb) continue; // ya están unidos por otros vínculos: este cerraría un círculo
    grupo.set(ra, rb); grupo.set(v.a, rb); grupo.set(v.b, rb);
    vinculos.push(v);
  }
  // Las demás relaciones no cuentan como vínculo (cerrarían un círculo). Desde el 4 dic, las de compañeros de
  // verdad (mismo club en los mismos años) suman PUNTOS_REFUERZO (+1): «se conocen de sobra» (p. ej. Henry,
  // Ronaldinho e Iniesta en el Barça: cuentan dos lados del triángulo como vínculo y el tercero +2). Las de
  // selección o de club en otra época que quedan fuera siguen sin sumar (son muchas y dispararían la química).
  const relaciones = posibles.filter((v) => !vinculos.includes(v))
    .map((v) => (v.tipo === 'fuerte' ? { ...v, refuerzo: PUNTOS_REFUERZO } : v));
  const refuerzo = relaciones.reduce((s, v) => s + (v.refuerzo || 0), 0);
  const penalizacion = casillas.filter((c) => c.fueraDePosicion).length;
  const quimicaBase = vinculos.reduce((s, v) => s + v.puntos, 0) + refuerzo;
  // Liderazgo: el capitán une al vestuario. Suma química por cada compañero con el que tiene relación
  // (cuenten o no en los vínculos): +1 por cada una (misma época en un club, misma selección o mismo club en otra época).
  const liderazgo = capitan ? liderazgoDe(posibles, capitan.indice) : 0;
  const quimica = Math.round((quimicaBase + liderazgo) * (1 + QUIMICA_MISTER * (hab.quimica || 0))) - penalizacion;
  const aporte = aporteQuimica(quimica) + puntuacionMaestria(hab); // la maestría en Coordinación suma aparte
  const media = Math.round(casillas.reduce((s, c) => s + c.media, 0) / casillas.length);
  // Banquillo: el elegido o, si no se ha elegido (suplentes sin guardar), el automático
  const titulares = casillas.map((c) => c.cromo?.jugador || null);
  const auto = !Array.isArray(opciones.suplentes);
  const pedidos = auto ? banquilloAutomatico(catalogo, cromosSemana, titulares, opciones) : completarBanquillo(catalogo, cromosSemana, titulares, opciones.suplentes, opciones);
  const banca = calcularBanquillo(catalogo, cromosSemana, titulares, pedidos, opciones);
  // Los sitios sin cromo los ocupan canteranos (28 dic): nadie va al partido sin reservas
  const chavales = canteranosBanca(banca, hab.cantera, pedidos.map(posCantera).filter(Boolean));
  const chavalDe = (id) => chavales.splice(Math.max(0, chavales.findIndex((c) => (posCantera(id) ? c.elegido && c.pos === posCantera(id) : !c.elegido))), 1)[0];
  const banquillo = banca.map((b, i) => b || { indice: i, cromo: null, forma: 0, ...chavalDe(pedidos[i]) });
  return {
    formacion, roles, casillas, vinculos, relaciones, refuerzo, quimica, liderazgo, media, aporte, puntuacion: media + aporte, banquillo, banquilloAuto: auto,
    canteranos: casillas.filter((c) => !c.cromo).length, capitan: capitan ? capitan.cromo.jugador : null,
    veteranos: nVeteranos, maxVeteranos: maxVeteranosDe(veteranos),
  };
}

// ── Banquillo (3 dic) ──
// Cuatro suplentes de la plantilla de la semana (dos hasta el 20 dic y tres hasta el 30; a petición del usuario, para que
// haya uno por posición, porque los cambios son hombre por hombre; siguen siendo tres cambios por partido; los veteranos cuentan para el máximo de MAX_VETERANOS junto con los titulares). No suman media ni química: entran solos en el partido si un titular baja de rendimiento
// y el suplente rinde más (simularPartido), o antes de empezar si un titular está sancionado.
export const MAX_SUPLENTES = 4;
// Lo que busca el banquillo automático en cada sitio, por orden: un defensa, un medio, un delantero y un portero (si no
// hay, el mejor que quede). El portero, el último: casi nunca se cambia.
const POSICIONES_BANQUILLO = ['DEF', 'MC', 'DEL', 'POR'];
// Un sitio del banquillo guardado puede ser un cromo (su id), un canterano de una posición elegida («cantera:DEF», 30 dic,
// a petición del usuario) o null (canterano de la posición que falte). Leer y escribir siempre con estas dos funciones.
/** Posición del canterano elegido en ese sitio, o null si no es uno. */
export const posCantera = (id) => (typeof id === 'string' && id.startsWith('cantera:') && POSICIONES_BANQUILLO.includes(id.slice(8)) ? id.slice(8) : null);
/** Lo que se guarda de un sitio de `equipo.banquillo`. */
export const idSuplente = (b) => b?.cromo?.jugador || (b?.elegido ? `cantera:${b.pos}` : null);
const LINEAS_BANQUILLO = POSICIONES_BANQUILLO.map((l) => (pos) => pos === l);

/** Banquillo a partir de los ids pedidos: [{ indice, cromo, pos, media, forma, veterano } | null] × MAX_SUPLENTES. */
export function calcularBanquillo(catalogo, cromosSemana, alineacion = [], suplentes = [], opciones = {}) {
  const mejor = mejoresCromos(cromosSemana);
  const formaDe = opciones.forma || (() => 0);
  const veteranos = opciones.veteranos || new Set();
  const usados = new Set(alineacion.filter(Boolean));
  let nVeteranos = alineacion.filter((id) => id && veteranos.has(id)).length;
  const out = [];
  for (let i = 0; i < MAX_SUPLENTES; i += 1) {
    const id = suplentes[i];
    const veterano = veteranos.has(id);
    if (id && mejor[id] && catalogo.futbolistas[id] && !usados.has(id) && (!veterano || nVeteranos < maxVeteranosDe(veteranos))) {
      usados.add(id);
      if (veterano) nVeteranos += 1;
      const vista = cromoVista(catalogo, mejor[id]);
      const forma = formaDe(id);
      out.push({ indice: i, cromo: vista, pos: vista.pos, forma, media: mediaConForma(vista.atributos.media, forma), ...(veterano ? { veterano: true, quedan: veteranos.usos?.[id]?.quedan ?? null } : {}) });
    } else out.push(null);
  }
  return out;
}

/** Banquillo automático (si no se ha elegido): el mejor defensa, medio, delantero y portero que sobren
 * (si falta alguno de esa línea, el mejor que quede). `lineas` = qué buscar en cada sitio (por defecto, las cuatro). */
export function banquilloAutomatico(catalogo, cromosSemana, alineacion = [], opciones = {}, lineas = LINEAS_BANQUILLO) {
  const mejor = mejoresCromos(cromosSemana);
  const formaDe = opciones.forma || (() => 0);
  const veteranos = opciones.veteranos || new Set();
  const usados = new Set(alineacion.filter(Boolean));
  let nVeteranos = alineacion.filter((id) => id && veteranos.has(id)).length;
  const libres = Object.values(mejor).map((c) => {
    const f = catalogo.futbolistas[c.jugador];
    return f && !usados.has(f.id) ? { id: f.id, pos: POS_CORTA[f.posicion], media: atributosCromo(f, c).media + formaDe(f.id), veterano: veteranos.has(f.id) } : null;
  }).filter(Boolean).sort((a, b) => b.media - a.media || Number(a.veterano) - Number(b.veterano));
  const vale = (d) => !usados.has(d.id) && (!d.veterano || nVeteranos < maxVeteranosDe(veteranos));
  const coger = (filtro) => {
    const x = libres.find((d) => vale(d) && filtro(d));
    if (!x) return null;
    usados.add(x.id); if (x.veterano) nVeteranos += 1;
    return x.id;
  };
  // Primero uno de cada posición y luego se rellena lo que falte: un sitio sin nadie de los suyos no se lleva al de otro
  const out = lineas.map((linea) => coger((d) => linea(d.pos)));
  return out.map((id) => id || coger(() => true));
}

/** Banquillo guardado con menos sitios de los que hay ahora (los de 2, de antes del 20 dic, y los de 3, de antes del 30, también en las favoritas):
 * los sitios que faltan (no los que se dejaron vacíos a propósito, que van como null) se rellenan como el automático,
 * buscando primero las líneas que aún no están en el banquillo. */
export function completarBanquillo(catalogo, cromosSemana, alineacion = [], suplentes = [], opciones = {}) {
  const pedidos = suplentes.slice(0, MAX_SUPLENTES);
  if (pedidos.length >= MAX_SUPLENTES) return pedidos;
  const pos = (id) => posCantera(id) || POS_CORTA[catalogo.futbolistas[id]?.posicion];
  const hay = pedidos.filter(Boolean).map(pos);
  const faltan = LINEAS_BANQUILLO.filter((linea) => !hay.some((p) => p && linea(p)));
  while (faltan.length < MAX_SUPLENTES - pedidos.length) faltan.push(() => true);
  const extra = banquilloAutomatico(catalogo, cromosSemana, [...alineacion, ...pedidos.filter(Boolean)], opciones, faltan.slice(0, MAX_SUPLENTES - pedidos.length));
  return [...pedidos, ...extra];
}

/**
 * Canteranos para los sitios libres del banquillo (28 dic, a petición del usuario). `banca` = los suplentes que hay
 * ({ pos } | null). Primero los de las posiciones que ha elegido el jugador (`elegidas`); el resto, uno por línea,
 * empezando por las que no cubre nadie (defensa, medio, delantero y portero).
 */
export function canteranosBanca(banca = [], cantera = 0, elegidas = []) {
  const hay = banca.filter(Boolean);
  const lineas = POSICIONES_BANQUILLO;
  const faltan = [...elegidas, ...lineas.filter((l) => !elegidas.includes(l) && !hay.some((s) => s.pos === l))];
  return Array.from({ length: Math.max(0, MAX_SUPLENTES - hay.length) }, (_, i) => (
    { nombre: CANTERANOS_BANCA[i], canterano: true, pos: faltan[i] || lineas[i], media: MEDIA_CANTERANO + 2 * (cantera || 0), ...(i < elegidas.length ? { elegido: true } : {}) }));
}

/** Cromos que se pueden sentar en el sitio `indice` del banquillo: los que no son titulares, de cualquier posición. */
export function candidatosBanquillo(catalogo, cromosSemana, alineacion, suplentes, indice, opciones = {}) {
  const mejor = mejoresCromos(cromosSemana);
  const formaDe = opciones.forma || (() => 0);
  const veteranos = opciones.veteranos || new Set();
  const titulares = new Set(alineacion.filter(Boolean));
  const otrosVeteranos = [...alineacion, ...suplentes.filter((id, i) => i !== indice)].filter((id) => id && veteranos.has(id)).length;
  return Object.values(mejor).filter((c) => catalogo.futbolistas[c.jugador] && !titulares.has(c.jugador)).map((c) => {
    const vista = cromoVista(catalogo, c);
    const veterano = veteranos.has(c.jugador);
    const otroSitio = suplentes.findIndex((id, i) => i !== indice && id === c.jugador);
    return {
      cromo: vista, forma: formaDe(c.jugador), media: mediaConForma(vista.atributos.media, formaDe(c.jugador)), ...pasadoDe(catalogo, c.jugador), veterano, quedan: veterano ? veteranos.usos?.[c.jugador]?.quedan ?? null : null,
      esteSitio: suplentes[indice] === c.jugador, enBanquillo: otroSitio >= 0,
      bloqueado: veterano && suplentes[indice] !== c.jugador && otroSitio < 0 && otrosVeteranos >= maxVeteranosDe(veteranos),
    };
  }).sort((a, b) => Number(b.esteSitio) - Number(a.esteSitio) || Number(a.enBanquillo) - Number(b.enBanquillo)
    || Number(a.bloqueado) - Number(b.bloqueado) || b.media - a.media);
}

/** Alineación automática: el mejor cromo disponible para cada sitio, primero en su posición. */
export function alinearAutomatico(catalogo, cromosSemana, formacion, opciones = {}) {
  const sitios = FORMACIONES[formacion] || FORMACIONES[FORMACION_INICIAL];
  const mejor = mejoresCromos(cromosSemana);
  const formaDe = opciones.forma || (() => 0);
  const canterano = MEDIA_CANTERANO + 2 * (opciones.habilidades?.cantera || 0);
  const veteranos = opciones.veteranos || new Set();
  const disponibles = Object.values(mejor).map((c) => {
    const f = catalogo.futbolistas[c.jugador];
    if (!f) return null;
    const atributos = atributosCromo(f, c);
    return { id: f.id, pos: POS_CORTA[f.posicion], atributos, mediaBase: atributos.media, media: atributos.media + formaDe(f.id), veterano: veteranos.has(f.id) };
  }).filter(Boolean).sort((a, b) => b.media - a.media || Number(a.veterano) - Number(b.veterano));
  const usados = new Set();
  let nVeteranos = 0;
  const vale = (d) => !usados.has(d.id) && (!d.veterano || nVeteranos < maxVeteranosDe(veteranos));
  const usar = (d) => { usados.add(d.id); if (d.veterano) nVeteranos += 1; return d.id; };
  // Primero los de la semana en su posición; después, los veteranos (como mucho MAX_VETERANOS) donde aún haya hueco.
  const alineacion = sitios.map((s) => {
    const x = disponibles.find((d) => !d.veterano && vale(d) && d.pos === s.pos);
    return x ? usar(x) : null;
  });
  alineacion.forEach((v, i) => {
    if (v) return;
    const x = disponibles.find((d) => vale(d) && d.pos === sitios[i].pos);
    if (x) alineacion[i] = usar(x);
  });
  // Huecos libres: se rellenan con lo que quede aunque juegue fuera de su posición si mejora al canterano
  // (con la media que tendría en ese sitio, rol y táctica: mediaFuera).
  const roles = rolesLimpios(formacion, opciones.roles);
  alineacion.forEach((v, i) => {
    if (v) return;
    const enSitio = (d) => mediaFuera({ atributos: d.atributos, media: d.mediaBase, pos: d.pos, sitio: sitios[i].pos, rol: rolBase(roles[i]), tactica: opciones.tactica, especiales: catalogo.futbolistas[d.id]?.especiales, puestos: catalogo.futbolistas[d.id]?.puestos }).media + formaDe(d.id);
    const x = disponibles.filter(vale).map((d) => ({ d, m: enSitio(d) })).filter((o) => o.m > canterano).sort((a, b) => b.m - a.m)[0];
    if (x) alineacion[i] = usar(x.d);
  });
  return alineacion;
}

/**
 * Lo que necesitan los filtros de «Elegir jugador» (24 dic): su selección y todos sus clubes (también los de cesión,
 * que cuentan para la química). Solo de cromos que el jugador ya tiene, así que no adelanta ningún reto.
 */
function pasadoDe(catalogo, id) {
  const f = catalogo.futbolistas[id];
  const pais = f.seleccion?.pais || null;
  return {
    pais: pais ? { nombre: pais, bandera: f.nacionalidad?.pais === pais ? f.nacionalidad.bandera || null : null } : null,
    clubes: [...new Set((f.trayectoria || []).map((t) => t.club))].map((club) => ({ id: club, escudo: escudoDe(catalogo, club) })),
  };
}

/**
 * Con quién del equipo coincide el de la casilla `indice`: primero lo que suma química y, dentro, lo más fuerte.
 * suma = puntos que esa pareja aporta de verdad (0 si ya están unidos por otros y no son compañeros).
 */
function coincidenciasDe(equipo, indice) {
  return [...equipo.vinculos.map((v) => ({ ...v, suma: v.puntos })), ...equipo.relaciones.map((v) => ({ ...v, suma: v.refuerzo || 0 }))]
    .filter((v) => v.a === indice || v.b === indice)
    .map((v) => ({
      jugador: equipo.casillas[v.a === indice ? v.b : v.a].cromo.jugador, nombre: v.a === indice ? v.nombreB : v.nombreA,
      tipo: v.tipo, puntos: v.puntos, suma: v.suma, club: v.clubNombre, pais: v.pais || null, desde: v.desde || null, hasta: v.hasta || null,
    }))
    .sort((x, y) => y.suma - x.suma || y.puntos - x.puntos);
}

/**
 * El rol que hay que poner en ese sitio para que juegue en el puesto que domina (30 dic: Valverde en la defensa, de
 * «Lateral que sube»); null si no hace falta cambiarlo o ahí no domina ninguno.
 */
export function rolPolivalente(puestos, sitio, rolActual) {
  if (!puestos?.length || dominaPuesto(puestos, sitio.pos, rolBase(rolActual))) return null;
  return zonasDe(sitio).find((z) => z.id === z.rol && dominaPuesto(puestos, sitio.pos, z.rol))?.rol || null;
}

/**
 * Qué cambia en un once ya puesto si entra cada futbolista de `cromos` (31 dic, mercado: lo que ganaría tu equipo con un fichaje).
 * Prueba su puesto y los que domina, quitando a quien lo ocupa, y se queda con el sitio en el que más sube (o menos baja)
 * el equipo. `media` y `quimica` = lo que cambian el puesto y el equipo; `mejora` = si la puntuación sube, sin redondear.
 */
export function encajesEnOnce(catalogo, cromosSemana, formacion, alineacion, cromos, opciones = {}) {
  const sitios = FORMACIONES[formacion] || FORMACIONES[FORMACION_INICIAL];
  const roles = rolesLimpios(formacion, opciones.roles);
  const todos = [...cromosSemana, ...cromos]; const op = { ...opciones, suplentes: [] };
  const base = calcularEquipo(catalogo, todos, formacion, alineacion, op);
  const exacta = (e) => e.casillas.reduce((n, c) => n + c.media, 0) / e.casillas.length + e.aporte;
  const antes = exacta(base); const out = {};
  for (const c of cromos) {
    const f = cromoVista(catalogo, c);
    let mejor = null;
    sitios.forEach((sitio, i) => {
      const rol = f.pos === sitio.pos ? null : rolPolivalente(f.puestos, sitio, roles[i]);
      if (f.pos !== sitio.pos && !rol && !dominaPuesto(f.puestos, sitio.pos, rolBase(roles[i]))) return;
      const r = calcularEquipo(catalogo, todos, formacion, alineacion.map((x, k) => (k === i ? c.jugador : x)), rol ? { ...op, roles: roles.map((x, k) => (k === i ? rol : x)) } : op);
      const sube = exacta(r) - antes;
      if (mejor && sube <= mejor.sube) return;
      mejor = { sube, mejora: sube > 0.001, quimica: r.quimica - base.quimica, quimicaTotal: r.quimica, media: r.casillas[i].media - base.casillas[i].media, por: base.casillas[i].cromo?.nombre || null,
        con: coincidenciasDe(r, i).filter((x) => x.suma > 0).map((x) => x.nombre) };
    });
    if (mejor) out[c.jugador] = mejor;
  }
  return out;
}

/** Jugadores de la semana para elegir en un sitio, con la química que aportarían. */
export function candidatos(catalogo, cromosSemana, formacion, alineacion, indice, opciones = {}) {
  const sitios = FORMACIONES[formacion] || FORMACIONES[FORMACION_INICIAL];
  const mejor = mejoresCromos(cromosSemana);
  const veteranos = opciones.veteranos || new Set();
  const base = calcularEquipo(catalogo, cromosSemana, formacion, alineacion, opciones);
  const rolesAhora = rolesLimpios(formacion, opciones.roles);
  // Veteranos ya alineados en otros sitios (el de este sitio se iría al cambiarlo).
  const otrosVeteranos = alineacion.filter((id, i) => i !== indice && id && veteranos.has(id)).length;
  return Object.values(mejor).filter((c) => catalogo.futbolistas[c.jugador]).map((c) => {
    const prueba = [...alineacion];
    const antes = prueba.indexOf(c.jugador);
    if (antes >= 0) prueba[antes] = prueba[indice];
    prueba[indice] = c.jugador;
    const vista = cromoVista(catalogo, c);
    const rol = vista.pos === sitios[indice].pos ? null : rolPolivalente(vista.puestos, sitios[indice], rolesAhora[indice]);
    const r = calcularEquipo(catalogo, cromosSemana, formacion, prueba, rol ? { ...opciones, roles: rolesAhora.map((x, i) => (i === indice ? rol : x)) } : opciones);
    const veterano = veteranos.has(c.jugador);
    return {
      cromo: vista, forma: (opciones.forma || (() => 0))(c.jugador), enSuPosicion: !r.casillas[indice].cromo || r.casillas[indice].cromo.jugador !== c.jugador ? vista.pos === sitios[indice].pos : !r.casillas[indice].fueraDePosicion, rol, quimica: r.quimica - base.quimica,
      mediaAqui: r.casillas[indice].media, fuera: r.casillas[indice].fuera || null, mejoraCanterano: r.casillas[indice].media > MEDIA_CANTERANO + 2 * (opciones.habilidades?.cantera || 0),
      alineado: antes >= 0, enSitio: antes >= 0 ? sitios[antes].pos : null, esteSitio: antes === indice,
      media: r.media, quimicaTotal: r.quimica, puntuacion: r.puntuacion, coincide: coincidenciasDe(r, indice), ...pasadoDe(catalogo, c.jugador), veterano, quedan: veterano ? veteranos.usos?.[c.jugador]?.quedan ?? null : null, bloqueado: veterano && antes < 0 && otrosVeteranos >= maxVeteranosDe(veteranos),
    };
  // Primero el que ya ocupa este sitio, luego los libres y al final los que ya juegan en otro sitio (se intercambiarían).
  }).sort((a, b) => Number(b.esteSitio) - Number(a.esteSitio) || Number(a.alineado) - Number(b.alineado) || Number(a.bloqueado) - Number(b.bloqueado)
    || Number(b.enSuPosicion) - Number(a.enSuPosicion) || b.puntuacion - a.puntuacion);
}

/**
 * Sobre que «rellena huecos»: elige el futbolista del sobre de regalo con el triple de probabilidad si es
 * portero y esa semana no hay ninguno, o defensa y hay menos de 3 (la misma regla que futrack.responder).
 * candidatos = [futbolistaId], posicionDe(id) → 'Portero' | 'Defensa' | …, deSemana = cromos de la semana.
 */
export const PESO_HUECO = 3;

/**
 * Sobres de regalo por nivel (3 dic, tarde): cuanto más difícil, más cromos. Fácil, solo el cromo del reto;
 * Normal, un sobre; Difícil, un sobre de plata para arriba; Leyenda, dos sobres de plata para arriba. Así jugar
 * Fácil todos los días (donde abundan los cracks) no es lo que más conviene. Misma regla en futrack.responder.
 */
export const SOBRES_POR_NIVEL = { facil: 0, normal: 1, dificil: 1, leyenda: 2 };

// Leyenda más difícil (4 dic, para los retos desde el 5 dic; en el servidor, migración 026): las pistas de texto
// llegan desde el 4.º fallo (cada fallo antes solo destapa el siguiente escudo) y los sobres dependen del intento
// del acierto: 1-2 → 2, 3-6 → 1 (5-6 → ninguno hasta el 12 dic, migración 055).
export const LEYENDA_DURA_DESDE = '2026-12-05';
// 12 dic (a petición del usuario): acertar tarde en Leyenda asegura al menos un sobre (antes, ninguno en el 5.º o 6.º)
export const SOBRES_LEYENDA_POR_INTENTO = [2, 2, 1, 1, 1, 1];
export const leyendaDura = (nivel, fecha) => nivel === 'leyenda' && fecha >= LEYENDA_DURA_DESDE;
/** Sobres de regalo de un acierto según nivel, fecha del reto e intento del acierto (1-6). */
export const sobresDe = (nivel, fecha, intentos) => (leyendaDura(nivel, fecha) ? SOBRES_LEYENDA_POR_INTENTO[Math.max(0, Math.min(5, intentos - 1))] : (SOBRES_POR_NIVEL[nivel] || 0));
/** Fallo con el que se abre la primera pista de texto (1 normalmente; 4 en Leyenda desde el 5 dic). */
export const pistasDesdeDe = (nivel, fecha) => (leyendaDura(nivel, fecha) ? 4 : 1);
/** Pistas de texto abiertas tras `fallos`. En Leyenda, los fallos que solo destapan escudos son como mucho
 *  total − 1: si ya no quedan escudos, cada fallo abre una pista (13 dic; en el servidor, migración 060). */
export const pistasAbiertas = (nivel, fecha, fallos, totalClubes) => {
  const gastados = Math.min(pistasDesdeDe(nivel, fecha) - 1, nivel === 'leyenda' ? Math.max(0, totalClubes - 1) : 0);
  return Math.max(0, Math.min(5, fallos - gastados));
};

/** Probabilidad de la calidad del futbolista del sobre según el nivel (misma tabla en futrack._elegir_sobre). */
export const SOBRE_POR_NIVEL = {
  facil: { bronce: 50, plata: 35, oro: 13, leyenda: 2 },
  normal: { bronce: 40, plata: 37, oro: 19, leyenda: 4 },
  dificil: { plata: 52, oro: 38, leyenda: 10 },
  leyenda: { plata: 40, oro: 44, leyenda: 16 },
};

/**
 * Futbolista del sobre: primero la calidad (según el nivel; solo entre las que hay en la bolsa) y dentro, rellenando
 * huecos. Si en la bolsa no hay ninguna de las calidades del nivel (al principio del calendario), vale cualquiera.
 */
// 5 dic: los futbolistas que ya tienes pesan ×PESO_REPETIDO (como `futrack._elegir_sobre`, migración 035)
export const PESO_REPETIDO = 0.2;
export function elegirSobre(candidatos, { nivel, rarezaDe, posicionDe, deSemana, tiene = null, azar = Math.random }) {
  if (!candidatos.length) return null;
  const tabla = SOBRE_POR_NIVEL[nivel] || SOBRE_POR_NIVEL.facil;
  const porRareza = {};
  for (const id of candidatos) (porRareza[rarezaDe(id)] ||= []).push(id);
  const hay = Object.keys(tabla).filter((r) => porRareza[r]?.length);
  if (!hay.length) return sobreRellenaHuecos(candidatos, posicionDe, deSemana, azar, tiene);
  const total = hay.reduce((t, r) => t + tabla[r], 0);
  let x = azar() * total;
  const r = hay.find((k) => (x -= tabla[k]) < 0) || hay[hay.length - 1];
  return sobreRellenaHuecos(porRareza[r], posicionDe, deSemana, azar, tiene);
}

export function sobreRellenaHuecos(candidatos, posicionDe, deSemana, azar = Math.random, tiene = null) {
  if (!candidatos.length) return null;
  const distintos = (pos) => new Set(deSemana.filter((c) => posicionDe(c.jugador) === pos).map((c) => c.jugador)).size;
  const faltaPortero = distintos('Portero') === 0;
  const faltanDefensas = distintos('Defensa') < 3;
  const peso = (id) => ((posicionDe(id) === 'Portero' && faltaPortero) || (posicionDe(id) === 'Defensa' && faltanDefensas) ? PESO_HUECO : 1)
    * (tiene?.has(id) ? PESO_REPETIDO : 1);
  const total = candidatos.reduce((t, id) => t + peso(id), 0);
  let x = azar() * total;
  for (const id of candidatos) { x -= peso(id); if (x < 0) return id; }
  return candidatos[candidatos.length - 1];
}
