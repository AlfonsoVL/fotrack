// Copa de la liga (6 dic 2026, a petición del usuario). Lógica pura: calendario, sorteo, cruces, equipos invitados,
// prórroga y penaltis. El servicio (servicio.js) la juega y la guarda.
//
// Reglas:
// - Eliminatorias a partido único, los miércoles a las 20:00 (la liga sigue los domingos).
// - Cuadro de 8, 16 o 32: si faltan equipos, entran invitados de la media de nivel de los que juegan esa ronda.
// - El sorteo es un lunes y deja hecho todo el cuadro. Juega en casa el que iba más abajo en la clasificación el día
//   del sorteo (los invitados, como equipos de fuera, siempre se cuentan por debajo y reciben en su campo).
// - Rondas muy separadas (unas 4 semanas) y la final unas semanas antes de la última jornada de liga.
// - Empate: prórroga (2 × 15') y, si sigue, penaltis (5 y muerte súbita).
// - Las rojas de copa se cumplen en la copa (siguiente ronda); las lesiones de copa se pierden la jornada de liga
//   de ese domingo.
import { aporteQuimica } from './equipo.js';

const DIA = 86400000;
const sumarDias = (f, n) => new Date(Date.parse(`${f}T12:00:00Z`) + n * DIA).toISOString().slice(0, 10);
const sumarSemanas = (lunes, n) => sumarDias(lunes, 7 * n);

