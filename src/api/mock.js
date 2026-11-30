// Adaptador de DEMOSTRACIÓN: el juego completo en el navegador, con localStorage.
// Mismo contrato que el servidor (ver CLAUDE.md, «API del juego»): cada función devuelve el estado
// listo para pintar. Aquí los datos van en el bundle; en producción solo los sirve el servidor.

import { JUGADORES, NOMBRES_BUSCADOR } from '../data/jugadores-demo.js';
import { club } from '../data/clubes.js';
import { LOGROS } from './logros-catalogo.js';
import { ErrorJuego } from './errores.js';
import { hoyMadrid, normalizar, horaMadrid } from '../lib/format.js';
import { leer, guardar, borrar } from '../lib/storage.js';

export const nombre = 'mock';

export const NIVELES = ['facil', 'normal', 'dificil', 'leyenda'];
export const MAX_INTENTOS = 6;
const PRIMER_DIA = '2026-12-01';
const PISTAS = [
  { tipo: 'posicion', etiqueta: 'Posición' },
  { tipo: 'nacionalidad', etiqueta: 'Nacionalidad' },
  { tipo: 'decada', etiqueta: 'Década de nacimiento' },
  { tipo: 'seleccion', etiqueta: 'Selección' },
  { tipo: 'iniciales', etiqueta: 'Iniciales' },
];
const RAREZA = { facil: 'bronce', normal: 'plata', dificil: 'oro', leyenda: 'leyenda' };

const espera = (ms = 120) => new Promise((r) => setTimeout(r, ms));
const simular = () => {
  try { return new URLSearchParams(window.location.search).get('simular'); } catch { return null; }
};

