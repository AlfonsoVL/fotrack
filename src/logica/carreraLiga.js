// Liga del modo carrera (7 dic, fase 2; rama `carrera`). Fútbol 11: el club de amigos contra 9 equipos automáticos,
// ida y vuelta (18 jornadas), dos partidos por semana (martes y viernes a las 21:00 de Madrid). Funciones puras: el
// servicio las usa para preparar las fichas que van al mismo simulador de la liga (`simularPartido`).

import { ESPECIAL_DE as ESPECIAL_DE_H, UMBRAL_ESPECIAL as UMBRAL_H, habilidadesDe, espMotor, pesoAtributo } from './carreraHabilidades.js';
import { DEMARCACIONES, LINEA, NOMBRE_POSICION, atributosDe, mediaEnSitio, encajeSitio } from './carrera.js';
import { TACTICAS as TODAS_TACTICAS } from './manager.js';
// El juego directo (17 dic) es de la liga de cromos: en la carrera el encaje es fijo y no tendría sentido.
export const TACTICAS_CARRERA = TODAS_TACTICAS.filter((t) => t.id !== 'directo');
const TACTICAS = TACTICAS_CARRERA;
import { energiaDe, riesgoLesion, formaCarrera } from './carreraMomentos.js';
import { MEDIA_TOCADO } from './carreraEntreno.js';
import { MEDIA_MAX, mediaConForma } from './atributos.js';
import { urlImagen } from './imagen.js';

export const EQUIPOS_LIGA = 10;
export const JORNADAS = 18; // 10 equipos, ida y vuelta
// Un partido por semana (7 dic, a petición del usuario: para que dé tiempo a mejorar al futbolista entre partido y
// partido): el jueves a las 21:00, para no coincidir con la liga de cromos (domingo) ni con su copa (miércoles a las
// 20:00; el usuario lo hizo notar). 0 = lunes.
export const DIAS_PARTIDO = [3];
export const DIA_PARTIDO_NOMBRE = 'jueves';
// Fechas sin partido (la jornada pasa a la semana siguiente): Nochebuena, Navidad, Nochevieja, Año Nuevo y Reyes
export const SIN_PARTIDO = new Set(['12-24', '12-25', '12-31', '01-01', '01-06']);
// Jornadas adelantadas a un día sin partido (una entrada por jornada): se juegan entre dos jueves y las siguientes corren
// un puesto, así que la liga sigue sin huecos. Solo para las temporadas empezadas antes de ese día.
// A petición del usuario: el día de Navidad se jugaron dos (24 y 25 dic) y otra el
// miércoles 30 de diciembre (29 dic); la liga sigue el jueves 7 de enero.
export const FECHAS_EXTRA = ['2026-12-25', '2026-12-25', '2026-12-30'];
// Jornadas que no empiezan a las 21:00 (`fecha|número` → hora y minutos antes en que se cierran alineación y preferencias)
export const HORAS_MOVIDAS = { '2026-12-25|3': { hora: 21, minuto: 20, cierre: 2 } };
const esDiaPartido = (iso) => DIAS_PARTIDO.includes(diaSemana(iso)) && !SIN_PARTIDO.has(iso.slice(5));
export const HORA_PARTIDO = 21;
export const CIERRE_MINUTOS = 60; // la alineación se cierra una hora antes
export const MAX_SUPLENTES = 5;
export const PLUS_EQUIPO = 15; // puntuación = media del once + esto (no hay química en la carrera)