function hash(texto) {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i += 1) { h ^= texto.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function azar(semilla) {
  let a = hash(String(semilla));
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Semanas antes de la última jornada de liga en que se juega cada ronda, de la final hacia atrás. */
const SEMANAS_ANTES = [2, 5, 9, 13, 17];
export const MIN_JORNADAS_COPA = 16;
const NOMBRE_RONDA = { 2: 'Final', 4: 'Semifinales', 8: 'Cuartos de final', 16: 'Octavos de final', 32: 'Dieciseisavos de final' };
export const nombreRonda = (equipos) => NOMBRE_RONDA[equipos] || `Ronda de ${equipos}`;
export const prefijoInvitado = 'inv:';
export const esInvitado = (id) => String(id || '').startsWith(prefijoInvitado);

export function tamanoCuadro(n) {
  let t = 8;
  while (t < n && t < 32) t *= 2;
  return t;
}

/**
 * Calendario de la copa de una temporada: { tamano, sorteo (lunes), rondas: [{ numero, nombre, semana (lunes), fecha (miércoles) }] }
 * o null si la temporada es demasiado corta. `equipos` = equipos de la liga.
 */
export function planCopa(liga, equipos) {
  if (!liga?.inicio || !liga.total || liga.total < MIN_JORNADAS_COPA || equipos < 2) return null;
  const tamano = tamanoCuadro(equipos);
  const n = Math.log2(tamano);
  const ultima = liga.total - 1;
  const rondas = SEMANAS_ANTES.slice(0, n).reverse().map((antes, i) => {
    const semana = sumarSemanas(liga.inicio, ultima - antes);
    return { numero: i + 1, nombre: nombreRonda(tamano >> i), equipos: tamano >> i, semana, fecha: sumarDias(semana, 2) };
  });
  if (rondas[0].semana <= liga.inicio) return null;
  return { tamano, sorteo: sumarSemanas(rondas[0].semana, -1), rondas };
}

// Equipos invitados: nombres de pueblo inventados (nada real) y jugadores con apellidos corrientes
// Parodias de clubes reales (6 dic, nombres elegidos por el usuario) con los colores oficiales del club que parodian
// en un escudo genérico (nada de escudos reales); desde el 20 dic los seis llevan el escudo ilustrado del usuario (`url`, en
// `public/copa/escudos/`). Si una liga necesitara más de seis, se repiten con «B».
export const INVITADOS = [
  { nombre: 'ArseAnal', escudo: { siglas: 'ARS', colores: ['#DB0007', '#FFFFFF'], patron: 'liso', url: '/copa/escudos/arseanal.webp' } },
  { nombre: 'AC Milanesas', escudo: { siglas: 'ACM', colores: ['#000000', '#FB090B'], patron: 'rayas', url: '/copa/escudos/ac-milanesas.webp' } },
  { nombre: 'Sporting de la Siesta', escudo: { siglas: 'SDS', colores: ['#FFFFFF', '#008057'], patron: 'aros', url: '/copa/escudos/sporting-de-la-siesta.webp' } },
  { nombre: 'Boca Seca', escudo: { siglas: 'BS', colores: ['#103F79', '#F3B229'], patron: 'franja', url: '/copa/escudos/boca-seca.webp' } },
  { nombre: 'París Sin Germán', escudo: { siglas: 'PSG', colores: ['#004170', '#DA291C'], patron: 'centro', url: '/copa/escudos/paris-sin-german.webp' } },
  { nombre: 'Librepool', escudo: { siglas: 'LFC', colores: ['#C8102E', '#F6EB61'], patron: 'liso', url: '/copa/escudos/librepool.webp' } },
];

/** Los `n` invitados de una copa (siempre los mismos para la misma semilla: también antes del sorteo). */
export function invitadosDe(semilla, n) {
  const r = azar(`sorteo|${semilla}`);
  const orden = [...INVITADOS].sort(() => r() - 0.5);
  return Array.from({ length: n }, (_, i) => {
    const x = orden[i % orden.length];
    return i < orden.length ? { ...x } : { nombre: `${x.nombre} B`, escudo: { ...x.escudo } };
  });
}
const NOMBRES = ['Álex', 'Javi', 'Sergio', 'Pablo', 'Raúl', 'Nacho', 'Óscar', 'Diego', 'Luis', 'Toni', 'Mario', 'Jorge', 'Fran', 'Carlos', 'Edu', 'Kike'];
const APELLIDOS = ['Benítez', 'Lorente', 'Prieto', 'Cuesta', 'Gallardo', 'Pascual', 'Morales', 'Vidal', 'Herrero', 'Montero', 'Soler', 'Reyes',
  'Carmona', 'Fuentes', 'Rivas', 'Aguado', 'Calvo', 'Ibarra', 'Mena', 'Quintana', 'Salas', 'Tovar', 'Uría', 'Zamora'];

/** Sorteo: `ranking` = ids de la liga del mejor al peor el día del sorteo. Devuelve { cuadro, invitados, ranking }. */
export function sortear(semilla, ranking, tamano) {
  const lista = invitadosDe(semilla, Math.max(0, tamano - ranking.length));
  const r = azar(`cuadro|${semilla}`);
  const invitados = {};
  const todos = [...ranking];
  lista.forEach((x, i) => { const id = `${prefijoInvitado}${i + 1}`; invitados[id] = x; todos.push(id); });
  // Barajado de Fisher-Yates con la semilla del sorteo
  const cuadro = [...todos];
  for (let i = cuadro.length - 1; i > 0; i -= 1) { const j = Math.floor(r() * (i + 1)); [cuadro[i], cuadro[j]] = [cuadro[j], cuadro[i]]; }
  return { cuadro, invitados, ranking: todos };
}

/** Local de un cruce: el que iba más abajo el día del sorteo (más atrás en `ranking`). */
export function ordenarCruce(ranking, a, b) {
  if (a == null || b == null) return [a, b];
  return ranking.indexOf(a) >= ranking.indexOf(b) ? [a, b] : [b, a];
}

/** Id del ganador de un partido de copa jugado. */
export const ganadorDe = (p) => (p?.ganador === 'local' ? p.local : p?.ganador === 'visitante' ? p.visitante : null);

/**
 * Cruces de la ronda `i` (0 = la primera): [{ local, visitante, de: [i1, i2] }] con null donde aún no se sabe.
 * `de` = índices de los cruces de la ronda anterior de los que sale cada uno.
 */
export function crucesRonda(copa, i) {
  if (i === 0) {
    const out = [];
    for (let k = 0; k < copa.cuadro.length; k += 2) {
      const [local, visitante] = ordenarCruce(copa.ranking, copa.cuadro[k], copa.cuadro[k + 1]);
      out.push({ local, visitante, de: null });
    }
    return out;
  }
  const previos = crucesRonda(copa, i - 1);
  const jugados = copa.rondas[i - 1]?.partidos || null;
  const out = [];
  for (let k = 0; k < previos.length; k += 2) {
    const ga = jugados ? ganadorDe(jugados[k]) : null;
    const gb = jugados ? ganadorDe(jugados[k + 1]) : null;
    const [local, visitante] = ga && gb ? ordenarCruce(copa.ranking, ga, gb) : [ga, gb];
    out.push({ local, visitante, de: [k, k + 1] });
  }
  return out;
}

/**
 * Ficha de un equipo invitado para simular: siete jugadores de la media `media` (± un poco), 2-3-1 equilibrado y
 * cuatro suplentes. `quimica` = la media de la de los rivales de esa ronda; `tope` = media máxima de un jugador.
 */
export function fichaInvitado(id, nombre, { media = 68, quimica = 0, sitios, semilla, escudo = null, tope = 90 }) {
  const r = azar(`inv|${semilla}|${id}`);
  const usados = new Set();
  const nombreJugador = () => {
    for (let n = 0; n < 50; n += 1) {
      const x = `${NOMBRES[Math.floor(r() * NOMBRES.length)]} ${APELLIDOS[Math.floor(r() * APELLIDOS.length)]}`;
      if (!usados.has(x)) { usados.add(x); return x; }
    }
    return `Jugador ${usados.size + 1}`;
  };
  const jugadorDe = (pos, i, extra = {}) => {
    const m = Math.max(50, Math.min(tope, Math.round(media + (r() * 6 - 3))));
    const atributos = {
      ataque: pos === 'DEL' ? m + 4 : pos === 'MC' ? m - 2 : pos === 'DEF' ? m - 18 : 20,
      creacion: pos === 'MC' ? m + 3 : pos === 'DEL' ? m - 6 : pos === 'DEF' ? m - 10 : 30,
      defensa: pos === 'DEF' ? m + 3 : pos === 'MC' ? m - 8 : pos === 'DEL' ? m - 30 : 30,
      porteria: pos === 'POR' ? m + 2 : 10,
    };
    return { id: `${id}:${i}`, nombre: nombreJugador(), pos, posNatural: pos, ataque: atributos.ataque, media: m, forma: 0, rareza: 'bronce',
      atributos, esp: [], ...extra };
  };
  const jugadores = sitios.map((s, i) => jugadorDe(s.pos, i, { rol: s.rol || null, zona: s.zona || null }));
  const suplentes = ['DEF', 'MC', 'DEL', 'POR'].map((pos, i) => jugadorDe(pos, 10 + i));
  const mediaReal = jugadores.reduce((t, j) => t + j.media, 0) / jugadores.length;
  return {
    id, nombre, invitado: true, puntuacion: Math.round(mediaReal) + aporteQuimica(quimica), quimica: Math.round(quimica), formacion: '2-3-1',
    tactica: 'equilibrada', habilidades: {}, escudo: escudo || null, lanzador: null, marcaje: null, jugadores, suplentes,
    moral: 50, encaje: 50, sanciones: [],
  };
}

/** Quiénes acaban en el campo (titulares más los que entraron, menos los que salieron, expulsados y lesionados sin cambio). */
function enElCampo(p, ficha, lado) {
  const todos = [...(ficha.jugadores || []), ...(ficha.suplentes || [])];
  const porNombre = new Map(todos.map((j) => [j.nombre, j]));
  const campo = new Set((ficha.jugadores || []).map((j) => j.nombre));
  for (const h of [...(p.hechos || [])].sort((a, b) => a.minuto - b.minuto)) {
    if (h.equipo !== lado) continue;
    if (h.tipo === 'sancion') { campo.delete(h.autor); if (h.entra) campo.add(h.entra); }
    if (h.tipo === 'cambio') { campo.delete(h.sale); campo.add(h.entra); }
    if (h.tipo === 'roja' || (h.tipo === 'lesion' && h.sinCambio)) campo.delete(h.autor);
  }
  return [...campo].map((n) => porNombre.get(n) || { nombre: n, pos: 'MC', ataque: 45, media: 60, atributos: { ataque: 45, porteria: 10 } });
}

const tiene = (j, efecto) => Array.isArray(j?.esp) && j.esp.some(([e]) => e === efecto);
const PRORROGA = { porTramo: 0.17, local: 1.05 };

/**
 * Prórroga y penaltis de un partido de copa ya simulado (90'). Si no hay empate, solo marca el ganador. Devuelve el
 * partido con { prorroga, penaltis: { local, visitante, tiros: [{ equipo, autor, gol }] }, ganador: 'local'|'visitante' }.
 */
export function desempatar(p, fl, fv, semilla) {
  if (p.golesLocal !== p.golesVisitante) return { ...p, ganador: p.golesLocal > p.golesVisitante ? 'local' : 'visitante', duracion: 90 };
  const r = azar(`prorroga|${semilla}`);
  const campo = { local: enElCampo(p, fl, 'local'), visitante: enElCampo(p, fv, 'visitante') };
  const fuerza = (lado) => {
    const f = lado === 'local' ? fl : fv;
    return Math.max(30, (f.puntuacion || 60) - 12 * Math.max(0, 7 - campo[lado].length));
  };
  const goles = [...(p.goles || [])];
  let gl = p.golesLocal; let gv = p.golesVisitante;
  const ocupados = new Set();
  for (const [desde, hasta] of [[91, 105], [106, 120]]) {
    for (const lado of ['local', 'visitante']) {
      const otro = lado === 'local' ? 'visitante' : 'local';
      const ratio = (fuerza(lado) / fuerza(otro)) ** 3;
      const prob = Math.min(0.45, PRORROGA.porTramo * ratio * (lado === 'local' ? PRORROGA.local : 1));
      if (r() >= prob) continue;
      const tiradores = campo[lado].filter((j) => j.pos !== 'POR');
      const total = tiradores.reduce((t, j) => t + (j.ataque || 50) ** 2, 0);
      let x = r() * total;
      const autor = tiradores.find((j) => (x -= (j.ataque || 50) ** 2) <= 0) || tiradores[0];
      if (!autor) continue;
      let minuto;
      do { minuto = desde + Math.floor(r() * (hasta - desde + 1)); } while (ocupados.has(minuto) && ocupados.size < 15);
      ocupados.add(minuto);
      if (lado === 'local') gl += 1; else gv += 1;
      goles.push({ v: 0, id: autor.id || null, autor: autor.nombre, equipo: lado, minuto, como: 'prorroga' });
    }
  }
  goles.sort((a, b) => a.minuto - b.minuto);
  let a = 0; let b = 0;
  for (const g of goles) { if (g.equipo === 'local') a += 1; else b += 1; g.marcador = `${a}-${b}`; }
  const base = { ...p, goles, golesLocal: gl, golesVisitante: gv, prorroga: true, duracion: 120 };
  if (gl !== gv) return { ...base, ganador: gl > gv ? 'local' : 'visitante', resumen: `${p.resumen || ''} Hizo falta la prórroga para decidirlo.`.trim() };

  // Penaltis: cinco cada uno (el lanzador primero, luego los que más atacan) y muerte súbita
  const lanzadores = (lado) => {
    const f = lado === 'local' ? fl : fv;
    const campoL = campo[lado];
    const orden = [...campoL].filter((j) => j.pos !== 'POR').sort((x, y) => (y.ataque || 0) - (x.ataque || 0));
    const elegido = orden.find((j) => j.id && j.id === f.lanzador);
    const lista = elegido ? [elegido, ...orden.filter((j) => j !== elegido)] : orden;
    const portero = campoL.find((j) => j.pos === 'POR');
    return { lista: lista.length ? [...lista, ...(portero ? [portero] : [])] : campoL, portero };
  };
  const L = lanzadores('local'); const V = lanzadores('visitante');
  const probGol = (t, portero) => Math.max(0.55, Math.min(0.9, 0.75 + ((t.ataque || 60) - 70) * 0.004
    - (((portero?.atributos?.porteria) || 70) - 70) * 0.004 + (tiene(t, 'penalti') ? 0.06 : 0) - (tiene(portero, 'parapenaltis') ? 0.06 : 0)));
  const tiros = [];
  let pl = 0; let pv = 0; let nl = 0; let nv = 0;
  const decidido = () => nl <= 5 && nv <= 5 && (pl > pv + (5 - nv) || pv > pl + (5 - nl));
  for (let n = 0; n < 40; n += 1) {
    for (const lado of ['local', 'visitante']) {
      const yo = lado === 'local' ? L : V; const rival = lado === 'local' ? V : L;
      const t = yo.lista[n % yo.lista.length];
      const gol = r() < probGol(t, rival.portero);
      if (lado === 'local') { nl += 1; if (gol) pl += 1; } else { nv += 1; if (gol) pv += 1; }
      tiros.push({ equipo: lado, autor: t.nombre, gol });
      if (n < 5 && decidido()) break;
    }
    if (n < 5 && decidido()) break;
    if (n >= 4 && nl === nv && pl !== pv) break;
  }
  const ganador = pl > pv ? 'local' : 'visitante';
  return { ...base, ganador, penaltis: { local: pl, visitante: pv, tiros },
    resumen: `${p.resumen || ''} Tras la prórroga, todo se decidió en los penaltis (${pl}-${pv}).`.trim() };
}
