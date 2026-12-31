// Adaptador de DEMOSTRACIÓN: el juego completo en el navegador, con localStorage.
// Mismo contrato que el servidor (ver CLAUDE.md, «API del juego»): cada función devuelve el estado
// listo para pintar. Aquí los datos van en el bundle; en producción solo los sirve el servidor.

import { retar, responder as responderReto, retirar, ponerTactica } from '../logica/amistosos.js';
import { JUGADORES, NOMBRES_BUSCADOR } from '../data/jugadores-demo.js';
import { club } from '../data/clubes.js';
import { LOGROS } from './logros-catalogo.js';
import { CLUBES } from '../data/clubes.js';
import { crearServicio, listaFavoritas } from '../logica/servicio.js';
import { lunesDe, cromosDeSemana, elegirSobre, sobresDe, pistasDesdeDe, pistasAbiertas, leyendaDura, SOBRES_LEYENDA_POR_INTENTO, cierreDe } from '../logica/equipo.js';
import { rarezaJugador, mediaFijada, mediaBase, SELLO_CONSUELO } from '../logica/atributos.js';
import { copias, cambioValido } from '../logica/fichajes.js';
import { avatarAlAzar } from '../logica/avatarEntrenador.js';
import { avatarDe, clubPrincipal } from '../logica/avatar.js';
import { repartoAuto } from '../logica/carrera.js';
import { ErrorJuego } from './errores.js';
import { hoyMadrid, normalizar, horaMadrid } from '../lib/format.js';
import { leer, guardar, borrar } from '../lib/storage.js';

export const nombre = 'mock';

import { NIVELES, MAX_INTENTOS } from './constantes.js';
import { cuentasApoyo } from '../logica/apoyo.js';