// ── Formaciones de 11: cada sitio con su demarcación, su sitio en el campo (x 0-100, y 0 = arriba) y su rol ──
const S = (d, x, y) => ({ d, x, y });
export const FORMACIONES_11 = {
  '4-4-2': [S('POR', 50, 92), S('LAT', 12, 72), S('DFC', 37, 77), S('DFC', 63, 77), S('LAT', 88, 72), S('EXT', 12, 46), S('MC', 37, 52), S('MC', 63, 52), S('EXT', 88, 46), S('DC', 37, 20), S('DC', 63, 20)],
  '4-3-3': [S('POR', 50, 92), S('LAT', 12, 72), S('DFC', 37, 77), S('DFC', 63, 77), S('LAT', 88, 72), S('MCD', 50, 58), S('MC', 28, 46), S('MC', 72, 46), S('EXT', 14, 22), S('DC', 50, 16), S('EXT', 86, 22)],
  '4-2-3-1': [S('POR', 50, 92), S('LAT', 12, 72), S('DFC', 37, 77), S('DFC', 63, 77), S('LAT', 88, 72), S('MCD', 35, 57), S('MCD', 65, 57), S('EXT', 14, 34), S('MCO', 50, 37), S('EXT', 86, 34), S('DC', 50, 14)],
  '3-5-2': [S('POR', 50, 92), S('DFC', 25, 76), S('DFC', 50, 79), S('DFC', 75, 76), S('LAT', 9, 48), S('MC', 31, 50), S('MCD', 50, 58), S('MC', 69, 50), S('LAT', 91, 48), S('DC', 37, 20), S('DC', 63, 20)],
  '5-3-2': [S('POR', 50, 92), S('LAT', 8, 66), S('DFC', 28, 77), S('DFC', 50, 79), S('DFC', 72, 77), S('LAT', 92, 66), S('MC', 28, 48), S('MCD', 50, 55), S('MC', 72, 48), S('DC', 37, 20), S('DC', 63, 20)],
};
export const FORMACION_INICIAL_11 = '4-4-2';
export const formacion11 = (f) => (FORMACIONES_11[f] ? f : FORMACION_INICIAL_11);

// Roles de cada demarcación (los mismos del motor de la liga: `rol` es el id que entiende `simularPartido`)
export const ROLES_11 = {
  POR: [{ id: 'portero', nombre: 'Portero', texto: 'Bajo palos.' }],
  DFC: [{ id: 'central', nombre: 'Central', texto: 'Se queda atrás y no deja huecos.' }],
  LAT: [{ id: 'central', nombre: 'Lateral que se queda', texto: 'Defiende su banda: no deja huecos atrás.' },
    { id: 'lateral', nombre: 'Lateral que sube', texto: 'Sube por la banda y llega al área, pero deja hueco atrás y se cansa antes.' }],
  MCD: [{ id: 'pivote', nombre: 'Pivote', texto: 'Delante de la defensa: corta y protege, pero apenas tira.' },
    { id: 'mixto', nombre: 'Box to box', texto: 'Va y viene: hace de todo un poco.' }],
  MC: [{ id: 'mixto', nombre: 'Box to box', texto: 'Va y viene: hace de todo un poco.' },
    { id: 'pivote', nombre: 'Organizador atrás', texto: 'Juega más atrás: protege a la defensa y tira poco.' },
    { id: 'llegador', nombre: 'Llegador', texto: 'Pisa el área: más tiros y goles, pero se cansa antes.' }],
  EXT: [{ id: 'llegador', nombre: 'Extremo que pisa área', texto: 'Busca el gol: más remates.' },
    { id: 'mixto', nombre: 'Extremo que ayuda atrás', texto: 'Trabaja en las dos áreas: tira menos, pero no deja huecos.' }],
  MCO: [{ id: 'llegador', nombre: 'Mediapunta llegador', texto: 'Llega desde segunda línea: muchos goles.' },
    { id: 'mixto', nombre: 'Enganche', texto: 'Reparte el juego entre líneas.' }],
  DC: [{ id: 'referencia', nombre: 'Referencia', texto: 'Fijo arriba: el que más remata.' },
    { id: 'falso9', nombre: 'Falso 9', texto: 'Baja a recibir: ayuda a la posesión y reparte los goles con los demás.' }],
};
export const rolPorDefecto = (d) => ROLES_11[d]?.[0]?.id || 'mixto';
export const rolValido = (d, rol) => (ROLES_11[d]?.some((r) => r.id === rol) ? rol : rolPorDefecto(d));