// ── Calendario ──
function diasDesde(a, b) {
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}
function sumarDias(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
function numeroReto(fecha) {
  return Math.max(1, diasDesde(PRIMER_DIA, fecha) + 1);
}
function jugadorDelDia(nivel, fecha) {
  const pool = JUGADORES.filter((j) => j.nivel === nivel);
  const n = diasDesde('2026-01-01', fecha);
  return pool[((n % pool.length) + pool.length) % pool.length];
}

// ── Almacenamiento ──
const partidas = () => leer('demo.partidas', {});
const guardarPartidas = (p) => guardar('demo.partidas', p);
const clave = (fecha, nivel) => `${fecha}:${nivel}`;

function partida(fecha, nivel) {
  return partidas()[clave(fecha, nivel)] || { intentos: [], estado: 'jugando' };
}

// ── Pintado del estado ──
function decada(anio) {
  return `Años ${String(Math.floor(anio / 10) * 10).slice(2)}`;
}
function iniciales(nombreCompleto) {
  return nombreCompleto.split(/\s+/).map((p) => `${p[0]}.`).join(' ');
}
function valorPista(tipo, j) {
  switch (tipo) {
    case 'posicion': return { valor: j.posicion };
    case 'nacionalidad': return { valor: j.nacionalidad.pais, bandera: j.nacionalidad.bandera };
    case 'decada': return { valor: decada(j.nacimiento) };
    case 'seleccion': return { valor: `${j.seleccion.pais} · ${j.seleccion.partidos} partidos` };
    case 'iniciales': return { valor: iniciales(j.nombre) };
    default: return { valor: '' };
  }
}

/** Tramo de trayectoria según lo que deja ver cada nivel. */
function tramo(t, nivel, completo) {
  const c = club(t.club);
  const escudo = { siglas: c.siglas, colores: c.colores, patron: c.patron, nombre: completo || nivel === 'facil' ? c.nombre : null };
  const base = { escudo, cedido: !!t.cedido };
  if (completo || nivel === 'facil') return { ...base, club: c.nombre, desde: t.desde, hasta: t.hasta };
  if (nivel === 'normal') return { ...base, desde: t.desde, hasta: t.hasta };
  if (nivel === 'dificil') return base;
  return { escudo: { ...escudo }, cedido: false }; // leyenda: solo el escudo
}

function pintar(fecha, nivel, p, extra = {}) {
  const j = jugadorDelDia(nivel, fecha);
  const terminada = p.estado !== 'jugando';
  const fallos = p.intentos.filter((i) => !i.acierto).length;
  const visibles = nivel === 'leyenda' && !terminada
    ? Math.min(j.trayectoria.length, 1 + fallos)
    : j.trayectoria.length;
  const desbloqueadas = terminada ? PISTAS.length : Math.min(PISTAS.length, fallos);

  const estado = {
    reto: { id: clave(fecha, nivel), nivel, fecha, numero: numeroReto(fecha) },
    estado: p.estado,
    max: MAX_INTENTOS,
    intentos: p.intentos.map(({ nombre: n, acierto }) => ({ nombre: n, acierto })),
    trayectoria: j.trayectoria.slice(0, visibles).map((t) => tramo(t, nivel, false)),
    clubesOcultos: nivel === 'leyenda' && !terminada ? null : 0,
    pistas: PISTAS.map((x, i) => (i < desbloqueadas ? { ...x, ...valorPista(x.tipo, j) } : { ...x, bloqueada: true })),
    ...extra,
  };
  if (terminada) {
    estado.final = {
      jugador: {
        nombre: j.nombre,
        posicion: j.posicion,
        nacionalidad: j.nacionalidad,
        nacimiento: j.nacimiento,
        seleccion: j.seleccion,
        trayectoria: j.trayectoria.map((t) => tramo(t, nivel, true)),
      },
      dato: j.dato,
      cromo: p.estado === 'ganado'
        ? { rareza: RAREZA[nivel], aLaPrimera: p.intentos.length === 1 }
        : null,
    };
  }
  const s = calcularStats();
  estado.racha = s.racha;
  estado.mejorRacha = s.mejorRacha;
  return estado;
}

function comprobarFecha(fecha) {
  const hoy = hoyMadrid();
  const f = fecha || hoy;
  if (f > hoy) throw new ErrorJuego('No hay reto para ese día', { tipo: 'sin_reto' });
  return f;
}

// ── API ──
export async function empezarReto(nivel, fecha) {
  await espera(simular() === 'lento' ? 2500 : 150);
  if (simular() === 'error') throw new ErrorJuego('Fallo simulado', { tipo: 'servidor' });
  if (simular() === 'sin_reto') throw new ErrorJuego('No hay reto para hoy', { tipo: 'sin_reto' });
  if (!NIVELES.includes(nivel)) throw new ErrorJuego('Nivel desconocido', { tipo: 'sin_reto' });
  const f = comprobarFecha(fecha);
  return pintar(f, nivel, partida(f, nivel));
}

export async function responder(retoId, { id, texto } = {}) {
  await espera();
  const [fecha, nivel] = String(retoId).split(':');
  const todas = partidas();
  const p = todas[retoId] || { intentos: [], estado: 'jugando' };
  if (p.estado !== 'jugando') throw new ErrorJuego('La partida ya ha terminado', { tipo: 'terminada' });

  const nombreDicho = String(texto || id || '').trim().slice(0, 60);
  if (!nombreDicho) throw new ErrorJuego('Escribe un jugador', { tipo: 'vacio' });
  const n = normalizar(nombreDicho);
  if (p.intentos.some((i) => normalizar(i.nombre) === n)) {
    throw new ErrorJuego('Ya lo has probado', { tipo: 'repetido' });
  }
  const j = jugadorDelDia(nivel, fecha);
  const acierto = n === normalizar(j.nombre) || (j.alias || []).some((a) => normalizar(a) === n);
  p.intentos.push({ nombre: nombreDicho, acierto, hora: horaMadrid() });
  if (acierto) p.estado = 'ganado';
  else if (p.intentos.length >= MAX_INTENTOS) p.estado = 'perdido';
  todas[retoId] = p;
  guardarPartidas(todas);

  let logrosPartida = [];
  if (p.estado !== 'jugando') {
    if (acierto) guardarCromo(j, nivel, fecha, p.intentos.length === 1);
    logrosPartida = evaluarLogros();
  }
  return pintar(fecha, nivel, p, { ultimo: { acierto }, logrosPartida });
}

function guardarCromo(j, nivel, fecha, aLaPrimera) {
  const cromos = leer('demo.cromos', []);
  cromos.push({ jugador: j.id, nombre: j.nombre, rareza: RAREZA[nivel], aLaPrimera, fecha });
  guardar('demo.cromos', cromos);
}

/** Cromos ganados (base del futuro álbum). */
export async function misCromos() {
  return leer('demo.cromos', []);
}

// ── Estadísticas ──
function calcularStats() {
  const todas = partidas();
  const hoy = hoyMadrid();
  const porNivel = Object.fromEntries(NIVELES.map((n) => [n, {
    jugadas: 0, ganadas: 0, racha: 0, mejorRacha: 0, distribucion: [0, 0, 0, 0, 0, 0, 0],
  }]));
  const diasConAcierto = new Set();
  let jugadas = 0;
  let ganadas = 0;

  const claves = Object.keys(todas).sort();
  for (const k of claves) {
    const [fecha, nivel] = k.split(':');
    const p = todas[k];
    if (p.estado === 'jugando' || !porNivel[nivel]) continue;
    const s = porNivel[nivel];
    s.jugadas += 1;
    jugadas += 1;
    if (p.estado === 'ganado') {
      s.ganadas += 1;
      ganadas += 1;
      s.distribucion[p.intentos.length - 1] += 1;
      diasConAcierto.add(fecha);
    } else {
      s.distribucion[6] += 1;
    }
  }
  // Racha por nivel: aciertos seguidos en días consecutivos (un fallo o un día sin jugar la corta;
  // el día de hoy sin jugar aún no la corta).
  for (const nivel of NIVELES) {
    const s = porNivel[nivel];
    const fechas = claves.filter((k) => k.endsWith(`:${nivel}`)).map((k) => k.split(':')[0]);
    let racha = 0;
    let mejor = 0;
    let anterior = null;
    for (const f of fechas) {
      const p = todas[clave(f, nivel)];
      if (p.estado === 'jugando') continue;
      if (p.estado === 'ganado') {
        racha = anterior && diasDesde(anterior, f) === 1 ? racha + 1 : 1;
        anterior = f;
      } else {
        racha = 0;
        anterior = null;
      }
      mejor = Math.max(mejor, racha);
    }
    if (anterior && diasDesde(anterior, hoy) > 1) racha = 0;
    s.racha = racha;
    s.mejorRacha = mejor;
  }
  // Racha global: días seguidos con al menos un acierto.
  const dias = [...diasConAcierto].sort();
  let racha = 0;
  let mejorRacha = 0;
  for (let i = 0; i < dias.length; i += 1) {
    racha = i > 0 && diasDesde(dias[i - 1], dias[i]) === 1 ? racha + 1 : 1;
    mejorRacha = Math.max(mejorRacha, racha);
  }
  const ultimo = dias[dias.length - 1];
  if (!ultimo || diasDesde(ultimo, hoy) > 1) racha = 0;

  // Partidas por día, para las medallas de hat-trick y póker.
  const aciertosPorDia = {};
  for (const k of claves) {
    if (todas[k].estado === 'ganado') {
      const f = k.split(':')[0];
      aciertosPorDia[f] = (aciertosPorDia[f] || 0) + 1;
    }
  }
  const intentosGanados = claves.filter((k) => todas[k].estado === 'ganado').map((k) => todas[k].intentos);
  return {
    jugadas, ganadas, racha, mejorRacha, porNivel,
    porcentaje: jugadas ? Math.round((ganadas / jugadas) * 100) : 0,
    _metricas: {
      aciertos: ganadas,
      mejor_racha: mejorRacha,
      a_la_primera: intentosGanados.filter((i) => i.length === 1).length,
      en_el_descuento: intentosGanados.filter((i) => i.length === MAX_INTENTOS).length,
      max_aciertos_dia: Math.max(0, ...Object.values(aciertosPorDia)),
      aciertos_dificil: porNivel.dificil.ganadas,
      aciertos_leyenda: porNivel.leyenda.ganadas,
      de_madrugada: intentosGanados.filter((i) => {
        const h = Number(String(i[i.length - 1]?.hora || '12').slice(0, 2));
        return h < 6;
      }).length,
    },
  };
}

export async function misEstadisticas() {
  await espera(60);
  const { _metricas, ...s } = calcularStats();
  s.medallas = leer('demo.logros', []).length;
  return s;
}

/** Estado de hoy por nivel sin crear partidas: { facil: 'ganado' | 'perdido' | 'jugando' | undefined, … } */
export async function estadosDeHoy() {
  const hoy = hoyMadrid();
  const todas = partidas();
  return Object.fromEntries(NIVELES.map((n) => {
    const p = todas[clave(hoy, n)];
    return [n, p ? { estado: p.estado, intentos: p.intentos.length } : undefined];
  }));
}

// ── Medallas ──
function evaluarLogros() {
  const { _metricas: m } = calcularStats();
  const tengo = leer('demo.logros', []);
  const ids = new Set(tengo.map((l) => l.id));
  const nuevos = [];
  for (const l of LOGROS) {
    if (ids.has(l.id)) continue;
    if ((m[l.metrica] || 0) >= l.umbral) {
      const ganado = { id: l.id, conseguido_at: new Date().toISOString() };
      tengo.push(ganado);
      nuevos.push({ ...l, ...ganado });
    }
  }
  guardar('demo.logros', tengo);
  return nuevos;
}

export async function misLogros() {
  await espera(60);
  const { _metricas: m } = calcularStats();
  const tengo = Object.fromEntries(leer('demo.logros', []).map((l) => [l.id, l.conseguido_at]));
  return LOGROS.map((l) => {
    const conseguido = tengo[l.id] || null;
    if (l.secreta && !conseguido) {
      return { id: l.id, nombre: '???', descripcion: 'Medalla secreta', icono: 'circle-help', secreta: true, conseguido_at: null };
    }
    return { ...l, progreso: Math.min(m[l.metrica] || 0, l.umbral), conseguido_at: conseguido };
  });
}

// ── Autocompletado ──
const CATALOGO = [...new Set(NOMBRES_BUSCADOR)].map((n) => ({ id: normalizar(n).replace(/ /g, '-'), nombre: n, clave: normalizar(n) }));

export async function buscarFuente(q) {
  await espera(80);
  if (simular() === 'limite') throw new ErrorJuego('Demasiadas búsquedas', { tipo: 'limite', estado: 429 });
  const n = normalizar(q);
  const resultados = CATALOGO
    .filter((c) => c.clave.split(' ').some((p) => p.startsWith(n)) || c.clave.startsWith(n) || (n.length >= 4 && c.clave.includes(n)))
    .slice(0, 8)
    .map(({ id, nombre: nom }) => ({ id, nombre: nom }));
  return { resultados };
}

export function reiniciarDemo() {
  ['demo.partidas', 'demo.cromos', 'demo.logros'].forEach(borrar);
}

/** Solo para pruebas: días anteriores con un estado, para ver rachas en la demo. */
export function _sembrar(dias = 3) {
  const todas = partidas();
  const hoy = hoyMadrid();
  for (let i = dias; i >= 1; i -= 1) {
    const f = sumarDias(hoy, -i);
    const j = jugadorDelDia('facil', f);
    todas[clave(f, 'facil')] = { estado: 'ganado', intentos: [{ nombre: j.nombre, acierto: true, hora: '12:00' }] };
  }
  guardarPartidas(todas);
}