export { NIVELES, MAX_INTENTOS };
const PRIMER_DIA = '2026-11-30';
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
  const desde = pistasDesdeDe(nivel, fecha); // Leyenda desde el 5 dic: la primera pista en el 4.º fallo
  const desbloqueadas = terminada ? PISTAS.length : Math.min(PISTAS.length, pistasAbiertas(nivel, fecha, fallos, j.trayectoria.length));

  const estado = {
    reto: { id: clave(fecha, nivel), nivel, fecha, numero: numeroReto(fecha), pistasDesde: desde, sobresPorIntentos: leyendaDura(nivel, fecha) ? SOBRES_LEYENDA_POR_INTENTO : null },
    estado: p.estado,
    max: MAX_INTENTOS,
    intentos: p.intentos.map(({ nombre: n, acierto }) => ({ nombre: n, acierto })),
    trayectoria: j.trayectoria.slice(0, visibles).map((t) => tramo(t, nivel, false)),
    clubesOcultos: nivel === 'leyenda' && !terminada ? null : 0,
    pistas: PISTAS.map((x, i) => (i < desbloqueadas ? { ...x, ...valorPista(x.tipo, j) } : { ...x, bloqueada: true })),
    ...extra,
  };
  if (terminada) {
    const sobres = leer('demo.cromos', []).filter((c) => c.origen === 'sobre' && c.reto === clave(fecha, nivel));
    estado.final = {
      jugador: {
        id: j.id,
        nombre: j.nombre,
        posicion: j.posicion,
        nacionalidad: j.nacionalidad,
        nacimiento: j.nacimiento,
        seleccion: j.seleccion,
        trayectoria: j.trayectoria.map((t) => tramo(t, nivel, true)),
        avatar: avatarDe(j, club(clubPrincipal(j))),
      },
      dato: j.dato,
      cromo: p.estado === 'ganado'
        ? { jugador: j.id, rareza: rarezaJugador(CATALOGO_DEMO.futbolistas[j.id]), nivel, aLaPrimera: p.intentos.length === 1, intentos: p.intentos.length }
        : null,
      sobre: sobres[0] ? { jugador: sobres[0].jugador, rareza: sobres[0].rareza } : null,
      sobres: sobres.map((x) => ({ jugador: x.jugador, rareza: x.rareza })),
      consuelo: (() => { const k = leer('demo.cromos', []).find((c) => c.origen === 'consuelo' && c.reto === clave(fecha, nivel)); return k ? { jugador: k.jugador, rareza: k.rareza } : null; })(),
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
  // Un solo reto al día: al abrir un nivel, los demás se cierran hasta mañana (?simular=todos lo salta, solo para pruebas).
  const todas = partidas();
  const otro = NIVELES.find((n) => n !== nivel && todas[clave(f, n)]);
  if (otro && simular() !== 'todos') throw new ErrorJuego(`Hoy ya has elegido el nivel ${otro}`, { tipo: 'ya_elegido' });
  if (!todas[clave(f, nivel)]) { todas[clave(f, nivel)] = { intentos: [], estado: 'jugando' }; guardarPartidas(todas); }
  return pintar(f, nivel, partida(f, nivel));
}

export async function responder(retoId, { id, texto, salio = false } = {}) {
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
  if (salio) p.salio = true;
  p.intentos.push({ nombre: nombreDicho, acierto, hora: horaMadrid() });
  if (acierto) p.estado = 'ganado';
  else if (p.intentos.length >= MAX_INTENTOS) p.estado = 'perdido';
  todas[retoId] = p;
  guardarPartidas(todas);

  let logrosPartida = [];
  if (p.estado !== 'jugando') {
    if (acierto) guardarCromo(j, nivel, fecha, p.intentos.length, p.salio);
    else guardarConsuelo(j, nivel, fecha);
    logrosPartida = evaluarLogros();
  }
  return pintar(fecha, nivel, p, { ultimo: { acierto }, logrosPartida });
}

function guardarCromo(j, nivel, fecha, intentos, salio) {
  const cromos = leer('demo.cromos', []);
  const reto = clave(fecha, nivel);
  cromos.push({ id: `c${Date.now()}${cromos.length}`, jugador: j.id, rareza: rarezaJugador(CATALOGO_DEMO.futbolistas[j.id]), nivel, aLaPrimera: intentos === 1, intentos, fecha, origen: 'reto', reto, creado: reloj().toISOString(), ...(salio ? { sinExtra: true } : {}) });
  // Sobre de regalo: un cromo al azar de un reto ya pasado o ya terminado (nunca de uno por jugar),
  // con más probabilidad de portero o defensa si esa semana faltan (sobreRellenaHuecos).
  const hoy = hoyMadrid();
  const hechas = partidas();
  const pool = new Set();
  for (let f = PRIMER_DIA; f <= hoy; f = sumarDias(f, 1)) {
    for (const n of NIVELES) if (f < hoy || (hechas[clave(f, n)] && hechas[clave(f, n)].estado !== 'jugando')) pool.add(jugadorDelDia(n, f).id);
  }
  pool.delete(j.id);
  // Cuántos sobres según el nivel (SOBRES_POR_NIVEL: Fácil ninguno, Leyenda dos); el segundo, de otro futbolista
  for (let n = 0; n < sobresDe(nivel, fecha, intentos); n += 1) {
    const lista = [...pool];
    if (!lista.length) break;
    const posicionDe = (id) => JUGADORES.find((x) => x.id === id)?.posicion;
    const rarezaDe = (id) => rarezaJugador(CATALOGO_DEMO.futbolistas[id]);
    const elegido = elegirSobre(lista, { nivel, rarezaDe, posicionDe, deSemana: cromosDeSemana(cromos, lunesDe(fecha)), tiene: new Set(cromos.map((c) => c.jugador)) });
    pool.delete(elegido);
    cromos.push({ id: `s${Date.now()}${cromos.length}`, jugador: elegido, rareza: rarezaDe(elegido), nivel, aLaPrimera: false, fecha, origen: 'sobre', reto, creado: reloj().toISOString() });
  }
  guardar('demo.cromos', cromos);
}

/** Cromo de consolación al fallar (4 dic): un bronce de 76-80 de un reto ya pasado o terminado, con sello −6 (como _elegir_consuelo). */
function guardarConsuelo(j, nivel, fecha) {
  const cromos = leer('demo.cromos', []);
  const hoy = hoyMadrid();
  const hechas = partidas();
  const pool = new Set();
  for (let f = PRIMER_DIA; f <= hoy; f = sumarDias(f, 1)) {
    for (const n of NIVELES) if (f < hoy || (hechas[clave(f, n)] && hechas[clave(f, n)].estado !== 'jugando')) pool.add(jugadorDelDia(n, f).id);
  }
  pool.delete(j.id);
  const fut = (id) => CATALOGO_DEMO.futbolistas[id];
  const media = (id) => mediaFijada(fut(id)) ?? mediaBase(fut(id));
  const bronces = [...pool].filter((id) => rarezaJugador(fut(id)) === 'bronce');
  if (!bronces.length) return;
  const tiene = new Set(cromos.map((c) => c.jugador));
  const orden = (id) => (media(id) >= SELLO_CONSUELO.mediaMin && media(id) <= SELLO_CONSUELO.mediaMax ? 0 : 2) + (tiene.has(id) ? 1 : 0);
  const mejor = Math.min(...bronces.map(orden));
  const opciones = bronces.filter((id) => orden(id) === mejor);
  const elegido = opciones[Math.floor(Math.random() * opciones.length)];
  cromos.push({ id: `k${Date.now()}${cromos.length}`, jugador: elegido, rareza: 'bronce', nivel, aLaPrimera: false, fecha, origen: 'consuelo', reto: clave(fecha, nivel), creado: reloj().toISOString() });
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
      leyenda_a_la_primera: claves.filter((k) => k.endsWith(':leyenda') && k.slice(0, 10) >= '2026-12-29' && todas[k].estado === 'ganado' && todas[k].intentos.length === 1).length,
      aciertos_sin_salir: claves.filter((k) => todas[k].estado === 'ganado' && !todas[k].salio && k.slice(0, 10) >= '2026-12-29').length,
      consuelos: claves.filter((k) => todas[k].estado === 'perdido').length,
      aciertos_dificil: porNivel.dificil.ganadas,
      aciertos_leyenda: porNivel.leyenda.ganadas,
      niveles_acertados: NIVELES.filter((n) => porNivel[n].ganadas > 0).length,
      de_madrugada: intentosGanados.filter((i) => {
        const h = Number(String(i[i.length - 1]?.hora || '12').slice(0, 2));
        return h < 6;
      }).length,
      de_fiesta: claves.filter((k) => todas[k].estado === 'ganado' && FIESTAS.includes(k.slice(5, 10))).length,
      partidas_jugadas: jugadas,
      ...metricasColeccion(),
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
const FIESTAS = ['12-24', '12-25', '12-31', '01-01', '01-06'];

/** Métricas del álbum, el club y las ligas (las mismas que futrack._metricas en el servidor). */
function metricasColeccion() {
  const cromos = leer('demo.cromos', []);
  const distintos = (lista) => new Set(lista.map((c) => c.jugador)).size;
  const ent = leer('demo.entrenador', null);
  const ligas = ligasDemo().filter((l) => (l.miembros || []).some((m) => m.jugador === YO));
  const premiosDe = (tipo) => leer('demo.premios', []).filter((p) => p.tipo === tipo).length;
  const mio = (l) => l.miembros.find((m) => m.jugador === YO)?.equipo;
  return {
    cromos_distintos: new Set([...cromos.map((c) => c.jugador), ...leer('demo.cedidos', []).map((x) => x.futbolista)]).size, // los cambiados en el mercado siguen contando
    cromos_leyenda: distintos(cromos.filter((c) => c.rareza === 'leyenda')),
    rarezas_distintas: new Set(cromos.map((c) => c.rareza)).size,
    sobres: cromos.filter((c) => c.origen === 'sobre').length,
    repetidos: cromos.length - distintos(cromos),
    equipos_guardados: Object.values(leer('demo.equipos', {})).filter((e) => (e?.alineacion || []).some(Boolean)).length,
    club_creado: ent?.nombre && ent?.club ? 1 : 0,
    ligas_unidas: ligas.length,
    ligas_creadas: ligas.filter((l) => l.creador === YO).length,
    titulos: ligas.reduce((n, l) => n + (l.palmares || []).filter((x) => x.campeon === mio(l)).length, 0),
    fichajes: (leer('demo.fichajes', {}).propuestas || []).filter((p) => p.estado === 'aceptada').length,
    reciclajes: leer('demo.reciclajes', []).length,
    charlas: leer('demo.charlas', []).filter((c) => c.jugador === YO).length,
    amistosos_jugados: leer('demo.amistosos', []).filter((a) => a.datos && (a.de === YO || a.para === YO)).length,
    duelos_ganados: premiosDe('duelo'),
    quinielas_exactas: premiosDe('quiniela'),
    copas: premiosDe('copa'),
    jugadores_semana: leer('demo.jugadoresSemana', []).filter((x) => x.futbolista).length,
  };
}

/** Páginas del álbum completas (necesitan el catálogo: en el servidor las cuenta la API). */
async function metricasExtra() {
  const album = await servicio.album(YO).catch(() => null);
  const liga = await servicio.metricasLogros(YO).catch(() => ({}));
  return { paginas_completas: (album?.clubes || []).filter((c) => c.completo).length, ...liga };
}

function evaluarLogros(extra = {}) {
  const m = { ...calcularStats()._metricas, ...extra };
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

/** Vitrina: concede lo que no depende de un reto (álbum, club, ligas) y marca las recién ganadas con `nueva`. */
export async function misLogros() {
  await espera(60);
  const extra = await metricasExtra();
  const nuevas = new Set(evaluarLogros(extra).map((l) => l.id));
  const m = { ...calcularStats()._metricas, ...extra };
  const tengo = Object.fromEntries(leer('demo.logros', []).map((l) => [l.id, l.conseguido_at]));
  return LOGROS.map((l) => {
    const conseguido = tengo[l.id] || null;
    if (l.secreta && !conseguido) {
      return { id: l.id, nombre: '???', descripcion: 'Medalla secreta', icono: 'circle-help', secreta: true, categoria: l.categoria, grado: l.grado, conseguido_at: null };
    }
    return { ...l, progreso: Math.min(m[l.metrica] || 0, l.umbral), conseguido_at: conseguido, ...(nuevas.has(l.id) ? { nueva: true } : {}) };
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
    .sort((a, b) => b.clave.startsWith(n) - a.clave.startsWith(n) || a.clave.localeCompare(b.clave))
    .slice(0, 30)
    .map(({ id, nombre: nom }) => ({ id, nombre: nom }));
  return { resultados };
}

export function reiniciarDemo() {
  ['demo.partidas', 'demo.cromos', 'demo.logros', 'demo.equipos', 'demo.ligas', 'demo.entrenador', 'demo.fichajes', 'demo.fichajes.rivales', 'demo.cedidos', 'demo.charlas', 'demo.favorita', 'demo.jugadoresSemana', 'demo.quinielas', 'demo.premios', 'demo.reciclajes', 'demo.inocentes', 'demo.carrera', 'demo.carreraJornadas', 'demo.carreraDecisiones'].forEach(borrar);
}

// ── Álbum, equipo de la semana y ligas (lógica común en src/logica/servicio.js) ──
const CATALOGO_DEMO = {
  futbolistas: Object.fromEntries(JUGADORES.map((j) => [j.id, j])),
  clubes: Object.fromEntries(Object.entries(CLUBES).map(([id, c]) => [id, { ...c }])),
};
const YO = 'yo';
/** Sobre de premio de la demo (jugador de la semana, duelo, quiniela): como el de un reto Normal. */
function sobrePremioDemo() {
    const hoy = hoyMadrid();
    // El domingo después del cierre el cromo ya cuenta para la semana siguiente (como en futrack.abrir_sobre_semana)
    const ahora = new Date(); const cierre = cierreDe(lunesDe(hoy));
    const dia = ahora >= cierre ? sumarDias(lunesDe(hoy), 7) : hoy;
    const cromos = leer('demo.cromos', []);
    const pool = new Set();
    for (let f = PRIMER_DIA; f < hoy; f = sumarDias(f, 1)) for (const n of NIVELES) pool.add(jugadorDelDia(n, f).id);
    const lista2 = [...pool];
    if (!lista2.length) return null;
    const posicionDe = (id) => JUGADORES.find((x) => x.id === id)?.posicion;
    const rarezaDe = (id) => rarezaJugador(CATALOGO_DEMO.futbolistas[id]);
    const elegido = elegirSobre(lista2, { nivel: 'normal', rarezaDe, posicionDe, deSemana: cromosDeSemana(cromos, lunesDe(dia)) });
    cromos.push({ id: `p${Date.now()}${cromos.length}`, jugador: elegido, rareza: rarezaDe(elegido), nivel: 'normal', aLaPrimera: false, fecha: dia, origen: 'premio', reto: clave(dia, 'normal'), creado: reloj().toISOString() });
    guardar('demo.cromos', cromos);
  return elegido;
}

const RIVALES = [['bot-1', 'Los Balcones'], ['bot-2', 'Trivela FC'], ['bot-3', 'Rayo Norte']];

/** Cromos inventados para los rivales de la demo: 5-7 por semana, siempre los mismos. */
function cromosRival(id) {
  const out = [];
  const hoy = hoyMadrid();
  for (let k = 0; k < 10; k += 1) {
    const lunes = lunesDe(sumarDias(hoy, -7 * k));
    let semilla = [...`${id}${lunes}`].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
    const r = () => { semilla = (semilla * 1103515245 + 12345) >>> 0; return semilla / 4294967296; };
    const n = 5 + Math.floor(r() * 3);
    const elegidos = JUGADORES.filter((j) => azarFijo(`${id}|falta|${j.id}`) > 0.4).sort(() => r() - 0.5).slice(0, n);
    elegidos.forEach((j, i) => out.push({ id: `${id}-${lunes}-${i}`, jugador: j.id, rareza: ['bronce', 'plata', 'oro', 'leyenda'][Math.floor(r() * 4)], aLaPrimera: r() > 0.8, fecha: sumarDias(lunes, i % 6) }));
  }
  return out;
}

/** Número de 0 a 1 fijo para una semilla (rivales de la demo). */
function azarFijo(texto) {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i += 1) { h ^= texto.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}
const TACTICAS_DEMO = ['presion', 'posesion', 'autobus', 'contra'];
// Los rivales de la demo juegan directo una de cada ocho semanas (17 dic); el resto, una del círculo
const tacticaDemo = (jugador, lunes) => (azarFijo(`directo|${jugador}|${lunes}`) < 0.125 ? 'directo' : TACTICAS_DEMO[Math.floor(azarFijo(`${jugador}${lunes}`) * 4)]);
const MISTERS_DEMO = { 'bot-1': ['Paco Ríos', ['#1d4fa3', '#ffffff'], 'rayas'], 'bot-2': ['Lolo Vidal', ['#0f8a3c', '#f2c200'], 'liso'], 'bot-3': ['Toni Ferrer', ['#d6202a', '#ffffff'], 'banda'] };
function entrenadorRival(id) {
  const nombreEquipo = RIVALES.find(([x]) => x === id)?.[1] || 'Rival';
  const habilidades = {};
  ['vestuario', 'quimica', 'ataque', 'defensa', 'contra', 'cantera', 'libreta', 'fisico', 'balon'].forEach((h) => { habilidades[h] = Math.floor(azarFijo(`${id}${h}`) * 3); });
  const estadio = ['ancho', 'normal', 'estrecho'][Math.floor(azarFijo(`estadio|${id}`) * 1e6) % 3];
  const estadioNombre = ['El Fortín', 'La Caldera', 'Campo Municipal', 'La Bombonera de Barrio'][Math.floor(azarFijo(`nombre|${id}`) * 1e6) % 4];
  let k = 0; const azar = () => azarFijo(`avatar|${id}|${k++}`);
  // Cada rival con su míster y sus colores (antes «Míster Los», «Míster Rayo»… y los tres con el mismo escudo rojo)
  const [nombre, colores, patron] = MISTERS_DEMO[id] || ['Rival', ['#d6202a', '#ffffff'], 'liso'];
  return { nombre, club: nombreEquipo, colores, patron, habilidades, estadio, estadioNombre, avatar: avatarAlAzar(azar, colores) };
}

const fichajesDemo = () => {
  const f = { ofertas: [], propuestas: [], protegidos: [], interes: [], buscos: [], seq: 1, ...leer('demo.fichajes', {}) };
  f.propuestas = f.propuestas.map((p) => ({ ...p, pide: [p.pide].flat(), da: [p.da].flat() })); // antes, uno por uno
  return f;
};
/** Cierra un cambio en la demo (en producción, futrack.fichaje_cerrar): `pide` y `da`, ids de los cromos de cada lado. */
function cerrarFichajeDemo(id, { pide, da }) {
  const f = fichajesDemo(); const p = f.propuestas.find((x) => x.id === id);
  if (!p || p.estado !== 'pendiente') throw new ErrorJuego('Esa propuesta ya no está pendiente', { tipo: 'terminada' });
  const hoy = hoyMadrid(); const de = (j) => (j === YO ? leer('demo.cromos', []) : cromosRivalConCambios(j));
  const salen = [...pide.map((x) => [p.para, p.de, x]), ...da.map((x) => [p.de, p.para, x])].map(([quien, a, x]) => ({ quien, a, c: de(quien).find((y) => String(y.id) === String(x)) }));
  if (salen.some((x) => !x.c)) throw new ErrorJuego('Ese cromo ya no está disponible', { tipo: 'terminada' });
  const cedidos = leer('demo.cedidos', []);
  salen.forEach(({ quien, a, c }) => {
    quitarCromo(quien, c.id);
    darCromo(a, { id: `f${Date.now()}${f.seq++}`, jugador: c.jugador, rareza: c.rareza, aLaPrimera: false, fecha: hoy, origen: 'fichaje', calidadFija: 1, reto: clave(hoy, 'facil'), creado: reloj().toISOString(),
      fresco: a !== YO || !cedidos.some((x) => x.futbolista === c.jugador) });
  });
  guardar('demo.cedidos', [...cedidos.filter((x) => !salen.some((y) => y.quien === YO && y.c.jugador === x.futbolista)), ...salen.filter((x) => x.quien === YO).map((x) => ({ futbolista: x.c.jugador, fecha: hoy }))]);
  p.estado = 'aceptada'; p.resuelta = new Date().toISOString();
  const quedan = new Set(leer('demo.cromos', []).map((c) => c.jugador));
  f.ofertas = f.ofertas.filter((o) => quedan.has(o.futbolista));
  f.interes = f.interes.filter((x) => !(x.de === p.de && p.pide.includes(x.futbolista)) && !(x.de === p.para && p.da.includes(x.futbolista)));
  guardar('demo.fichajes', f);
}
/** Los rivales contestan a las propuestas enviadas cuando pasa su espera. */
function contestarDemo() {
  for (const p of fichajesDemo().propuestas) {
    if (p.de !== YO || p.estado !== 'pendiente' || !p.contesta || p.contesta > Date.now()) continue;
    const copia = (lista, id) => lista.filter((c) => c.jugador === id).at(-1)?.id;
    const pide = p.pide.map((x) => copia(cromosRivalConCambios(p.para), x)); const da = p.da.map((x) => copia(leer('demo.cromos', []), x));
    if (azarFijo(`acepta|${p.id}|${p.creada}`) < 0.8 && ![...pide, ...da].includes(undefined)) { cerrarFichajeDemo(p.id, { pide, da }); continue; }
    const f = fichajesDemo(); const x = f.propuestas.find((y) => y.id === p.id); x.estado = 'rechazada'; x.resuelta = new Date().toISOString(); guardar('demo.fichajes', f);
  }
}
/** Cromos de un rival con los fichajes aplicados (los rivales no se guardan: se apuntan los cambios). */
function cromosRivalConCambios(id) {
  const c = leer('demo.fichajes.rivales', {})[id] || { quitar: [], dar: [] };
  return [...cromosRival(id).filter((x) => !c.quitar.includes(String(x.id))), ...c.dar];
}
function quitarCromo(jugador, cromoId) {
  if (jugador === YO) { guardar('demo.cromos', leer('demo.cromos', []).filter((x) => String(x.id) !== String(cromoId))); return; }
  const t = leer('demo.fichajes.rivales', {}); const c = t[jugador] ||= { quitar: [], dar: [] };
  if (c.dar.some((x) => String(x.id) === String(cromoId))) c.dar = c.dar.filter((x) => String(x.id) !== String(cromoId)); else c.quitar.push(String(cromoId));
  guardar('demo.fichajes.rivales', t);
}
function darCromo(jugador, cromo) {
  if (jugador === YO) { guardar('demo.cromos', [...leer('demo.cromos', []), cromo]); return; }
  const t = leer('demo.fichajes.rivales', {}); (t[jugador] ||= { quitar: [], dar: [] }).dar.push(cromo); guardar('demo.fichajes.rivales', t);
}

/** Ligas de la demo; las de antes de las temporadas pasan a «temporada 1 en juego» desde su creación. */
function ligasDemo() {
  return leer('demo.ligas', []).map((l) => (l.estado ? l : {
    ...l, creador: l.creador || YO, estado: 'jugando', temporada: 1, inicio: lunesDe(String(l.creada).slice(0, 10)),
    total: l.miembros.length % 2 ? 2 * l.miembros.length : 2 * (l.miembros.length - 1), palmares: [],
  }));
}
// ── Modo carrera en la demo ──
const NOMBRES_CARRERA = ['Rubén «el Flaco»', 'Dani Ortiz', 'Javi Pulido', 'Sergio Mena', 'Álex Roig', 'Marcos Gil', 'Iván Soler', 'Pau Ferrer', 'Hugo Vidal', 'Óscar Lara'];
const POS_CARRERA = [['POR', null], ['DFC', 'MCD'], ['LAT', 'EXT'], ['MC', 'MCO'], ['MCD', 'MC'], ['DC', 'MCO'], ['DFC', 'LAT'], ['EXT', 'DC'], ['MC', 'MCD'], ['LAT', 'DFC']];
const sumarMejoras = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b)) o[k] = (o[k] || 0) + v; return o; };
function companerosDemo(semilla, n = 6) {
  return Array.from({ length: n }, (_, i) => {
    const [pos, secundaria] = POS_CARRERA[i % POS_CARRERA.length];
    const fuerte = { POR: 'porteria', DFC: 'entrada', LAT: 'velocidad', MCD: 'pase', MC: 'vision', MCO: 'regate', EXT: 'regate', DC: 'tiro' }[pos];
    return { jugador: `cc${i}|${semilla}`, nombre: NOMBRES_CARRERA[i % NOMBRES_CARRERA.length], posicion: pos, secundaria, pais: ['es', 'es', 'ar', 'ad', 'ma', 'es', 'co', 'pe', 'es'][i % 9], pie: i % 4 === 3 ? 'zurdo' : 'diestro',
      avatar: null, mejoras: sumarMejoras(repartoAuto(pos), { [fuerte]: 2 + Math.floor(azarFijo(`m|${semilla}|${i}`) * 12), fisico: Math.floor(azarFijo(`f|${semilla}|${i}`) * 6) }), gastados: 0, unido: new Date().toISOString() };
  });
}
function carreraDemo() {
  const lista = leer('demo.carrera', null);
  if (lista) return lista;
  const ejemplo = [{ id: 'kdemo', codigo: 'CARRER', nombre: 'Atlético Villalobos', colores: ['#1d4fa3', '#ffffff'], patron: 'rayas', escudoImg: null,
    capitan: 'cc0|kdemo', estado: 'inscripcion', temporada: 0, futbolistas: companerosDemo('kdemo', 9) }];
  guardar('demo.carrera', ejemplo);
  return ejemplo;
}

/** Retos de amistosos de la demo; al leer una semana se crea el reto que te manda un rival y contestan los tuyos. */
function amistososDemo(semana = null) {
  const l = leer('demo.amistosos', []);
  const antes = JSON.stringify(l);
  if (semana && ligasDemo().some((x) => x.estado === 'jugando') && !l.some((a) => a.semana === semana && a.para === YO)) {
    const de = RIVALES[Math.floor(azarFijo(`reto|${semana}`) * RIVALES.length)][0];
    if (!l.some((a) => a.semana === semana && a.estado === 'aceptado' && a.para)) l.push({ id: String(l.length + 1), semana, de, para: YO, estado: 'pendiente', datos: null });
  }
  for (const a of l) if (a.estado === 'pendiente' && a.de === YO && a.contesta && a.contesta <= Date.now()) responderReto(l, a.id, a.para, azarFijo(`acepta|${a.para}|${a.semana}`) < 0.75);
  if (JSON.stringify(l) !== antes) guardar('demo.amistosos', l);
  return l;
}
const conAmistosos = (semana, fn) => { const l = amistososDemo(semana); const r = fn(l); guardar('demo.amistosos', l); return r; };

const almacen = {
  catalogo: async () => CATALOGO_DEMO,
  cromos: async (jugador) => (jugador === YO ? leer('demo.cromos', []) : cromosRivalConCambios(jugador)),
  entrenador: async (jugador) => (jugador === YO ? leer('demo.entrenador', null) : entrenadorRival(jugador)),
  guardarEntrenador: async (jugador, datos) => { if (jugador === YO) { const prev = leer('demo.entrenador', null); guardar('demo.entrenador', { ...datos, escudoImg: prev?.escudoImg || null, avatar: prev?.avatar || null }); } },
  guardarAvatar: async (jugador, avatar) => { const e = leer('demo.entrenador', null); if (jugador === YO && e) guardar('demo.entrenador', { ...e, avatar }); },
  // Escudos subidos: en la demo la imagen se guarda tal cual (data URL) en el entrenador o en la liga
  guardarImagen: async (jugador, base64, tipo) => `data:image/${tipo};base64,${base64}`,
  guardarEscudoClub: async (jugador, clave) => { const e = leer('demo.entrenador', null); if (jugador === YO && e) guardar('demo.entrenador', { ...e, escudoImg: clave }); },
  guardarEscudoLiga: async (ligaId, clave) => { const ligas = ligasDemo(); const l = ligas.find((x) => x.id === ligaId); if (l) { l.escudoImg = clave; guardar('demo.ligas', ligas); } },
  equipoGuardado: async (jugador, lunes) => (jugador === YO
    ? leer('demo.equipos', {})[lunes] || null
    : { formacion: '2-3-1', alineacion: [], tactica: tacticaDemo(jugador, lunes), capitan: null,
      cesped: { altura: ['corto', 'normal', 'alto'][Math.floor(azarFijo(`altura|${jugador}|${lunes}`) * 1e6) % 3], riego: ['regado', 'normal', 'seco'][Math.floor(azarFijo(`riego|${jugador}|${lunes}`) * 1e6) % 3] },
      // Plan B de los rivales (6 dic): la mitad de las semanas, por semilla
      planB: azarFijo(`planB|${jugador}|${lunes}`) < 0.5 ? null : { tactica: TACTICAS_DEMO[Math.floor(azarFijo(`planBt|${jugador}|${lunes}`) * 4)],
        cuando: ['perdiendo', 'perdiendo', 'empatando', 'ganando'][Math.floor(azarFijo(`planBc|${jugador}|${lunes}`) * 4)], minuto: azarFijo(`planBm|${jugador}|${lunes}`) < 0.5 ? 61 : 76 },
      // Marcaje al hombre de los rivales (6 dic): 4 de cada 10 semanas, su mejor defensor
      marcaje: azarFijo(`marcaje|${jugador}|${lunes}`) < 0.4 ? '*' : null }),
  guardarEquipo: async (jugador, lunes, formacion, alineacion, tactica, capitan, suplentes = null, cesped = null, roles = null, entrenamiento = null, lanzador = null, planB = null, marcaje = null, porLiga = null) => {
    const t = leer('demo.equipos', {}); t[lunes] = { formacion, alineacion, tactica, capitan, suplentes, cesped, roles, entrenamiento, lanzador, planB, marcaje, porLiga }; guardar('demo.equipos', t);
  },
  // Familiaridad: táctica de cada semana guardada (los rivales, la de su semilla de las últimas 10 semanas)
  tacticasUsadas: async (jugador) => {
    if (jugador === YO) return Object.entries(leer('demo.equipos', {})).map(([semana, e]) => ({ semana, tactica: e?.tactica || null, entrenamiento: e?.entrenamiento || null, porLiga: e?.porLiga || null }));
    const lunes = lunesDe(hoyMadrid());
    return Array.from({ length: 10 }, (_, k) => sumarDias(lunes, -7 * (k + 1))).map((w) => ({ semana: w, tactica: tacticaDemo(jugador, w) }));
  },
  favoritas: async () => listaFavoritas(leer('demo.favorita', null)),
  guardarFavoritas: async (jugador, lista) => { guardar('demo.favorita', { lista }); },
  ligasDe: async (jugador) => ligasDemo().filter((l) => l.miembros.some((m) => m.jugador === jugador)),
  ligasJugando: async () => ligasDemo().filter((l) => l.estado === 'jugando'),
  ligaPorCodigo: async (codigo) => ligasDemo().find((l) => l.codigo === codigo) || null,
  liga: async (id) => ligasDemo().find((l) => l.id === id) || null,
  crearLiga: async (jugador, nombre, codigo, equipo) => {
    const ligas = ligasDemo();
    const creada = hoyMadrid();
    const liga = {
      id: `l${Date.now()}`, nombre, codigo, creada, creador: jugador, estado: 'inscripcion', temporada: 0, inicio: null, total: 0, palmares: [], jornadas: [],
      miembros: [{ jugador, equipo, unido: creada }, ...RIVALES.map(([id, n]) => ({ jugador: id, equipo: n, unido: creada }))],
    };
    ligas.push(liga); guardar('demo.ligas', ligas);
    return liga;
  },
  actualizarLiga: async (id, cambios) => {
    const ligas = ligasDemo(); const l = ligas.find((x) => x.id === id); Object.assign(l, cambios); guardar('demo.ligas', ligas);
  },
  borrarVentajas: async (id) => {
    const ligas = ligasDemo(); const l = ligas.find((x) => x.id === id); l.miembros.forEach((m) => { delete m.ventaja; }); guardar('demo.ligas', ligas);
  },
  unirse: async (ligaId, jugador, equipo, ventaja = null) => {
    const ligas = ligasDemo(); const l = ligas.find((x) => x.id === ligaId);
    l.miembros.push({ jugador, equipo, unido: hoyMadrid(), ...(ventaja ? { ventaja } : {}) }); guardar('demo.ligas', ligas);
  },
  // Mercado en la demo: los rivales ofrecen sus repetidos, marcan «me interesa» en lo que ofreces (y uno te propone un
  // cambio) y contestan a tus propuestas a los 6 segundos (8 de cada 10, que sí).
  ofertas: async (jugadores) => {
    const f = fichajesDemo();
    return jugadores.flatMap((j) => (j === YO ? f.ofertas.map((o) => ({ ...o, jugador: YO }))
      : Object.entries(copias(cromosRivalConCambios(j))).filter(([, n]) => n > 1).map(([fut]) => ({ id: `r:${j}:${fut}`, jugador: j, futbolista: fut, creada: hoyMadrid() }))));
  },
  ponerOferta: async (jugador, futbolista) => {
    const f = fichajesDemo();
    if (!f.ofertas.some((o) => o.futbolista === futbolista)) f.ofertas.push({ id: `o${f.seq++}`, futbolista, creada: hoyMadrid() });
    const tengo = new Set(leer('demo.cromos', []).map((c) => c.jugador));
    const liga = ligasDemo().find((l) => l.miembros.some((m) => m.jugador === YO));
    const color = (id) => rarezaJugador(CATALOGO_DEMO.futbolistas[id]);
    for (const [rival] of liga ? RIVALES : []) {
      const suyos = [...new Set(cromosRivalConCambios(rival).map((c) => c.jugador))];
      if (suyos.includes(futbolista) || f.propuestas.some((p) => p.de === rival && p.pide.includes(futbolista))) continue;
      const da = suyos.find((id) => !tengo.has(id) && !cambioValido([color(id)], [color(futbolista)]));
      if (!f.interes.some((x) => x.de === rival && x.futbolista === futbolista)) f.interes.push({ de: rival, para: YO, futbolista });
      if (da) f.propuestas.push({ id: `p${f.seq++}`, de: rival, para: YO, liga: liga.id, pide: [futbolista], da: [da], estado: 'pendiente', creada: new Date().toISOString(), resuelta: null });
      break;
    }
    guardar('demo.fichajes', f);
  },
  quitarOferta: async (jugador, futbolista) => {
    const f = fichajesDemo(); f.ofertas = f.ofertas.filter((o) => o.futbolista !== futbolista); guardar('demo.fichajes', f);
  },
  propuestas: async (jugador) => {
    contestarDemo();
    return fichajesDemo().propuestas.filter((p) => p.de === jugador || p.para === jugador);
  },
  propuesta: async (id) => fichajesDemo().propuestas.find((p) => p.id === String(id)) || null,
  crearPropuesta: async ({ de, para, liga, pide, da }) => {
    const f = fichajesDemo(); const id = `p${f.seq++}`;
    f.propuestas.push({ id, de, para, liga, pide, da, estado: 'pendiente', creada: new Date().toISOString(), resuelta: null, contesta: Date.now() + 6000 });
    guardar('demo.fichajes', f); return id;
  },
  marcarPropuesta: async (id, estado) => {
    const f = fichajesDemo(); const p = f.propuestas.find((x) => x.id === id);
    if (p && p.estado === 'pendiente') { p.estado = estado; p.resuelta = new Date().toISOString(); guardar('demo.fichajes', f); }
  },
  cerrarFichaje: async (id, ids) => cerrarFichajeDemo(id, ids),
  cedidos: async (jugador) => (jugador === YO ? leer('demo.cedidos', []) : []),
  protegidos: async (jugadores) => (jugadores.includes(YO) ? fichajesDemo().protegidos.map((futbolista) => ({ jugador: YO, futbolista })) : []),
  proteger: async (jugador, futbolista, si) => {
    const f = fichajesDemo(); f.protegidos = [...f.protegidos.filter((x) => x !== futbolista), ...(si ? [futbolista] : [])]; guardar('demo.fichajes', f);
  },
  interes: async () => fichajesDemo().interes,
  ponerInteres: async (de, para, futbolista, si) => {
    const f = fichajesDemo(); f.interes = [...f.interes.filter((x) => !(x.de === de && x.para === para && x.futbolista === futbolista)), ...(si ? [{ de, para, futbolista }] : [])]; guardar('demo.fichajes', f);
  },
  buscos: async (jugadores) => [...fichajesDemo().buscos.map((b) => ({ ...b, jugador: YO })), { id: 'r1', jugador: RIVALES[0][0], pos: 'DEL', rareza: null, pais: null }, { id: 'r2', jugador: RIVALES[1][0], pos: null, rareza: 'oro', pais: null }].filter((b) => jugadores.includes(b.jugador)),
  ponerBusco: async (jugador, x) => { const f = fichajesDemo(); f.buscos.unshift({ id: `b${f.seq++}`, ...x }); guardar('demo.fichajes', f); },
  quitarBusco: async (jugador, id) => { const f = fichajesDemo(); f.buscos = f.buscos.filter((b) => b.id !== id); guardar('demo.fichajes', f); },
  // Con 16 futbolistas en la demo, solo se ocultan los de hoy sin terminar
  ocultos: async (jugadores) => new Map(jugadores.map((j) => [j, new Set(j === YO ? NIVELES.filter((n) => (partidas()[clave(hoyMadrid(), n)]?.estado || 'jugando') === 'jugando').map((n) => jugadorDelDia(n, hoyMadrid()).id) : [])])),
  // Reciclaje (5 dic): la demo elige entre los futbolistas de retos ya pasados (como sus sobres)
  reciclajes: async (jugador) => (jugador === YO ? leer('demo.reciclajes', []) : []),
  reciclar: async (jugador, cromoIds, rareza) => {
    if (jugador !== YO) return null;
    const cromos = leer('demo.cromos', []);
    const entregados = cromos.filter((c) => cromoIds.includes(String(c.id)));
    if (entregados.length !== cromoIds.length) throw new ErrorJuego('Ese cromo ya no está en tu álbum', { tipo: 'terminada' });
    const quedan = cromos.filter((c) => !cromoIds.includes(String(c.id)));
    const hoy = hoyMadrid();
    const pool = new Set();
    for (let f = PRIMER_DIA; f < hoy; f = sumarDias(f, 1)) for (const n of NIVELES) pool.add(jugadorDelDia(n, f).id);
    const fuera = new Set(entregados.map((c) => c.jugador));
    const tiene = new Set(quedan.map((c) => c.jugador));
    const rarezaDe = (id) => rarezaJugador(CATALOGO_DEMO.futbolistas[id]);
    const lista = [...pool].filter((id) => !fuera.has(id));
    const azar = (xs) => xs[Math.floor(Math.random() * xs.length)];
    const elegido = azar(lista.filter((id) => rarezaDe(id) === rareza && !tiene.has(id))) || azar(lista.filter((id) => rarezaDe(id) === rareza))
      || azar(lista.filter((id) => !tiene.has(id))) || azar(lista);
    if (!elegido) return null;
    quedan.push({ id: `r${Date.now()}${quedan.length}`, jugador: elegido, rareza: rarezaDe(elegido), nivel: 'facil', aLaPrimera: false, fecha: hoy, origen: 'reciclaje', calidadFija: 1, reto: clave(hoy, 'facil'), creado: reloj().toISOString() });
    guardar('demo.cromos', quedan);
    guardar('demo.reciclajes', [...leer('demo.reciclajes', []), { creado: new Date().toISOString(), rareza, futbolista: elegido }]);
    const mias = copias(quedan); const f = fichajesDemo();
    f.ofertas = f.ofertas.filter((o) => o.jugador !== YO || quedan.some((c) => c.jugador === o.futbolista)); guardar('demo.fichajes', f);
    return elegido;
  },
  renombrarEquipo: async (jugador, nombre) => {
    const ligas = ligasDemo(); ligas.forEach((l) => l.miembros.forEach((m) => { if (m.jugador === jugador) m.equipo = nombre; })); guardar('demo.ligas', ligas);
  },
  quitarMiembro: async (ligaId, jugador) => {
    const ligas = ligasDemo(); const l = ligas.find((x) => x.id === ligaId);
    if (l) { l.miembros = l.miembros.filter((m) => m.jugador !== jugador); guardar('demo.ligas', ligas); }
  },
  miembros: async (ligaId) => ligasDemo().find((l) => l.id === ligaId)?.miembros || [],
  jornadas: async (ligaId) => [...(ligasDemo().find((l) => l.id === ligaId)?.jornadas || [])],
  // Jugador de la semana (solo el de la demo; los rivales no lo necesitan)
  jugadoresSemana: async (jugador) => (jugador === YO ? leer('demo.jugadoresSemana', []) : []),
  guardarJugadorSemana: async (jugador, semana, datos) => {
    if (jugador !== YO) return;
    const lista = leer('demo.jugadoresSemana', []);
    if (lista.some((x) => x.semana === semana)) return;
    lista.push({ semana, futbolista: datos?.futbolista || null, datos: datos || {}, sobreAbierto: false });
    guardar('demo.jugadoresSemana', lista.sort((a, b) => a.semana.localeCompare(b.semana)));
  },
  abrirSobreSemana: async (jugador, semana) => {
    const lista = leer('demo.jugadoresSemana', []);
    const fila = lista.find((x) => x.semana === semana && x.futbolista && !x.sobreAbierto);
    if (jugador !== YO || !fila) return null;
    const elegido = sobrePremioDemo();
    if (!elegido) return null;
    fila.sobreAbierto = true; guardar('demo.jugadoresSemana', lista);
    return elegido;
  },
  // Modo carrera (7 dic): clubes en `demo.carrera`. Al crear uno entran 6 compañeros inventados; además hay un club
  // de ejemplo con el código CARRER para probar «Unirme con código».
  carreraClub: async (id) => { const c = carreraDemo().find((x) => String(x.id) === String(id)); return c ? { club: c, futbolistas: c.futbolistas } : null; },
  carreraDe: async (jugador) => { const c = carreraDemo().find((x) => x.futbolistas.some((f) => f.jugador === jugador)); return c ? { club: c, futbolistas: c.futbolistas } : null; },
  // Demo: tú y, por semilla de cada minuto, algunos compañeros inventados «conectados» al directo
  carreraVisto: async (clubId, jugador, marcar = true) => {
    const c = carreraDemo().find((x) => String(x.id) === String(clubId)); const min = Math.floor(Date.now() / 60000);
    return (c?.futbolistas || []).map((f) => ({ jugador: f.jugador, hace: (marcar && f.jugador === jugador) || azarFijo(`visto|${f.jugador}|${min}`) < 0.5 ? 0 : 999 }));
  },
  carreraPorCodigo: async (codigo) => carreraDemo().find((x) => x.codigo === codigo) || null,
  crearCarrera: async (jugador, c, f) => {
    const lista = carreraDemo(); const id = `k${Date.now()}`;
    lista.push({ id, ...c, escudoImg: null, capitan: jugador, estado: 'inscripcion', temporada: 0,
      futbolistas: [{ jugador, ...f, mejoras: f.mejoras || {}, gastados: 0, unido: new Date().toISOString() }, ...companerosDemo(id)] });
    guardar('demo.carrera', lista);
  },
  unirseCarrera: async (clubId, jugador, f) => {
    const lista = carreraDemo(); const c = lista.find((x) => String(x.id) === String(clubId));
    if (!c.futbolistas.some((x) => x.jugador === jugador)) c.futbolistas.push({ jugador, ...f, mejoras: f.mejoras || {}, gastados: 0, unido: new Date().toISOString() });
    guardar('demo.carrera', lista);
  },
  guardarFutbolistaCarrera: async (jugador, f) => {
    const lista = carreraDemo();
    for (const c of lista) for (const x of c.futbolistas) if (x.jugador === jugador) Object.assign(x, f);
    guardar('demo.carrera', lista);
  },
  carreraJornadas: async (clubId, temporada) => leer('demo.carreraJornadas', []).filter((j) => j.club === String(clubId) && j.temporada === temporada).map((j) => j.datos).sort((a, b) => a.numero - b.numero),
  guardarCarreraJornada: async (clubId, temporada, numero, fecha, datos) => {
    const l = leer('demo.carreraJornadas', []);
    if (l.some((j) => j.club === String(clubId) && j.temporada === temporada && j.numero === numero)) return false;
    l.push({ club: String(clubId), temporada, numero, fecha, datos });
    guardar('demo.carreraJornadas', l);
    return true;
  },
  sumarMejoraCarrera: async (jugador, atributo, n) => {
    const lista = carreraDemo();
    for (const c of lista) for (const f of c.futbolistas) if (f.jugador === jugador) f.mejoras = { ...(f.mejoras || {}), [atributo]: ((f.mejoras || {})[atributo] || 0) + n };
    guardar('demo.carrera', lista);
  },
  actualizarCarreraJornada: async (clubId, temporada, numero, datos) => {
    const l = leer('demo.carreraJornadas', []); const j = l.find((x) => x.club === String(clubId) && x.temporada === temporada && x.numero === numero);
    if (j) { j.datos = datos; guardar('demo.carreraJornadas', l); }
  },
  carreraDecisiones: async (clubId, temporada, numero) => leer('demo.carreraDecisiones', []).filter((d) => d.club === String(clubId) && d.temporada === temporada && d.numero === numero),
  guardarCarreraDecision: async (clubId, temporada, numero, jugador, datos) => {
    const l = leer('demo.carreraDecisiones', []).filter((d) => !(d.club === String(clubId) && d.temporada === temporada && d.numero === numero && d.jugador === jugador));
    l.push({ club: String(clubId), temporada, numero, jugador, datos }); guardar('demo.carreraDecisiones', l);
  },
  guardarPreferenciasCarrera: async (jugador, prefs) => {
    const lista = carreraDemo(); for (const c of lista) for (const f of c.futbolistas) if (f.jugador === jugador) Object.assign(f, prefs);
    guardar('demo.carrera', lista);
  },
  guardarHabilidadesCarrera: async (jugador, lista) => {
    const l = carreraDemo();
    for (const c of l) for (const x of c.futbolistas) if (x.jugador === jugador) x.especiales = lista;
    guardar('demo.carrera', l);
  },
  salirCarrera: async (jugador) => {
    const lista = carreraDemo(); for (const c of lista) c.futbolistas = c.futbolistas.filter((f) => f.jugador !== jugador); guardar('demo.carrera', lista);
  },
  borrarCarreraClub: async (id) => { guardar('demo.carrera', carreraDemo().filter((c) => String(c.id) !== String(id))); },
  actualizarCarreraClub: async (id, cambios) => {
    const lista = carreraDemo(); const c = lista.find((x) => String(x.id) === String(id)); Object.assign(c, cambios); guardar('demo.carrera', lista);
  },
  mejorarCarrera: async (jugador, mejoras, antes, despues) => {
    const lista = carreraDemo(); let ok = false;
    for (const c of lista) for (const x of c.futbolistas) if (x.jugador === jugador && (x.gastados || 0) === antes) { x.mejoras = mejoras; x.gastados = despues; ok = true; }
    guardar('demo.carrera', lista); return ok;
  },
  // Duelo de retos y quiniela (los rivales de la demo «juegan» los retos por semilla: 80 % de aciertos)
  puestoAciertos: async () => ({ puesto: 4, de: 175 }), // en la demo no hay más jugadores
  retosDeJugadores: async (jugadores, desde, hasta) => {
    const out = [];
    const hoy = hoyMadrid();
    for (const j of jugadores) {
      if (j === YO) {
        for (const [k, p] of Object.entries(partidas())) {
          const [fecha, nivel] = k.split(':');
          if (fecha >= desde && fecha <= hasta && p.estado !== 'jugando') out.push({ jugador: j, fecha, nivel, estado: p.estado, intentos: p.intentos.length });
        }
        continue;
      }
      for (let f = desde; f <= hasta && f < hoy; f = sumarDias(f, 1)) {
        if (azarFijo(`juega|${j}|${f}`) < 0.15) continue;
        const nivel = NIVELES[Math.floor(azarFijo(`nivel|${j}|${f}`) * 4)];
        const gana = azarFijo(`gana|${j}|${f}`) < 0.8;
        out.push({ jugador: j, fecha: f, nivel, estado: gana ? 'ganado' : 'perdido', intentos: gana ? 1 + Math.floor(azarFijo(`int|${j}|${f}`) * 6) : 6 });
      }
    }
    return out;
  },
  quinielasDe: async (jugador) => (jugador === YO ? leer('demo.quinielas', []) : []),
  quinielasLiga: async (ligaId) => leer('demo.quinielas', []).filter((q) => String(q.liga) === String(ligaId) && q.mios != null).map((q) => ({ ...q, jugador: YO })),
  guardarQuiniela: async (ligaId, jugador, semana, q) => {
    if (jugador !== YO) return;
    const lista = leer('demo.quinielas', []).filter((x) => !(x.liga === ligaId && x.semana === semana));
    lista.push({ liga: ligaId, semana, ...q }); guardar('demo.quinielas', lista);
  },
  premios: async (jugador) => (jugador === YO ? leer('demo.premios', []) : []),
  darPremio: async (jugador, tipo, clave, datos) => {
    if (jugador !== YO) return;
    const lista = leer('demo.premios', []);
    if (lista.some((x) => x.tipo === tipo && x.clave === clave)) return;
    lista.push({ tipo, clave, datos: datos || {}, sobreAbierto: false, creado: new Date().toISOString() }); guardar('demo.premios', lista);
  },
  abrirPremio: async (jugador, tipo, clave) => {
    const lista = leer('demo.premios', []);
    const fila = lista.find((x) => x.tipo === tipo && x.clave === clave && !x.sobreAbierto);
    if (jugador !== YO || !fila) return null;
    const elegido = sobrePremioDemo();
    if (!elegido) return null;
    fila.sobreAbierto = true; fila.abiertoAt = new Date().toISOString();
    const nuevo = leer('demo.cromos', []).filter((c) => c.jugador === elegido).slice(-1)[0];
    if (nuevo) fila.sobreCromo = String(nuevo.id);
    guardar('demo.premios', lista);
    return elegido;
  },
  inocente: async () => leer('demo.inocentes', null),
  guardarInocente: async (jugador, personaje) => { guardar('demo.inocentes', personaje); },
  charlas: async (ligaId) => leer('demo.charlas', []).filter((c) => c.liga === ligaId),
  guardarCharla: async (ligaId, jugador, semana, datos) => {
    const lista = leer('demo.charlas', []);
    if (lista.some((c) => c.liga === ligaId && c.jugador === jugador && c.semana === semana)) return false;
    lista.push({ liga: ligaId, jugador, semana, ...datos }); guardar('demo.charlas', lista);
    return true;
  },
  // Amistosos: cada semana un rival te reta y, si retas tú, aceptan 3 de cada 4 (a los pocos segundos)
  amistososDe: async (jugador, semana) => amistososDemo(semana).filter((a) => a.semana === semana && (a.de === jugador || a.para === jugador) && ['pendiente', 'aceptado'].includes(a.estado)),
  amistososOcupados: async (semana) => amistososDemo(semana).filter((a) => a.semana === semana && a.estado === 'aceptado' && a.para).flatMap((a) => [a.de, a.para]),
  retarAmistoso: async (de, para, semana, tactica, rival) => conAmistosos(semana, (l) => {
    const r = retar(l, de, para, semana, tactica, rival);
    if (r === 'ok' && para) l[l.length - 1].contesta = Date.now() + 4000;
    return r;
  }),
  responderAmistoso: async (id, jugador, acepta) => conAmistosos(null, (l) => responderReto(l, id, jugador, acepta)),
  retirarAmistoso: async (jugador, semana) => conAmistosos(semana, (l) => retirar(l, jugador, semana)),
  tacticaAmistoso: async (jugador, semana, tactica) => conAmistosos(semana, (l) => ponerTactica(l, jugador, semana, tactica)),
  ensayosAmistoso: async (jugador) => leer('demo.amistosos', []).filter((a) => a.datos && (a.de === jugador || a.para === jugador))
    .map((a) => ({ semana: a.semana, tactica: a.datos.equipos[a.datos.local === jugador ? 'local' : 'visitante'].tactica })),
  amistosoContraIA: async (id) => conAmistosos(null, (l) => { const a = l.find((x) => x.id === id); if (a?.estado === 'pendiente') { a.para = null; a.estado = 'aceptado'; } }),
  guardarAmistoso: async (id, datos) => conAmistosos(null, (l) => { const a = l.find((x) => x.id === id); if (a && !a.datos) a.datos = datos; }),
  copa: async (ligaId, temporada) => (ligasDemo().find((x) => x.id === ligaId)?.copas || {})[temporada] || null,
  guardarCopa: async (ligaId, temporada, datos) => {
    const ligas = ligasDemo(); const l = ligas.find((x) => x.id === ligaId); l.copas = { ...(l.copas || {}), [temporada]: datos }; guardar('demo.ligas', ligas);
  },
  guardarJornada: async (ligaId, semana, datos) => {
    const ligas = ligasDemo(); const l = ligas.find((x) => x.id === ligaId);
    l.jornadas = [...(l.jornadas || []).filter((j) => j.semana !== semana), datos]; guardar('demo.ligas', ligas);
  },
};

// ?simular=domingo: el reloj de la demo salta al domingo a las 21:00 (semana cerrada).
// ?simular=directo: al domingo a las 20:00 y 20 segundos (jornada en directo) y corre desde que se abre la página.
// ?simular=previa: al domingo a las 19:59:20 (previa con 40 s de cuenta atrás) y corre igual.
// ?simular=navidad: al 25 de diciembre de 2026 a mediodía (sobre de Navidad).
// ?simular=resumen: al 1 de enero de 2027 a mediodía (resumen del año).
const ABIERTA = Date.now();
const reloj = () => {
  const lunes = lunesDe(hoyMadrid());
  if (simular() === 'directo') return new Date(cierreDe(lunes).getTime() + 20000 + (Date.now() - ABIERTA));
  if (simular() === 'previa') return new Date(cierreDe(lunes).getTime() - 40000 + (Date.now() - ABIERTA));
  if (simular() === 'navidad') return new Date('2026-12-25T11:00:00Z');
  if (simular() === 'resumen') return new Date('2027-01-01T11:00:00Z');
  if (simular() !== 'domingo') return new Date();
  return new Date(`${sumarDias(lunes, 6)}T20:00:00Z`);
};
const servicio = crearServicio(almacen, { reloj });
const conEspera = (fn) => async (datos) => { await espera(90); return fn(YO, datos || {}); };

export const album = conEspera(servicio.album);
export const resumenAnual = conEspera(servicio.resumenAnual);
export const coleccion = conEspera(servicio.coleccion);
export const paginaClub = conEspera(servicio.paginaClub);
export const cromo = conEspera(servicio.cromo);
export const repetidos = conEspera(servicio.repetidos);
export const inocentes = conEspera(servicio.inocentes);
export const abrirInocentes = conEspera(servicio.abrirInocentes);
export const equipo = conEspera(servicio.equipo);
export const candidatos = conEspera(servicio.candidatos);
export const guardarEquipo = conEspera(servicio.guardarEquipo);
export const ligas = conEspera(servicio.ligas);
export const crearLiga = conEspera(servicio.crearLiga);
export const unirseLiga = conEspera(servicio.unirseLiga);
export const liga = conEspera(servicio.liga);
export const entrenador = conEspera(servicio.entrenador);
export const guardarEntrenador = conEspera(servicio.guardarEntrenador);
export const mejorarHabilidad = conEspera(servicio.mejorarHabilidad);
export const redistribuirHabilidades = conEspera(servicio.redistribuirHabilidades);
export const empezarTemporada = conEspera(servicio.empezarTemporada);
export const quitarEquipo = conEspera(servicio.quitarEquipo);
export const carrera = conEspera(servicio.carrera);
export const carreraResumen = conEspera(servicio.carreraResumen);
export const crearCarrera = conEspera(servicio.crearCarrera);
export const unirseCarrera = conEspera(servicio.unirseCarrera);
export const carreraInvitacion = conEspera(servicio.carreraInvitacion);
export const guardarFutbolistaCarrera = conEspera(servicio.guardarFutbolistaCarrera);
export const mejorarCarrera = conEspera(servicio.mejorarCarrera);
export const empezarCarrera = conEspera(servicio.empezarCarrera);
export const planCarrera = conEspera(servicio.planCarrera);
export const carreraPartido = conEspera(servicio.carreraPartido);
export const decidirCarrera = conEspera(servicio.decidirCarrera);
export const preferenciasCarrera = conEspera(servicio.preferenciasCarrera);
export const ordenCarrera = conEspera(servicio.ordenCarrera);
export const carreraDirecto = conEspera(servicio.carreraDirecto);
export const amistosoCarrera = conEspera(servicio.amistosoCarrera);
export const salirCarrera = conEspera(servicio.salirCarrera);
export const habilidadesCarrera = conEspera(servicio.habilidadesCarrera);
export const echarCarrera = conEspera(servicio.echarCarrera);
export const capitanCarrera = conEspera(servicio.capitanCarrera);
export const escudoCarrera = conEspera(servicio.escudoCarrera);
export const pushClave = async () => ({ clave: null });
export const pushSuscribir = async () => ({ ok: true });
export const pushBaja = async () => ({ ok: true });
export const pushEstado = async () => ({ registrada: false, tipos: [] });
export const pushTipos = async () => ({ ok: true });
export const fichajes = conEspera(servicio.fichajes);
export const avisos = conEspera(servicio.avisos);
// Contador de gastos con cifras de ejemplo (en el juego real salen de Neon y de Ko-fi, api/_apoyo.js)
export const apoyo = conEspera(async () => {
  const mes = new Date().toISOString().slice(0, 7);
  return { activo: true, pagina: 'ejemplo', actualizado: new Date().toISOString(),
    ...cuentasApoyo([{ mes, base: 4.1, cronicas: 0.12 }], [{ mes, importes: [3] }], mes) };
});
export const directo = conEspera(servicio.directo);
export const amistoso = conEspera(servicio.amistoso);
export const amistosoRetar = conEspera(servicio.amistosoRetar);
export const amistosoResponder = conEspera(servicio.amistosoResponder);
export const amistosoRetirar = conEspera(servicio.amistosoRetirar);
export const amistosoTactica = conEspera(servicio.amistosoTactica);
export const amistosoAlineacion = conEspera(servicio.amistosoAlineacion);
export const copiarAlineacion = conEspera(servicio.copiarAlineacion);
export const inicio = conEspera(servicio.inicio);
export const directos = conEspera(servicio.directos);
export const cronica = conEspera(servicio.cronica);
export const caras = conEspera(servicio.caras);
export const charla = conEspera(servicio.charla);
export const guardarFavorita = conEspera(servicio.guardarFavorita);
export const recuperarFavorita = conEspera(servicio.recuperarFavorita);
export const editarFavorita = conEspera(servicio.editarFavorita);
export const guardarEstadio = conEspera(servicio.guardarEstadio);
export const jugadorSemana = conEspera(servicio.jugadorSemana);
export const abrirSobreSemana = conEspera(servicio.abrirSobreSemana);
export const guardarQuiniela = conEspera(servicio.guardarQuiniela);
export const premios = conEspera(servicio.premios);
export const abrirPremio = conEspera(servicio.abrirPremio);
export const ofrecerCromo = conEspera(servicio.ofrecerCromo);
export const proponerFichaje = conEspera(servicio.proponerFichaje);
export const responderFichaje = conEspera(servicio.responderFichaje);
export const cancelarFichaje = conEspera(servicio.cancelarFichaje);
export const fichajesIdeas = conEspera(servicio.fichajesIdeas);
export const opcionesFichaje = conEspera(servicio.opcionesFichaje);
export const interesCromo = conEspera(servicio.interesCromo);
export const buscoCromo = conEspera(servicio.buscoCromo);
export const reciclaje = conEspera(servicio.reciclaje);
export const reciclar = conEspera(servicio.reciclar);
export const escudoClub = conEspera(servicio.escudoClub);
export const escudoLiga = conEspera(servicio.escudoLiga);
export const guardarAvatar = conEspera(servicio.guardarAvatar);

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