// ── Fechas (martes y viernes a las 21:00 de Madrid) ──
function partes(t) {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(t);
  return Object.fromEntries(p.map((x) => [x.type, x.value]));
}
export function sumarDias(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
const diaSemana = (iso) => { const [y, m, d] = iso.split('-').map(Number); return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7; };
export const hoyMadridDe = (t) => { const p = partes(t); return `${p.year}-${p.month}-${p.day}`; };
/** Instante (ms) de la fecha `iso` a la `hora` de Madrid. */
export function instanteMadrid(iso, hora = HORA_PARTIDO) {
  const [y, m, d] = iso.split('-').map(Number);
  for (const desfase of [1, 2]) { const t = new Date(Date.UTC(y, m - 1, d, hora - desfase)); if (Number(partes(t).hour) === hora) return t.getTime(); }
  return Date.UTC(y, m - 1, d, hora - 1);
}
/** Instante (ms) en que empieza la jornada `numero`, que se juega el día `fecha`. */
export function inicioJornada(fecha, numero) {
  const m = HORAS_MOVIDAS[`${fecha}|${numero}`];
  return m ? instanteMadrid(fecha, m.hora) + m.minuto * 60000 : instanteMadrid(fecha);
}
/** Instante (ms) en que se cierran la alineación y las preferencias de esa jornada. */
export const cierreJornada = (fecha, numero) => inicioJornada(fecha, numero) - (HORAS_MOVIDAS[`${fecha}|${numero}`]?.cierre ?? CIERRE_MINUTOS) * 60000;
/** Primera fecha de partido desde `ahora` (si hoy es día de partido y aún falta más de una hora, hoy). */
export function primeraFecha(ahora) {
  let iso = hoyMadridDe(ahora);
  for (let i = 0; i < 21; i += 1, iso = sumarDias(iso, 1)) {
    if (esDiaPartido(iso) && instanteMadrid(iso) - CIERRE_MINUTOS * 60000 > ahora.getTime()) return iso;
  }
  return iso;
}
/** Las `n` fechas de partido desde `inicio` (incluida). */
export function fechasTemporada(inicio, n = JORNADAS) {
  const out = FECHAS_EXTRA.filter((f) => f > inicio).slice(0, n - 1); let iso = inicio;
  while (out.length < n) { if (esDiaPartido(iso)) out.push(iso); iso = sumarDias(iso, 1); }
  return out.sort();
}

// ── Azar estable ──
export const hash = (t) => { let x = 2166136261; for (const ch of String(t)) { x ^= ch.charCodeAt(0); x = Math.imul(x, 16777619); } return x >>> 0; };
const azar = (sem) => hash(sem) / 4294967296;

// ── Compañeros automáticos y rivales ──
const NOMBRES = ['Adri', 'Borja', 'Carlos', 'Dani', 'Edu', 'Fran', 'Gonzalo', 'Héctor', 'Iker', 'Jorge', 'Kike', 'Luis', 'Manu', 'Nacho', 'Óscar', 'Pablo', 'Quique', 'Raúl', 'Santi', 'Toni', 'Unai', 'Víctor', 'Xavi', 'Yago', 'Zeus', 'Rubén', 'Mario', 'Hugo', 'Leo', 'Marc'];
const APELLIDOS = ['Gómez', 'Pardo', 'Roldán', 'Iturbe', 'Vela', 'Casado', 'Mora', 'Salgado', 'Fuster', 'Llorente', 'Ochoa', 'Peris', 'Rueda', 'Sanz', 'Toledo', 'Valle', 'Zapata', 'Abril', 'Bueno', 'Cortés', 'Duque', 'Escudero', 'Ferrer', 'Garrido', 'Huertas', 'Lozano', 'Marín', 'Nieto', 'Quiles', 'Robles'];
export const nombreInventado = (sem) => `${NOMBRES[hash(`n|${sem}`) % NOMBRES.length]} ${APELLIDOS[hash(`a|${sem}`) % APELLIDOS.length]}`;
/** Nombre inventado que no esté en `usados` (el motor distingue a los jugadores de un equipo por el nombre y el apellido). */
export function nombreUnico(sem, usados) {
  const ape = (n) => n.split(' ').slice(-1)[0];
  for (let i = 0; i < 40; i += 1) { const n = nombreInventado(`${sem}|${i}`); if (!usados.has(n) && !usados.has(ape(n))) { usados.add(n); usados.add(ape(n)); return n; } }
  const n = `${nombreInventado(sem)} ${usados.size}`; usados.add(n); return n;
}

// Compañeros automáticos del club (cubren los huecos): mejoran solos a ritmo medio a lo largo de la temporada
// ── Divisiones (fase 4, 7 dic, a petición del usuario: «divisiones con ascensos y descensos, rivales más fuertes al subir») ──
// Cuatro categorías; todos los clubes empiezan en Regional. Suben los 2 primeros y bajan los 2 últimos (de Regional no se
// baja y de Primera no se sube). Cada categoría por encima de Regional suma REFUERZO_RIVAL a la media de los rivales
// (también a su tope) y REFUERZO_AUTO a la de los compañeros automáticos: lo que tiene que marcar la diferencia es lo
// que mejora la gente del club, que conserva sus mejoras de una temporada a otra.
export const DIVISIONES = { 1: 'Primera', 2: 'Segunda', 3: 'Tercera', 4: 'Regional' };
export const DIVISION_INICIAL = 4;
export const ASCIENDEN = 2;
export const DESCIENDEN = 2;
export const REFUERZO_RIVAL = 6;
export const REFUERZO_AUTO = 6;
const escalones = (division) => DIVISION_INICIAL - (DIVISIONES[division] ? division : DIVISION_INICIAL);
/** Categoría de la temporada siguiente según el puesto final (de 1 a EQUIPOS_LIGA). */
export function divisionSiguiente(division, puesto) {
  const d = DIVISIONES[division] ? division : DIVISION_INICIAL;
  if (puesto && puesto <= ASCIENDEN && d > 1) return d - 1;
  if (puesto && puesto > EQUIPOS_LIGA - DESCIENDEN && d < DIVISION_INICIAL) return d + 1;
  return d;
}
/** Movimiento: 'asciende' | 'desciende' | null. */
export const movimientoDivision = (de, a) => (a < de ? 'asciende' : a > de ? 'desciende' : null);
/**
 * Categoría en juego y la de la próxima temporada, sacadas del palmarés (cada temporada guarda su `division` y la
 * `siguiente`): con la temporada terminada, la en juego es la de la última fila; si no, la siguiente de la última.
 */
export function divisionesClub(club) {
  const pal = club.palmares || []; const u = pal[pal.length - 1];
  const sig = (x) => x?.siguiente ?? x?.division ?? DIVISION_INICIAL;
  if (club.estado === 'terminada' && u) return { actual: u.division ?? DIVISION_INICIAL, proxima: sig(u) };
  const d = u ? sig(u) : DIVISION_INICIAL;
  return { actual: d, proxima: d };
}

// Compañeros automáticos (8 dic, revisión del equilibrio): el nivel lo marca la categoría, no la semana. Antes subían
// 1,2 por semana (64 → 84 en una temporada) porque los jugadores mejoraban muy deprisa; con la economía nueva los humanos
// suben unos 10 de media la primera temporada, así que los automáticos van casi fijos y algo por debajo del rival medio:
// lo que hace subir al club es lo que mejoran sus jugadores.
export const AUTO = { base: 62, sube: 0.15, tope: 3 };
export const mediaAuto = (semana, division) => Math.round(AUTO.base + Math.min(AUTO.tope, AUTO.sube * semana) + REFUERZO_AUTO * escalones(division));

const RIVALES = [
  ['Deportivo Bocadillo', '#c8102e', '#f2c200', 'rayas'], ['Real Sociedad Limitada', '#1d4fa3', '#ffffff', 'mitad'], ['Atlético Pachanga', '#d6202a', '#ffffff', 'rayas'],
  ['Unión Barrio Alto', '#0f8a3c', '#ffffff', 'banda'], ['CD Siempre Lunes', '#6a2c91', '#f2c200', 'liso'], ['Racing de la Siesta', '#7ec8f2', '#1d4fa3', 'franja'],
  ['Sporting Tapas', '#111111', '#f07a12', 'rayas'], ['Inter de Mareo', '#1d4fa3', '#111111', 'rayas'], ['Olímpico Caña', '#f2c200', '#111111', 'banda'],
  ['Rayo Resaca', '#ffffff', '#d6202a', 'banda'], ['Juventud Palillo', '#0f8a3c', '#f2c200', 'mitad'], ['Club Polvorones', '#7a1630', '#f2c200', 'liso'],
  ['Calamares FC', '#f07a12', '#ffffff', 'franja'], ['Recreativo Sobremesa', '#111111', '#ffffff', 'mitad'],
];
// Nivel de cada rival: media del once al empezar y cuánto mejora por semana (2 fuertes, 5 medios, 2 flojos)
// Con un partido por semana la temporada dura 18 semanas: suben menos por semana y con tope
// Desde el 8 dic (revisión del equilibrio) casi fijos por categoría: +0,15 por semana, como mucho +3 en la temporada
export const NIVELES_RIVAL = { fuerte: { base: 69, sube: 0.15, tope: 72 }, medio: { base: 64, sube: 0.15, tope: 67 }, flojo: { base: 59, sube: 0.15, tope: 62 } };
const REPARTO_NIVEL = ['fuerte', 'fuerte', 'medio', 'medio', 'medio', 'medio', 'medio', 'flojo', 'flojo'];
const FORMACIONES_RIVAL = Object.keys(FORMACIONES_11);

/** Los 9 rivales de una temporada: { id 'r0'…'r8', nombre, colores, patron, nivel, formacion, estilo, plantilla }. */
export function generarRivales(semilla, division) {
  const orden = [...RIVALES].sort((a, b) => hash(`${semilla}|${a[0]}`) - hash(`${semilla}|${b[0]}`)).slice(0, EQUIPOS_LIGA - 1);
  const niveles = [...REPARTO_NIVEL].sort((a, b) => hash(`${semilla}|nv|${a}${REPARTO_NIVEL.indexOf(a)}`) - hash(`${semilla}|nv|${b}`));
  return orden.map(([nombre, c1, c2, patron], i) => {
    const id = `r${i}`;
    const formacion = FORMACIONES_RIVAL[hash(`${semilla}|${id}|f`) % FORMACIONES_RIVAL.length];
    const sitios = FORMACIONES_11[formacion];
    // 11 titulares para sus sitios + 5 suplentes (portero, defensa, medio, extremo y delantero), cada uno con ±3 de media
    const dems = [...sitios.map((s) => s.d), 'POR', 'DFC', 'MC', 'EXT', 'DC'];
    const usados = new Set();
    const plantilla = dems.map((d, k) => ({ nombre: nombreUnico(`${semilla}|${id}|${k}`, usados), d, extra: (hash(`${semilla}|${id}|x${k}`) % 7) - 3 - (k >= 11 ? 2 : 0) }));
    return { id, nombre, colores: [c1, c2], patron, nivel: niveles[i] || 'medio', ...(division ? { division } : {}), formacion, estilo: TACTICAS[hash(`${semilla}|${id}|t`) % TACTICAS.length].id, plantilla };
  });
}
export const mediaRival = (nivel, semana, division) => {
  const n = NIVELES_RIVAL[nivel] || NIVELES_RIVAL.medio; const extra = REFUERZO_RIVAL * escalones(division);
  return Math.min(n.tope + extra, 99, Math.round(n.base + n.sube * semana + extra));
};

// ── Alineación del club ──
/** Asignación de máximo valor (método húngaro): matriz filas × columnas (columnas ≥ filas) → columna de cada fila. */
export function hungaro(valores) {
  const n = valores.length; const m = valores[0]?.length || 0;
  const maxV = Math.max(0, ...valores.flat().filter((v) => v > -1e5));
  const a = valores.map((fila) => fila.map((v) => maxV - v)); // a minimizar
  const u = new Array(n + 1).fill(0); const v = new Array(m + 1).fill(0); const p = new Array(m + 1).fill(0); const camino = new Array(m + 1).fill(0);
  for (let i = 1; i <= n; i += 1) {
    p[0] = i; let j0 = 0; const minv = new Array(m + 1).fill(Infinity); const usado = new Array(m + 1).fill(false);
    do {
      usado[j0] = true; const i0 = p[j0]; let delta = Infinity; let j1 = 0;
      for (let j = 1; j <= m; j += 1) if (!usado[j]) {
        const cur = a[i0 - 1][j - 1] - u[i0] - v[j];
        if (cur < minv[j]) { minv[j] = cur; camino[j] = j0; }
        if (minv[j] < delta) { delta = minv[j]; j1 = j; }
      }
      for (let j = 0; j <= m; j += 1) { if (usado[j]) { u[p[j]] += delta; v[j] -= delta; } else minv[j] -= delta; }
      j0 = j1;
    } while (p[j0] !== 0);
    do { const j1 = camino[j0]; p[j0] = p[j1]; j0 = j1; } while (j0);
  }
  const out = new Array(n).fill(-1);
  for (let j = 1; j <= m; j += 1) if (p[j]) out[p[j] - 1] = j - 1;
  return out;
}
/**
 * Once del club para una formación. `humanos` = [{ ref, nombre, posicion, secundaria, mejoras, … }];
 * `elegidos` = refs por sitio puestos por el capitán (null = automático). Los sitios sin humano los cubre un compañero
 * automático. Automático: en cada sitio el humano que más rinde, primero los sitios con menos candidatos naturales.
 * → { casillas: [{ sitio, d, x, y, rol, humano|null, media, encaje }], banquillo: [humanos], fuera: n }
 */
export function alinear(humanos, formacion, { elegidos = [], roles = [] } = {}) {
  const sitios = FORMACIONES_11[formacion11(formacion)];
  const libres = new Map(humanos.map((x) => [x.ref, x]));
  const casillas = sitios.map((s, i) => ({ sitio: i, d: s.d, x: s.x, y: s.y, rol: rolValido(s.d, roles[i]), humano: null }));
  // 1) los que ha puesto el capitán
  casillas.forEach((c, i) => { const r = elegidos[i]; if (r && libres.has(r)) { c.humano = libres.get(r); libres.delete(r); } });
  // 2) el resto, automático: reparto óptimo (método húngaro) entre los sitios libres y los humanos libres. Cada humano
  // solo puede ir a su principal o su secundaria (para ponerlo fuera de sitio, el capitán lo hace a mano); vale
  // más que juegue un humano que un automático (+20), y en su principal mejor que en la secundaria (la media ya lo dice).
  const filas = casillas.filter((c) => !c.humano && !elegidos[c.sitio]);
  const cols = [...libres.values()];
  if (filas.length && cols.length) {
    const BONO = 20;
    const valor = (c, x) => (encajeSitio(x, c.d) === 'fuera' ? -1e6 : mediaEnSitio(x, c.d) + BONO);
    const asig = hungaro(filas.map((c) => [...cols.map((x) => valor(c, x)), ...filas.map(() => 0)]));
    filas.forEach((c, i) => { const j = asig[i]; if (j < cols.length && valor(c, cols[j]) > 0) { c.humano = cols[j]; libres.delete(cols[j].ref); } });
  }
  for (const c of casillas) {
    c.media = c.humano ? mediaEnSitio(c.humano, c.d) : null;
    c.encaje = c.humano ? encajeSitio(c.humano, c.d) : null;
  }
  const banquillo = [...libres.values()].sort((a, b) => mediaEnSitio(b, b.posicion) - mediaEnSitio(a, a.posicion)).slice(0, MAX_SUPLENTES);
  return { formacion: formacion11(formacion), casillas, banquillo, fuera: casillas.filter((c) => c.encaje === 'fuera').length };
}

// ── Fichas para el simulador ──
// Del futbolista de la carrera al motor del partido: los 4 valores que usa (ataque, creación, defensa, portería) salen
// de sus atributos, y desde 80 algunos dan la habilidad especial equivalente (la misma que tienen los cracks de los
// cromos), con más peso cuanto más alto: así mejorar el regate o la cabeza se nota en el partido, no solo en la media.
// El físico también protege de las lesiones (60 → ×1, 90 → ×0,7, tope ×0,6)
export const riesgoFisico = (a) => Math.max(0.6, Math.min(1.2, 1 - ((a.fisico ?? 60) - 60) / 100));
const pondera = (a, w) => Math.round(Object.entries(w).reduce((t, [k, p]) => t + p * (a[k] ?? 50), 0));
export const atributosMotor = (a) => ({
  ataque: pondera(a, { tiro: 0.5, regate: 0.2, velocidad: 0.15, cabeza: 0.15 }),
  creacion: pondera(a, { pase: 0.45, vision: 0.4, regate: 0.15 }),
  defensa: pondera(a, { entrada: 0.45, colocacion: 0.4, velocidad: 0.05, cabeza: 0.1 }),
  porteria: a.porteria ?? 20,
});
// Habilidades especiales: desde el 7 dic se desbloquean (`carreraHabilidades.js`); `especialesCarrera` queda para quien
// no trae `fichas` (pruebas viejas): todas las de atributo desde 80, como antes
export { ESPECIAL_DE, UMBRAL_ESPECIAL } from './carreraHabilidades.js';
export function especialesCarrera(a, x = null) {
  if (x && 'fichas' in x) return espMotor(habilidadesDe(x.posicion, a, x.especiales ?? null, x.fichas));
  const out = [];
  for (const [attr, efecto] of Object.entries(ESPECIAL_DE_H)) {
    const v = a[attr] ?? 0;
    if (v >= UMBRAL_H) out.push([efecto, pesoAtributo(v)]);
  }
  return out.length ? out : undefined;
}
/** Jugador del motor a partir de un humano en un sitio. */
function jugadorHumano(x, c, extra = {}) {
  const a = atributosDe(x.posicion, x.mejoras);
  const forma = (extra.forma?.(x) ?? 0) - (extra.tocado ? MEDIA_TOCADO : 0);
  const energia = x.energia || 'normal';
  const motor = atributosMotor(a);
  return { id: `h:${x.ref}`, ref: x.ref, nombre: x.nombre, pos: LINEA[c.d], posNatural: LINEA[x.posicion], etiqueta: c.d, ataque: motor.ataque,
    media: Math.max(30, mediaConForma(c.media, forma + energiaDe(energia).media)), forma, energia, riesgoLesion: riesgoLesion(energia, x.entrenamiento, forma) * riesgoFisico(a),
    atributos: atributosMotor(a), carrera: a, esp: especialesCarrera(a, x), rol: c.rol, x: c.x, y: c.y, humano: true, avatar: x.avatar || null, ...(extra.tocado ? { tocado: true } : {}) };
}
/** Jugador automático (compañero o rival) con media `m` en la demarcación `d`. */
function jugadorAuto(nombre, d, m, extra = {}) {
  const base = { porteria: d === 'POR' ? m + 3 : 25, defensa: m - 6, creacion: m - 6, ataque: m - 6 };
  const fuerte = { POR: 'porteria', DFC: 'defensa', LAT: 'defensa', MCD: 'defensa', MC: 'creacion', MCO: 'creacion', EXT: 'ataque', DC: 'ataque' }[d];
  base[fuerte] = m + 4;
  for (const k of Object.keys(base)) base[k] = Math.min(MEDIA_MAX, base[k]);
  return { nombre, pos: LINEA[d], posNatural: LINEA[d], etiqueta: d, ataque: base.ataque, media: m, forma: 0, atributos: base, ...extra };
}
const puntuacion = (jugadores) => Math.round(jugadores.reduce((t, j) => t + (j.media || 60), 0) / Math.max(1, jugadores.length)) + PLUS_EQUIPO;

/** Ficha del club de amigos para una jornada (`semana` = semanas desde el inicio de la temporada). */
export function fichaClub(club, humanos, plan, semana, { numero = null, semilla = '', bajas = null, tocados = null } = {}) {
  // Bajas (roja, lesión o ciclo de amarillas del partido anterior): no se pueden alinear
  const disponibles = bajas ? humanos.filter((x) => !bajas.has(x.ref)) : humanos;
  const formaDe = numero ? (x) => formaCarrera(semilla, numero, x.ref, x.entrenamiento) : () => 0;
  const al = alinear(disponibles, plan?.formacion, { elegidos: plan?.puestos || [], roles: plan?.roles || [] });
  const ma = mediaAuto(semana, club.division);
  const usados = new Set(humanos.flatMap((x) => [x.nombre, String(x.nombre).split(' ').slice(-1)[0]]));
  const jugadores = al.casillas.map((c, i) => (c.humano ? jugadorHumano(c.humano, c, { forma: formaDe, tocado: tocados?.has(c.humano.ref) })
    : jugadorAuto(nombreUnico(`${club.id}|auto|${i}`, usados), c.d, ma, { rol: c.rol, x: c.x, y: c.y, auto: true })));
  const suplentes = al.banquillo.map((x) => {
    const m = mediaEnSitio(x, x.posicion); const a = atributosDe(x.posicion, x.mejoras);
    const forma = formaDe(x) - (tocados?.has(x.ref) ? MEDIA_TOCADO : 0); const energia = x.energia || 'normal';
    return { id: `h:${x.ref}`, ref: x.ref, nombre: x.nombre, pos: LINEA[x.posicion], etiqueta: x.posicion, ataque: atributosMotor(a).ataque, media: Math.max(30, mediaConForma(m, forma + energiaDe(energia).media)),
      forma, energia, riesgoLesion: riesgoLesion(energia, x.entrenamiento, forma) * riesgoFisico(a), atributos: atributosMotor(a), carrera: a, esp: especialesCarrera(a, x), humano: true, ...(tocados?.has(x.ref) ? { tocado: true } : {}) };
  });
  // Siempre hay un portero y un jugador de campo automáticos en el banquillo si faltan
  if (!suplentes.some((s) => s.pos === 'POR') && suplentes.length < MAX_SUPLENTES) suplentes.push(jugadorAuto(nombreUnico(`${club.id}|sup|por`, usados), 'POR', ma - 3, { auto: true }));
  while (suplentes.length < 3) suplentes.push(jugadorAuto(nombreUnico(`${club.id}|sup|${suplentes.length}`, usados), ['DFC', 'MC', 'DC'][suplentes.length % 3], ma - 3, { auto: true }));
  const lanzador = plan?.lanzador && jugadores.some((j) => j.ref === plan.lanzador) ? `h:${plan.lanzador}` : null;
  const planB = plan?.planB && plan.planB.tactica !== (plan?.tactica || 'equilibrada') ? { ...plan.planB, encaje: 55 } : null;
  return { id: 'club', nombre: club.nombre, escudo: escudoDe(club), formacion: al.formacion, tactica: plan?.tactica || 'equilibrada', habilidades: {},
    puntuacion: puntuacion(jugadores), jugadores, suplentes, encaje: 55, moral: 50, fuera: al.fuera,
    ...(lanzador ? { lanzador } : {}), ...(planB ? { planB } : {}) };
}
/** Ficha de un rival automático para una jornada (su táctica cambia por jornada; a veces la de su estilo). */
export function fichaRival(r, semana, jornada, semilla) {
  const m = mediaRival(r.nivel, semana, r.division);
  const sitios = FORMACIONES_11[r.formacion];
  const jugadores = sitios.map((s, i) => jugadorAuto(r.plantilla[i].nombre, s.d, Math.max(40, mediaConForma(m, r.plantilla[i].extra)), { rol: rolPorDefecto(s.d), x: s.x, y: s.y }));
  const suplentes = r.plantilla.slice(11).map((p) => jugadorAuto(p.nombre, p.d, Math.max(40, mediaConForma(m, p.extra))));
  const tactica = azar(`${semilla}|${r.id}|${jornada}|t`) < 0.6 ? r.estilo : TACTICAS[hash(`${semilla}|${r.id}|${jornada}`) % TACTICAS.length].id;
  return { id: r.id, nombre: r.nombre, escudo: escudoDe(r), formacion: r.formacion, tactica, habilidades: {}, puntuacion: puntuacion(jugadores), jugadores, suplentes, encaje: 55, moral: 50 };
}
export const siglas = (nombre) => String(nombre || '').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Z ]/g, '').split(' ')
  .filter((p) => p && !['DE', 'DEL', 'LA', 'EL', 'LOS', 'CD', 'FC'].includes(p)).slice(0, 3).map((p) => p[0]).join('') || 'FC';
