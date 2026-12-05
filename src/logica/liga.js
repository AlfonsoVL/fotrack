// Ligas de amigos: emparejamientos por jornada, simulación de partidos y clasificación. Puras.
// Cada domingo a las 20:00 (cierre de la semana) se juega una jornada: cada equipo contra otro de
// la liga (todos contra todos en rotación; con número impar, uno descansa). El resultado sale de una
// fórmula con algo de azar, siempre igual para la misma liga, semana y equipos (semilla fija).
// Además de la puntuación cuentan la táctica de cada uno (piedra-papel-tijera) y las habilidades
// del entrenador (ataque, defensa, contraataque).

import { mediaFuera } from './posiciones.js';
import { tactica, ventajaTactica } from './manager.js';
import { factorMoral } from './moral.js';
import { factorCondiciones, cansancioClima, lineaCondiciones, condicionesLimpias } from './condiciones.js';
import { nivelEspecial as esp, mult, TOPE_ESPECIALES } from './especiales.js';

function hash(texto) {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i += 1) { h ^= texto.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function azar(semilla) {
  let a = semilla;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function poisson(lambda, r) {
  const L = Math.exp(-lambda); let k = 0; let p = 1;
  do { k += 1; p *= r(); } while (p > L && k < 9);
  return k - 1;
}

/** Parejas de la jornada n (0, 1, 2…) con el método del círculo. miembros = [id] en orden de llegada. */
export function emparejar(miembros, n) {
  const lista = [...miembros];
  if (lista.length < 2) return { partidos: [], descansa: lista[0] || null };
  if (lista.length % 2) lista.push(null);
  const fijo = lista[0];
  const resto = lista.slice(1);
  const giro = n % resto.length;
  const rotado = [...resto.slice(resto.length - giro), ...resto.slice(0, resto.length - giro)];
  const ronda = [fijo, ...rotado];
  const partidos = [];
  let descansa = null;
  for (let i = 0; i < ronda.length / 2; i += 1) {
    const a = ronda[i]; const b = ronda[ronda.length - 1 - i];
    if (a === null || b === null) { descansa = a ?? b; continue; }
    partidos.push(n % 2 ? [b, a] : [a, b]);
  }
  return { partidos, descansa };
}

/**
 * Multiplicador de la pizarra según el encaje táctico (0-1) del equipo (3 dic):
 * ganar el cruce ×0,95-1,15 con encaje bajo (< 40 %: puede salir mal) y ×1,15-1,40 con encaje alto;
 * perderlo ×0,80-0,90; neutral ×0,95-1,05.
 */
export function factorPizarra(ventaja, encaje = 0.5) {
  const e = Math.max(0, Math.min(1, encaje));
  if (ventaja > 0) return e < 0.4 ? 0.95 + 0.5 * e : 1.15 + (0.25 * (e - 0.4)) / 0.6;
  if (ventaja < 0) return 0.8 + 0.1 * e;
  return 0.95 + 0.1 * e;
}

// Roles de la pizarra (4 dic): cuánto remata cada rol (sobre el peso de su posición), quién hace más faltas
// y quién se cansa antes. El lateral que sube deja hueco: un 2 % más de ocasiones para el rival por cada uno.
const ROL_TIRO = { referencia: 1.25, falso9: 0.7, llegador: 1.5, pivote: 0.5, lateral: 1.6 };
const ROL_FALTA = { pivote: 1.5 };
const ROL_CANSA = new Set(['llegador', 'lateral']);
const HUECO_LATERAL = 0.02;

/**
 * Tope del modo mánager (4 dic, tras revisar 60.000 partidos): todo lo del míster junto (pizarra, encaje, moral,
 * habilidades, estadio, césped y clima) no puede dar más ventaja que unos +15 de puntuación con equipos de ~100
 * (λ propia / λ del rival ≈ 1,86). Compresión suave en escala logarítmica (tanh): las ventajas pequeñas casi no
 * cambian y las grandes se acercan al tope sin pasarlo. Se conserva la media geométrica (el ritmo del partido).
 * Antes, un míster con habilidades medias, la pizarra ganada y su campo en casa ganaba como con +20 de puntuación y,
 * con todo a favor, 9 de cada 10 partidos contra un equipo igual en cromos.
 */
export const MAX_VENTAJA_MISTER = 1.86;
export function topeMister(fL, fV) {
  const tope = Math.log(MAX_VENTAJA_MISTER);
  const x = Math.log(fL / fV);
  const xc = tope * Math.tanh(x / tope);
  const g = Math.sqrt(fL * fV);
  return [g * Math.exp(xc / 2), g * Math.exp(-xc / 2)];
}

/** Multiplicador de ocasiones de un equipo frente a otro por táctica (con su encaje), moral, habilidades y, si se dan, estadio, césped y clima. */
export function factorOcasiones(e, rival, condiciones = null) {
  const h = e.habilidades || {}; const hr = rival.habilidades || {};
  const v = ventajaTactica(e.tactica, rival.tactica);
  let f = factorPizarra(v, (e.encaje ?? 50) / 100);
  f *= Math.sqrt(tactica(e.tactica).ritmo * tactica(rival.tactica).ritmo);
  f *= factorMoral(e.moral);
  f *= 1 + 0.05 * (h.ataque || 0);
  f *= 1 - 0.05 * (hr.defensa || 0);
  if (['presion', 'posesion'].includes(tactica(rival.tactica).id)) f *= 1 + 0.06 * (h.contra || 0);
  f *= factorCondiciones(tactica(e.tactica).id, condiciones);
  f *= 1 + HUECO_LATERAL * (rival.jugadores || []).filter((j) => j.rol === 'lateral').length;
  return f;
}

// Cuando el encaje es muy bajo (< 40 %), la táctica sale mal y la crónica lo cuenta.
const SALE_MAL = {
  presion: 'quiso presionar, pero las piernas no llegaban',
  posesion: 'quiso tener el balón, pero le faltó quien lo moviera',
  autobus: 'se encerró atrás, pero la defensa hacía aguas',
  contra: 'esperó para salir a la contra, pero arriba no había pólvora',
};
function lineaTactica(local, visitante) {
  if (!local.tactica && !visitante.tactica) return '';
  const tl = tactica(local.tactica); const tv = tactica(visitante.tactica);
  const v = ventajaTactica(tl.id, tv.id);
  let texto;
  if (v === 0) {
    const eq = tl.id === 'equilibrada' ? local : tv.id === 'equilibrada' ? visitante : null;
    texto = eq && tl.id !== tv.id
      ? ` ${eq.nombre} salió con un planteamiento equilibrado: sin ganar ni perder la pizarra.`
      : tl.id === tv.id
      ? ` Los dos salieron con ${tl.con} y se anularon.`
      : ` ${tl.con[0].toUpperCase()}${tl.con.slice(1)} de ${local.nombre} y ${tv.con} de ${visitante.nombre} se neutralizaron.`;
  } else {
    const [g, p] = v > 0 ? [local, visitante] : [visitante, local];
    texto = (g.encaje ?? 50) < 40
      ? ` ${g.nombre} tenía la pizarra a favor, pero ${SALE_MAL[tactica(g.tactica).id]}.`
      : ` La pizarra la ganó ${g.nombre}: ${tactica(g.tactica).con} desarmó ${tactica(p.tactica).con} de ${p.nombre}${(g.encaje ?? 50) >= 80 ? ', con un once hecho a su medida' : ''}.`;
  }
  for (const e of [local, visitante]) {
    if (e.encaje != null && e.encaje < 40 && SALE_MAL[tactica(e.tactica).id] && !(v !== 0 && e === (v > 0 ? local : visitante))) texto += ` ${e.nombre} ${SALE_MAL[tactica(e.tactica).id]}.`;
  }
  for (const e of [local, visitante]) {
    if (e.moral == null) continue;
    if (e.moral >= 80) texto += ` ${e.nombre} salió con la moral por las nubes.`;
    else if (e.moral <= 20) texto += ` ${e.nombre} llegaba con la moral por los suelos.`;
  }
  return texto;
}

// ── Partido (3 dic, versión 2) ──
// Se juega en seis tramos de 15 minutos. En cada tramo:
//  · la fuerza de cada equipo es su puntuación (media + química) más lo que han cambiado sus jugadores
//    desde el inicio (desgaste y cambios) y menos 12 por cada expulsado;
//  · se sortean goles (Poisson con la λ de antes repartida en los seis tramos), ocasiones falladas y faltas.
// Desgaste: desde el descanso cada jugador pierde de 1 a 3 puntos por tramo (uno más si llega en mala forma
// o ya tiene amarilla y se contiene). Cambios automáticos: al empezar los tramos 61-75 y 76-90 entra un suplente
// si rinde al menos 3 puntos más que el titular que peor está en un sitio que puede ocupar (el portero solo por
// otro portero; fuera de su posición resta 10). Como mucho tantos cambios como suplentes.
// Faltas: unas 1,6 por tramo y equipo (más con presión o contraataque, menos con posesión; más si va perdiendo
// al final). Quién la hace: defensas ×3, medios ×2, delanteros ×1, portero ×0,2 (los amonestados, menos).
// Intensidad = azar × 0,9 + dureza del puesto (DEF 0,08, MC 0,04) + presión 0,05 + cansancio + último tramo
// 0,05 − 0,2 si ya tiene amarilla (y la hace con menos frecuencia). ≥ 0,80 es tarjeta: «falta táctica», «entrada a
// destiempo» o «entrada dura»; de las tarjetas, un 2 % (3 % si está cansado) es roja directa por entrada temeraria,
// y la segunda amarilla también es roja. Calibrado (4.000 partidos de 80 contra 80): 2,9 goles, 3,7 amarillas,
// unas 0,15 rojas y 21 faltas por partido. El expulsado no se sustituye y se pierde la siguiente jornada de esa liga (servicio.js).

// Goles según la diferencia de puntuación (4 dic, revisado con el usuario): λ = 1,35·(ratio^EXPONENTE) (+0,15 en casa),
// como mucho lambdaMax por partido; con 3 goles de ventaja el que gana marca a ×relaja3 y con 4 o más, a ×relaja4.
export const GOLES = { exponente: 2.5, lambdaMax: 4.5, relaja3: 0.6, relaja4: 0.35, relaja5: 0.15 };
const TRAMOS = [[1, 15], [16, 30], [31, 45], [46, 60], [61, 75], [76, 90]];
const AGRESIVIDAD = { presion: 1.25, contra: 1.12, autobus: 1.05, posesion: 0.85 };
const DUREZA = { DEF: 0.08, MC: 0.04, DEL: 0, POR: 0 };
const PESO_FALTA = { DEF: 3, MC: 2, DEL: 1, POR: 0.2 };
const PESO_TIRO = { DEL: 3, MC: 1.6, DEF: 0.6, POR: 0 };
export const UMBRAL_TARJETA = 0.8;

// ── Balón parado (4 dic, decidido con el usuario) ──
// Parte de los goles esperados de cada equipo sale de jugadas a balón parado, sin cambiar el total medio:
// jugada 79 %, penaltis (0,10·λ lanzamientos: unos 0,3 por partido; se marcan del 65 al 90 % según el lanzador), faltas directas peligrosas
// (0,22·λ, entran del 5 al 15 %) y goles de córner (0,11·λ, de cabeza: defensas y delanteros sobre todo).
// El lanzador lo elige el míster (Mi equipo) o, si no, el mejor a balón parado (60 % creación + 40 % ataque).
export const BALON_PARADO = { jugada: 0.79, penaltis: 0.1, faltas: 0.22, corners: 0.11 };
const PESO_CABEZA = { DEF: 3, DEL: 2.5, MC: 1, POR: 0 };
/** Calidad a balón parado de un jugador (0-99): 60 % creación + 40 % ataque. */
export const valorBalonParado = (j) => Math.round(0.6 * (j?.atributos?.creacion ?? j?.creacion ?? j?.ataque ?? 60) + 0.4 * (j?.atributos?.ataque ?? j?.ataque ?? 60));
/** De 0 a 1: 70 o menos → 0; 95 o más → 1. */
const calidadLanzador = (j) => Math.max(0, Math.min(1, (valorBalonParado(j) - 70) / 25));
/** Lanzador automático de una lista de jugadores (sin el portero): el de más valor a balón parado. */
export function lanzadorAuto(jugadores = [], tipo = null) {
  // Habilidades especiales (5 dic): el especialista va primero (en penaltis, el de penaltis; en faltas, el de faltas;
  // sin tipo, cualquiera de los dos); un portero solo tira si es especialista
  const nivel = (j) => (tipo ? esp(j, tipo) : Math.max(esp(j, 'falta'), esp(j, 'penalti')));
  // Con tipo, el especialista tira siempre (el principal antes que el secundario); sin tipo, +30 de balón parado
  const clave = (j) => (tipo ? 1000 * nivel(j) : 30 * nivel(j) * (j.pos === 'POR' ? 2 : 1)) + valorBalonParado(j);
  return [...jugadores].filter((j) => j && !j.cantera && (j.pos !== 'POR' || nivel(j) > 0))
    .sort((a, b) => clave(b) - clave(a))[0] || null;
}

/**
 * equipo = { id, nombre, puntuacion, tactica?, encaje? (0-100), moral? (0-100), habilidades?, jugadores: [{ id?, nombre, pos, ataque, media, forma? }],
 *            suplentes?: [{ id?, nombre, pos, ataque, media, forma? }] }
 * (`pos` del jugador = el sitio que ocupa; `posNatural` = la suya, si juega fuera de su sitio).
 */
export function simularPartido(local, visitante, semilla, condiciones = null) {
  const r = azar(hash(`${semilla}|v2`));
  const ocupados = new Set();
  const minutoLibre = (desde, hasta) => {
    let m; let n = 0;
    do { m = desde + Math.floor(r() * (hasta - desde + 1)); n += 1; } while (ocupados.has(m) && n < 40);
    ocupados.add(m); return m;
  };
  // Minutos coherentes (4 dic, revisión de partidos): quien entra de suplente no hace nada antes de entrar, y la roja
  // va después de todo lo que hizo ese jugador en el tramo (sin esto, en un 15 % de los partidos salía un gol o una
  // tarjeta fuera de orden). Por lado y nombre: dos equipos pueden tener al mismo futbolista.
  const entrada = new Map(); const ultimo = new Map();
  const clave = (lado, nombre) => `${lado}|${nombre}`;
  const minutoDe = (quienes, desde, hasta, { tras = false } = {}) => {
    let lo = desde;
    for (const [lado, nombre] of quienes) {
      const k = clave(lado, nombre);
      if (entrada.has(k)) lo = Math.max(lo, entrada.get(k) + 1);
      if (tras && ultimo.has(k)) lo = Math.max(lo, ultimo.get(k) + 1);
    }
    const m = minutoLibre(Math.min(lo, hasta), hasta);
    for (const [lado, nombre] of quienes) { const k = clave(lado, nombre); ultimo.set(k, Math.max(ultimo.get(k) || 0, m)); }
    return m;
  };
  // Con 3 o más goles de ventaja, el que gana levanta el pie (4 dic): cada gol más solo entra con probabilidad
  // relaja3 / relaja4 / relaja5 (goleadas sí, marcadores de 10-0 no). Se mira antes de cada gol, no por tramo.
  const levantaPie = (t, rival) => { const v = t.goles - rival.goles; const p = v >= 5 ? GOLES.relaja5 : v >= 4 ? GOLES.relaja4 : v >= 3 ? GOLES.relaja3 : 1; return p < 1 && r() >= p; };
  const elegir = (lista, peso) => {
    const total = lista.reduce((t, j) => t + peso(j), 0);
    if (!lista.length || total <= 0) return null;
    let x = r() * total;
    return lista.find((j) => (x -= peso(j)) <= 0) || lista[lista.length - 1];
  };
  const preparar = (e, lado) => ({
    e, lado, base: Math.max(20, e.puntuacion || 60),
    campo: (e.jugadores || []).map((j) => ({ ...j, sitio: j.pos, valor: j.media || 60, inicial: j.media || 60, amarillas: 0, desgaste: 0 })),
    banquillo: (e.suplentes || []).filter(Boolean).map((j) => ({ ...j })),
    expulsados: 0, cambios: 0, faltas: 0, tarjetas: 0, fallos: 0, paradas: 0, goles: 0,
  });
  const L = preparar(local, 'local');
  const V = preparar(visitante, 'visitante');
  const enJuego = (t) => t.campo.filter((j) => !j.expulsado);
  const fuerza = (t) => {
    const n = Math.max(1, t.campo.length);
    return Math.max(20, t.base + t.campo.reduce((s, j) => s + (j.expulsado ? 0 : j.valor - j.inicial), 0) / n - 12 * t.expulsados);
  };
  const porteroDe = (t) => enJuego(t).find((j) => j.sitio === 'POR')?.nombre || 'el portero';
  const hechos = [];
  const goles = [];
  const [fL, fV] = topeMister(factorOcasiones(local, visitante, condiciones), factorOcasiones(visitante, local, condiciones));
  const calor = cansancioClima(condiciones); // con calor, un punto más de desgaste por tramo

  // Suplente fuera de su sitio (5 dic): la media que tendría en ese puesto con sus atributos (logica/posiciones.js);
  // las fichas viejas sin atributos, −10 como antes
  const valorEnSitio = (s, sitio, rol = null, tactica = null) => (s.pos === sitio ? s.media
    : s.atributos ? mediaFuera({ atributos: s.atributos, media: s.media, pos: s.pos, sitio, rol, tactica }).media : s.media - 10);
  function cambiar(t, desde, hasta) {
    while (t.cambios < (t.e.suplentes || []).filter(Boolean).length && t.banquillo.length) {
      let mejor = null;
      for (const tit of enJuego(t)) {
        for (const s of t.banquillo) {
          if ((tit.sitio === 'POR') !== (s.pos === 'POR')) continue;
          const gana = valorEnSitio(s, tit.sitio, tit.rol, t.e.tactica) - tit.valor;
          if (gana >= 3 && (!mejor || gana > mejor.gana)) mejor = { tit, s, gana };
        }
      }
      if (!mejor) return;
      const { tit, s } = mejor;
      const i = t.campo.indexOf(tit);
      const nuevo = { ...s, sitio: tit.sitio, rol: tit.rol, zona: tit.zona, valor: valorEnSitio(s, tit.sitio, tit.rol, t.e.tactica), inicial: tit.inicial, amarillas: 0, desgaste: 0, entro: true };
      t.campo[i] = nuevo;
      t.banquillo.splice(t.banquillo.indexOf(s), 1);
      t.cambios += 1;
      const minutoCambio = minutoLibre(desde, hasta);
      entrada.set(clave(t.lado, s.nombre), minutoCambio);
      hechos.push({ minuto: minutoCambio, equipo: t.lado, tipo: 'cambio', entra: s.nombre, sale: tit.nombre, id: s.id || null, saleId: tit.id || null,
        motivo: tit.amarillas ? 'amonestado y cansado' : tit.forma < 0 ? 'sin chispa' : 'cansado' });
    }
  }
  function falta(t, rival, tramo, desde, hasta) {
    const lista = enJuego(t);
    const autor = elegir(lista, (j) => (PESO_FALTA[j.sitio] || 1) * (ROL_FALTA[j.rol] || 1) * (j.amarillas ? 0.4 : 1) * (1 + j.desgaste / 12) * mult(-0.6, esp(j, 'limpio')));
    if (!autor) return;
    t.faltas += 1;
    const cansado = autor.desgaste >= 5 ? 0.06 : 0;
    const intensidad = r() * 0.9 + (DUREZA[autor.sitio] || 0) + (tactica(t.e.tactica).id === 'presion' ? 0.05 : 0)
      + cansado + (tramo === 5 ? 0.05 : 0) - (autor.amarillas ? 0.2 : 0) - 0.15 * esp(autor, 'limpio');
    if (intensidad < UMBRAL_TARJETA) return;
    t.tarjetas += 1;
    const temeraria = r() < (cansado ? 0.03 : 0.02);
    const minuto = minutoDe([[t.lado, autor.nombre]], desde, hasta, { tras: temeraria || !!autor.amarillas });
    const motivo = intensidad < 0.88 ? 'falta táctica' : intensidad < 0.95 ? 'entrada a destiempo' : 'entrada dura';
    if (temeraria || autor.amarillas) {
      autor.expulsado = true; t.expulsados += 1;
      hechos.push({ minuto, equipo: t.lado, tipo: 'roja', autor: autor.nombre, id: autor.id || null, motivo: temeraria ? 'entrada temeraria' : 'segunda amarilla' });
    } else {
      autor.amarillas += 1;
      hechos.push({ minuto, equipo: t.lado, tipo: 'amarilla', autor: autor.nombre, id: autor.id || null, motivo });
    }
  }
  // Quién remata más por su habilidad especial (5 dic): sin especialistas, los pesos de siempre
  const tiroEspecial = (j, tramo) => mult(0.15, esp(j, 'regate')) * mult(0.3, esp(j, 'disparo')) * mult(0.5, esp(j, 'remate'))
    * mult(j.sitio === 'MC' ? 0.6 : 0.2, esp(j, 'llegada')) * (tramo === 5 ? mult(0.5, esp(j, 'decisivo')) : 1);
  function ocasiones(t, rival, lambda, desde, hasta, tramo) {
    const tiradores = enJuego(t).filter((j) => j.sitio !== 'POR');
    const peso = (j) => (PESO_TIRO[j.sitio] || 1) * (ROL_TIRO[j.rol] || 1) * (j.ataque || 50) * (j.valor / Math.max(1, j.inicial)) * tiroEspecial(j, tramo);
    const nGoles = poisson(lambda * BALON_PARADO.jugada, r);
    for (let i = 0; i < nGoles; i += 1) {
      if (levantaPie(t, rival)) continue;
      const autor = elegir(tiradores, peso);
      t.goles += 1;
      goles.push({ minuto: autor ? minutoDe([[t.lado, autor.nombre]], desde, hasta) : minutoLibre(desde, hasta), equipo: t.lado, autor: autor?.nombre || 'un canterano', id: autor?.id || null });
    }
    const nFallos = poisson(Math.min(1.5, lambda * 1.1 + 0.07), r);
    for (let i = 0; i < nFallos; i += 1) {
      const x = r();
      const tipo = x < 0.55 ? 'parada' : x < 0.67 ? 'palo' : 'fuera';
      t.fallos += 1; if (tipo === 'parada') t.paradas += 1;
      const tirador = elegir(tiradores, peso)?.nombre || 'un canterano';
      const portero = tipo === 'parada' ? porteroDe(rival) : null;
      const quienes = [[t.lado, tirador], ...(portero ? [[rival.lado, portero]] : [])];
      hechos.push({ minuto: minutoDe(quienes, desde, hasta), equipo: t.lado, tipo, autor: tirador, ...(portero ? { portero } : {}) });
    }
  }
  // Lanzador en el campo: el elegido si sigue jugando; si no, el mejor a balón parado de los que quedan
  // Si el míster no lo elige, cada cosa la tira su especialista (5 dic): penaltis el de penaltis, faltas el de faltas
  const lanzadorDe = (t, tipo = null) => {
    const campo = enJuego(t).filter((j) => j.sitio !== 'POR' || esp({ ...j, sitio: 'X' }, 'falta') || esp({ ...j, sitio: 'X' }, 'penalti'));
    const auto = (x) => { const a = lanzadorAuto(campo.map((j) => ({ ...j, pos: j.sitio })), x); return a && campo.find((j) => j.id === a.id && j.nombre === a.nombre) || a; };
    return (t.e.lanzador && campo.find((j) => j.id === t.e.lanzador)) || auto(tipo);
  };
  const deEquipo = (t, e) => enJuego(t).reduce((m, j) => Math.max(m, esp(j, e)), 0);
  function balonParado(t, rival, lambda, desde, hasta) {
    t.lambda = (t.lambda || 0) + lambda;
    const deFalta = lanzadorDe(t, 'falta'); const dePenalti = lanzadorDe(t, 'penalti');
    // Especialistas (5 dic): el lanzador en faltas o penaltis, el portero rival parapenaltis
    // (5 dic, tras simular: un defensa especialista tiraba peor que un medio normal) el especialista tiene suelo:
    // penaltis, al menos 80 % + 8 por nivel (88 % la principal, 84 % la secundaria); faltas, como un lanzador de 75
    const nPen = esp(dePenalti, 'penalti'); const nFal = esp(deFalta, 'falta');
    const basePenalti = 0.65 + 0.25 * calidadLanzador(dePenalti);
    const pPenalti = Math.min(0.97, Math.max(0.3, (nPen ? Math.max(basePenalti, 0.8) + 0.08 * nPen : basePenalti) - 0.12 * deEquipo(rival, 'parapenaltis')));
    const baseFalta = 0.05 + 0.1 * calidadLanzador(deFalta);
    const pFalta = Math.min(0.3, (nFal ? Math.max(baseFalta, 0.1) : baseFalta) * mult(0.7, nFal));
    const tiro = (tipoJugada, pGol, fallos) => {
      const lanzador = tipoJugada === 'penalti' ? dePenalti : deFalta;
      const autor = lanzador?.nombre || 'un canterano';
      if (levantaPie(t, rival)) return;
      const portero = porteroDe(rival);
      if (r() < pGol) {
        t.goles += 1;
        goles.push({ minuto: minutoDe([[t.lado, autor]], desde, hasta), equipo: t.lado, autor, id: lanzador?.id || null, jugada: tipoJugada });
        return;
      }
      const x = r(); let resultado = 'fuera';
      for (const [res, p] of fallos) { if (x < p) { resultado = res; break; } }
      t.fallos += 1; if (resultado === 'parada') t.paradas += 1;
      const quienes = [[t.lado, autor], ...(resultado === 'parada' ? [[rival.lado, portero]] : [])];
      hechos.push({ minuto: minutoDe(quienes, desde, hasta), equipo: t.lado, tipo: tipoJugada === 'penalti' ? 'penalti' : 'falta_directa', autor, id: lanzador?.id || null,
        resultado, ...(resultado === 'parada' ? { portero } : {}) });
    };
    for (let i = poisson(lambda * BALON_PARADO.penaltis * mult(0.2, deEquipo(t, 'proteccion')), r); i > 0; i -= 1) tiro('penalti', pPenalti, [['parada', 0.7], ['palo', 0.82]]);
    for (let i = poisson(lambda * BALON_PARADO.faltas, r); i > 0; i -= 1) tiro('falta', pFalta, [['parada', 0.45], ['palo', 0.6]]);
    const rematadores = enJuego(t).filter((j) => j.sitio !== 'POR');
    const corners = mult(0.12, deEquipo(t, 'cabeza')) * mult(0.2, deEquipo(t, 'centro'));
    for (let i = poisson(lambda * BALON_PARADO.corners * corners, r); i > 0; i -= 1) {
      if (levantaPie(t, rival)) continue;
      const cabeza = elegir(rematadores, (j) => (PESO_CABEZA[j.sitio] || 1) * (j.valor / Math.max(1, j.inicial)) * mult(1.5, esp(j, 'cabeza')));
      t.goles += 1;
      goles.push({ minuto: cabeza ? minutoDe([[t.lado, cabeza.nombre]], desde, hasta) : minutoLibre(desde, hasta), equipo: t.lado, autor: cabeza?.nombre || 'un canterano', id: cabeza?.id || null, jugada: 'corner' });
    }
  }

  // Habilidades especiales (5 dic): multiplican las ocasiones de su equipo o quitan al rival, con tope. Sin
  // especialistas en el campo todo da 1 y el partido sale igual que antes (no se sortea nada más).
  function especialesTramo(t, rival, tramo) {
    const tac = (x) => tactica(x.e.tactica).id;
    let propio = 1;
    for (const j of enJuego(t)) {
      propio *= mult(0.03, esp(j, 'regate')) * mult(tac(t) === 'contra' ? 0.05 : 0.02, esp(j, 'velocidad'))
        * mult(tac(t) === 'posesion' ? 0.05 : 0.02, esp(j, 'vision')) * mult(0.02, esp(j, 'disparo')) * mult(0.02, esp(j, 'remate')) * mult(0.02, esp(j, 'llegada'))
        * mult(tac(t) === 'posesion' ? 0.02 : 0, esp(j, 'pies'))
        * (tramo >= 4 && t.goles < rival.goles ? mult(0.06, esp(j, 'liderazgo')) : 1) * (tramo === 5 ? mult(0.08, esp(j, 'decisivo')) : 1);
    }
    let quita = 1;
    for (const j of enJuego(rival)) {
      quita *= mult(-0.03, esp(j, 'muro')) * mult(tac(rival) === 'presion' ? -0.05 : -0.03, esp(j, 'recuperador')) * mult(-0.02, esp(j, 'pies'));
    }
    return Math.min(TOPE_ESPECIALES.propio, propio) * Math.max(TOPE_ESPECIALES.rival, quita);
  }
  /** Reflejos del portero rival: solo en jugada (los balones parados ya llevan su parapenaltis). */
  const porteroRival = (t) => mult(-0.05, deEquipo(t === L ? V : L, 'reflejos'));

  TRAMOS.forEach(([desde, hasta], tramo) => {
    for (const t of [L, V]) {
      // La presión alta sin piernas (encaje < 50 %) cansa antes: desde el tramo 31-45 en vez del descanso
      const primerTramo = tactica(t.e.tactica).id === 'presion' && (t.e.encaje ?? 50) < 50 ? 2 : 3;
      if (tramo < primerTramo) continue;
      for (const j of enJuego(t)) {
        const d = 1 + Math.floor(r() * 3) + ((j.forma || 0) < 0 ? 1 : 0) + (j.amarillas ? 1 : 0) + calor + (ROL_CANSA.has(j.rol) && tramo >= 4 ? 1 : 0)
          + (t.e.cansancio || 0); // entrenamiento intenso esa semana
        if (j.entro && tramo === 3) continue;
        const aguanta = esp(j, 'resistencia'); // resistencia (5 dic): un punto menos por tramo (la secundaria, uno de cada dos)
        const dd = Math.max(0, d - (aguanta >= 1 || (aguanta > 0 && tramo % 2) ? 1 : 0));
        j.desgaste += dd; j.valor -= dd;
      }
    }
    if (tramo >= 4) { cambiar(L, desde, desde + 8); cambiar(V, desde, desde + 8); }
    const ratio = fuerza(L) / fuerza(V);
    const lambdaL = Math.min(GOLES.lambdaMax, Math.max(0.3, (1.35 * ratio ** GOLES.exponente + 0.15) * fL)) / 6 * especialesTramo(L, V, tramo);
    const lambdaV = Math.min(GOLES.lambdaMax, Math.max(0.3, (1.35 / ratio ** GOLES.exponente) * fV)) / 6 * especialesTramo(V, L, tramo);
    ocasiones(L, V, lambdaL * porteroRival(L), desde, hasta, tramo);
    ocasiones(V, L, lambdaV * porteroRival(V), desde, hasta, tramo);
    balonParado(L, V, lambdaL, desde, hasta);
    balonParado(V, L, lambdaV, desde, hasta);
    for (const [t, rival] of [[L, V], [V, L]]) {
      const pierde = t.goles < rival.goles && tramo >= 4 ? 1.25 : 1;
      const n = poisson(1.6 * (AGRESIVIDAD[tactica(t.e.tactica).id] || 1) * pierde * mult(0.15, deEquipo(rival, 'proteccion')), r);
      for (let i = 0; i < n; i += 1) falta(t, rival, tramo, desde, hasta);
    }
  });

  goles.sort((a, b) => a.minuto - b.minuto);
  let gl = 0; let gv = 0;
  for (const g of goles) { if (g.equipo === 'local') gl += 1; else gv += 1; g.marcador = `${gl}-${gv}`; }
  hechos.sort((a, b) => a.minuto - b.minuto);
  const golesL = L.goles; const golesV = V.goles;
  const ganador = golesL > golesV ? L : golesV > golesL ? V : null;
  const cuenta = {};
  const expulsadoEn = (lado, nombre) => hechos.some((h) => h.tipo === 'roja' && h.equipo === lado && h.autor === nombre);
  for (const g of goles) if ((!ganador || g.equipo === ganador.lado) && !expulsadoEn(g.equipo, g.autor)) cuenta[g.autor] = (cuenta[g.autor] || 0) + 1;
  const masGoles = Object.entries(cuenta).sort((a, b) => b[1] - a[1])[0]?.[0];
  const equipoMvp = ganador || L;
  const jugaron = [...(equipoMvp.e.jugadores || []), ...equipoMvp.campo.filter((j) => j.entro)];
  const mejorMedia = [...jugaron].filter((j) => !hechos.some((h) => h.tipo === 'roja' && h.autor === j.nombre)).sort((a, b) => (b.media || 0) - (a.media || 0))[0];
  const mvp0 = masGoles ? jugaron.find((j) => j.nombre === masGoles) || { nombre: masGoles } : mejorMedia || null;
  const limpiar = ({ valor, inicial, desgaste, amarillas, sitio, entro, expulsado, ...resto }) => resto; // eslint-disable-line no-unused-vars
  const mvp = mvp0 ? { ...limpiar(mvp0), equipo: equipoMvp.lado } : null;
  const pesoPosesion = { posesion: 8, presion: 3, contra: -5, autobus: -8 };
  const posesion = Math.round(Math.min(70, Math.max(30, 50 + (Math.max(20, local.puntuacion || 60) / Math.max(20, visitante.puntuacion || 60) - 1) * 25
    + ((pesoPosesion[tactica(local.tactica).id] || 0) - (pesoPosesion[tactica(visitante.tactica).id] || 0)) / 2 + (r() - 0.5) * 6 - 4 * (L.expulsados - V.expulsados))));
  const extra = () => Math.floor(r() * 4);
  const estadisticas = {
    posesion: [posesion, 100 - posesion],
    tiros: [golesL + L.fallos + extra(), golesV + V.fallos + extra()],
    aPuerta: [golesL + L.paradas, golesV + V.paradas],
    faltas: [L.faltas, V.faltas],
    tarjetas: [L.tarjetas, V.tarjetas],
    // Córners: los que acabaron en gol más los demás (más cuanto más ataca el equipo)
    corners: [L, V].map((t) => goles.filter((g) => g.equipo === t.lado && g.jugada === 'corner').length + poisson(Math.min(8, 2 + 2.2 * (t.lambda || 0)), r)),
  };
  const expulsion = hechos.find((h) => h.tipo === 'roja');
  const cambiosClave = hechos.filter((h) => h.tipo === 'cambio');
  let resumen = golesL === golesV
    ? 'Partido igualado de principio a fin: ninguno de los dos equipos consiguió romper el empate.'
    : `Partido muy disputado que se decidió ${goles.length > 2 ? 'en el tramo final' : 'por detalles'}. ${ganador.e.nombre} supo aprovechar mejor sus ocasiones.`;
  if (expulsion) resumen += ` La expulsión de ${expulsion.autor} (${expulsion.motivo}) en el ${expulsion.minuto}' dejó a ${(expulsion.equipo === 'local' ? local : visitante).nombre} con uno menos.`;
  const golFalta = goles.find((g) => g.jugada === 'falta');
  const quien = (nombre) => [...L.campo, ...V.campo].find((j) => j.nombre === nombre);
  if (golFalta) resumen += ` ${golFalta.autor} la clavó de falta directa en el ${golFalta.minuto}'${esp({ ...quien(golFalta.autor), expulsado: false }, 'falta') ? ': es su especialidad' : ''}.`;
  const penaltiParado = hechos.find((h) => h.tipo === 'penalti' && h.resultado === 'parada');
  if (penaltiParado) resumen += ` ${penaltiParado.portero} le paró un penalti a ${penaltiParado.autor} en el ${penaltiParado.minuto}'${esp({ ...quien(penaltiParado.portero), expulsado: false, sitio: 'POR' }, 'parapenaltis') ? ', como buen parapenaltis' : ''}.`;
  if (cambiosClave.length) {
    const golSup = goles.find((g) => cambiosClave.some((c) => c.entra === g.autor && c.equipo === g.equipo && c.minuto < g.minuto));
    if (golSup) resumen += ` ${golSup.autor} salió del banquillo y marcó en el ${golSup.minuto}'.`;
  }
  return {
    v: 2, tacticas: { local: local.tactica || null, visitante: visitante.tactica || null }, resumen: resumen + lineaTactica(local, visitante) + lineaCondiciones(condiciones, local, visitante),
    ...(condiciones ? { condiciones: condicionesLimpias(condiciones) } : {}),
    ...(local.encaje != null || visitante.encaje != null ? { encaje: { local: local.encaje ?? null, visitante: visitante.encaje ?? null } } : {}),
    ...(local.moral != null || visitante.moral != null ? { moral: { local: local.moral ?? null, visitante: visitante.moral ?? null } } : {}),
    local: local.id, visitante: visitante.id, golesLocal: golesL, golesVisitante: golesV, goles, mvp, hechos, estadisticas,
  };
}

/**
 * Clasificación a partir de las jornadas jugadas. nombres = { id: nombreEquipo }.
 * ventajas = { id: { pts, pj, g, e, p, gf, gc } }: balance con el que empieza quien entró con la temporada empezada.
 */
export function clasificacion(miembros, jornadas, nombres, ventajas = {}) {
  const base = (id) => { const v = ventajas[id] || {}; return { pts: v.pts || 0, pj: v.pj || 0, g: v.g || 0, e: v.e || 0, p: v.p || 0, gf: v.gf || 0, gc: v.gc || 0 }; };
  const t = Object.fromEntries(miembros.map((id) => [id, { id, equipo: nombres[id] || 'Equipo', ...base(id) }]));
  for (const j of jornadas) {
    for (const p of j.partidos || []) {
      const a = t[p.local]; const b = t[p.visitante];
      if (!a || !b) continue;
      a.pj += 1; b.pj += 1; a.gf += p.golesLocal; a.gc += p.golesVisitante; b.gf += p.golesVisitante; b.gc += p.golesLocal;
      if (p.golesLocal > p.golesVisitante) { a.g += 1; b.p += 1; a.pts += 3; }
      else if (p.golesLocal < p.golesVisitante) { b.g += 1; a.p += 1; b.pts += 3; }
      else { a.e += 1; b.e += 1; a.pts += 1; b.pts += 1; }
    }
  }
  return Object.values(t).map((x) => ({ ...x, dg: x.gf - x.gc }))
    .sort((a, b) => b.pts - a.pts || b.dg - a.dg || b.gf - a.gf || a.equipo.localeCompare(b.equipo))
    .map((x, i) => ({ ...x, posicion: i + 1 }));
}

/**
 * Trofeos de equipo de una temporada (no hay premios individuales: las alineaciones cambian cada semana).
 * goleador = más goles a favor, defensa = menos goles en contra (con el balance de la tabla, como los puntos),
 * racha = más partidos seguidos sin perder (solo partidos jugados). A igualdad, el mejor clasificado.
 * tabla = clasificacion(…) (con id); jornadas = las de esa temporada. → { goleador, defensa, racha } con { id, equipo, valor } o null.
 */
export function trofeosTemporada(tabla, jornadas) {
  if (!tabla.length || !jornadas.length) return null;
  const primero = (cmp) => [...tabla].sort((a, b) => cmp(a, b) || a.posicion - b.posicion)[0];
  const goleador = primero((a, b) => b.gf - a.gf);
  const defensa = primero((a, b) => a.gc - b.gc);
  const ids = new Set(tabla.map((x) => x.id));
  const actual = {};
  const mejor = {};
  for (const j of [...jornadas].sort((a, b) => String(a.semana).localeCompare(String(b.semana)))) {
    for (const p of j.partidos || []) {
      for (const [id, gf, gc] of [[p.local, p.golesLocal, p.golesVisitante], [p.visitante, p.golesVisitante, p.golesLocal]]) {
        if (!ids.has(id)) continue;
        actual[id] = gf >= gc ? (actual[id] || 0) + 1 : 0;
        mejor[id] = Math.max(mejor[id] || 0, actual[id]);
      }
    }
  }
  const racha = primero((a, b) => (mejor[b.id] || 0) - (mejor[a.id] || 0));
  const t = (x, valor) => ({ id: x.id, equipo: x.equipo, valor });
  return { goleador: t(goleador, goleador.gf), defensa: t(defensa, defensa.gc), racha: t(racha, mejor[racha.id] || 0) };
}

const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function codigoLiga(rnd = Math.random) {
  let c = '';
  for (let i = 0; i < 6; i += 1) c += LETRAS[Math.floor(rnd() * LETRAS.length)];
  return c;
}