// 12 dic: con el escudo subido (`escudoImg`) también en las fichas del partido (antes solo se veía en Mi club y la tabla)
// Escudos ilustrados de los rivales (17 dic, del usuario): `public/escudos-carrera/<archivo>.webp`, por nombre del rival.
// Se añade una línea por cada escudo nuevo; los rivales sin dibujo siguen con el generado con sus colores.
export const ESCUDOS_RIVALES = {
  'Racing de la Siesta': 'racing-de-la-siesta', 'Olímpico Caña': 'olimpico-cana', 'Recreativo Sobremesa': 'recreativo-sobremesa',
  'Inter de Mareo': 'inter-de-mareo', 'CD Siempre Lunes': 'cd-siempre-lunes', 'Sporting Tapas': 'sporting-tapas',
  'Club Polvorones': 'club-polvorones', 'Real Sociedad Limitada': 'real-sociedad-limitada', 'Unión Barrio Alto': 'union-barrio-alto',
};
const escudoRival = (e) => (/^r\d+$/.test(String(e.id || '')) && ESCUDOS_RIVALES[e.nombre] ? `/escudos-carrera/${ESCUDOS_RIVALES[e.nombre]}.webp` : null);
export const escudoDe = (e) => ({ siglas: siglas(e.nombre), colores: e.colores || ['#d6202a', '#ffffff'], patron: e.patron || 'liso', nombre: e.nombre, url: e.escudoUrl || urlImagen(e.escudoImg) || escudoRival(e) });

/** Nombre de una demarcación para la pantalla. */
export const nombreDemarcacion = (d) => NOMBRE_POSICION[d] || d;
export { DEMARCACIONES };
