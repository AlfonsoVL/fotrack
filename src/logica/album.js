// Álbum de cromos por club. Funciones puras: las usan la demo y el servidor.
// catalogo = { futbolistas: { id: { id, nombre, posicion, nacionalidad, nacimiento, seleccion, trayectoria } },
//              clubes: { id: { nombre, siglas, colores, patron, url?, pais? } } }
// cromos = [{ id, jugador, rareza, aLaPrimera, fecha }]
// Los huecos vacíos solo dicen posición y época, nunca el nombre (no destripan retos futuros).

import { atributosCromo, calidadCromo, extraCromo, nivelCromo, perdioSello, rarezaJugador, topadoFacil, POS_CORTA } from './atributos.js';
import { avatarDe } from './avatar.js';

const ORDEN_RAREZA = { bronce: 1, plata: 2, oro: 3, leyenda: 4 };

export function escudoDe(catalogo, clubId) {
  const c = catalogo.clubes[clubId] || {};
  return { nombre: c.nombre || clubId, siglas: c.siglas || '?', colores: c.colores || ['#2a587f', '#ffffff'], patron: c.patron || 'liso', url: c.url || null };
}

function epoca(desde) {
  return `años ${String(Math.floor(desde / 10) * 10).slice(2)}`;
}

/** Clubes de un futbolista que cuentan para el álbum (sin cesiones), en orden y sin repetir. */
export function clubesDelAlbum(f) {
  const vistos = new Set();
  return (f.trayectoria || []).filter((t) => !t.cedido && !vistos.has(t.club) && vistos.add(t.club));
}

/** Huecos de cada club: un futbolista del juego que jugó allí (sin cesión). */
function huecos(catalogo) {
  const porClub = {};
  for (const f of Object.values(catalogo.futbolistas)) {
    for (const t of clubesDelAlbum(f)) {
      (porClub[t.club] ||= []).push({ futbolista: f.id, desde: t.desde, posicion: f.posicion });
    }
  }
  for (const lista of Object.values(porClub)) lista.sort((a, b) => a.desde - b.desde || a.futbolista.localeCompare(b.futbolista));
  return porClub;
}

/** El mejor cromo de cada futbolista: el que más le sube la media (sello del nivel + estrellas); a igualdad, el primero. */
export function mejoresCromos(cromos) {
  const mejor = {};
  for (const c of cromos) {
    const m = mejor[c.jugador];
    if (!m || extraCromo(c) > extraCromo(m)) mejor[c.jugador] = c;
  }
  return mejor;
}

/** Vista de un cromo. clubId: club cuya camiseta lleva (por defecto, el último de su carrera). */
export function cromoVista(catalogo, cromo, clubId = null) {
  const f = catalogo.futbolistas[cromo.jugador];
  const ultimo = (f.trayectoria || []).filter((t) => !t.cedido).slice(-1)[0];
  const club = catalogo.clubes[clubId || ultimo?.club] || null;
  return {
    id: cromo.id,
    jugador: f.id,
    nombre: f.nombre,
    posicion: f.posicion,
    pos: POS_CORTA[f.posicion] || 'MC',
    nacionalidad: f.nacionalidad,
    rareza: rarezaJugador(f),
    nivel: nivelCromo(cromo),
    ...(perdioSello(cromo) ? { sinExtra: true } : {}),
    ...(topadoFacil(f, cromo) ? { topado: true } : {}), // tope de 92 de los cromos de Fácil
    aLaPrimera: !!cromo.aLaPrimera,
    calidad: calidadCromo(cromo),
    origen: cromo.origen || 'reto',
    fecha: cromo.fecha,
    ...(cromo.cedido ? { cedido: true } : {}), // cambiado en el mercado: sigue pegado, pero ya no se puede alinear
    intentos: cromo.intentos || null,
    atributos: atributosCromo(f, cromo),
    camiseta: escudoDe(catalogo, clubId || ultimo?.club).colores,
    avatar: avatarDe(f, club),
    // Habilidades especiales (5 dic): las pone en el catálogo el servicio (especialistas.js no viaja al navegador)
    ...(f.especiales ? { especiales: f.especiales } : {}),
    ...(f.puestos ? { puestos: f.puestos } : {}), // otros puestos que domina (30 dic, polivalentes.js)
  };
}

/** Cuándo se consiguió cada futbolista: { id: { desde, ultima, orden, copias } } (orden = posición del cromo más reciente en la lista, que va por orden de llegada). */
function llegadas(cromos) {
  const t = {};
  cromos.forEach((c, i) => {
    const x = t[c.jugador] ||= { desde: c.fecha, ultima: c.fecha, orden: i, copias: 0 };
    x.copias += 1;
    if (String(c.fecha) < String(x.desde)) x.desde = c.fecha;
    if (String(c.fecha) >= String(x.ultima)) { x.ultima = c.fecha; x.orden = i; }
  });
  return t;
}

/** Todos los cromos conseguidos (el mejor de cada futbolista), con fechas de llegada y copias, para «Mis cromos». */
export function coleccion(catalogo, cromos) {
  const mejor = mejoresCromos(cromos);
  const ll = llegadas(cromos);
  return Object.values(mejor).filter((c) => catalogo.futbolistas[c.jugador]).map((c) => ({
    ...cromoVista(catalogo, c), desde: ll[c.jugador].desde, ultima: ll[c.jugador].ultima, orden: ll[c.jugador].orden, copias: ll[c.jugador].copias,
  }));
}

export function portadaAlbum(catalogo, cromos) {
  const porClub = huecos(catalogo);
  const mejor = mejoresCromos(cromos);
  const ll = llegadas(cromos);
  const clubes = Object.entries(porClub).map(([id, lista]) => {
    const conseguidos = lista.filter((x) => mejor[x.futbolista]).length;
    // El cromo más reciente pegado en esta página (para ordenar por «Más recientes»).
    const reciente = Math.max(-1, ...lista.filter((x) => ll[x.futbolista]).map((x) => ll[x.futbolista].orden));
    return { id, ...escudoDe(catalogo, id), pais: catalogo.clubes[id]?.pais || null, total: lista.length, conseguidos, completo: conseguidos === lista.length, reciente };
  });
  const total = clubes.reduce((s, c) => s + c.total, 0);
  const conseguidos = clubes.reduce((s, c) => s + c.conseguidos, 0);
  return {
    total, conseguidos,
    cromosDistintos: Object.keys(mejor).length,
    totalFutbolistas: Object.keys(catalogo.futbolistas).length,
    clubes: clubes.sort((a, b) => (b.conseguidos / b.total) - (a.conseguidos / a.total) || a.nombre.localeCompare(b.nombre)),
  };
}

export function paginaClub(catalogo, cromos, clubId) {
  const lista = huecos(catalogo)[clubId];
  if (!lista) return null;
  const mejor = mejoresCromos(cromos);
  const casillas = lista.map((x, i) => (mejor[x.futbolista]
    ? { numero: i + 1, cromo: cromoVista(catalogo, mejor[x.futbolista], clubId) }
    : { numero: i + 1, posicion: x.posicion, epoca: epoca(x.desde) }));
  const conseguidos = casillas.filter((c) => c.cromo).length;
  return { id: clubId, ...escudoDe(catalogo, clubId), total: lista.length, conseguidos, completo: conseguidos === lista.length, casillas };
}

/** Ficha de un cromo: atributos, trayectoria resumida y en qué páginas está. */
export function detalleCromo(catalogo, cromos, futbolistaId) {
  const propios = cromos.filter((c) => c.jugador === futbolistaId);
  if (!propios.length) return null;
  const mejor = mejoresCromos(propios)[futbolistaId];
  const f = catalogo.futbolistas[futbolistaId];
  const primero = [...propios].sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)))[0];
  return {
    ...cromoVista(catalogo, mejor),
    conseguido: { fecha: primero.fecha, intentos: primero.intentos || null },
    copias: propios.length,
    trayectoria: clubesDelAlbum(f).map((t) => ({ club: t.club, escudo: escudoDe(catalogo, t.club) })),
    paginas: clubesDelAlbum(f).map((t) => ({ id: t.club, nombre: escudoDe(catalogo, t.club).nombre, escudo: escudoDe(catalogo, t.club) })),
  };
}

export function repetidos(catalogo, cromos) {
  const cuenta = {};
  for (const c of cromos) cuenta[c.jugador] = (cuenta[c.jugador] || 0) + 1;
  const mejor = mejoresCromos(cromos);
  return Object.entries(cuenta).filter(([, n]) => n > 1)
    .map(([id, n]) => ({ ...cromoVista(catalogo, mejor[id]), repetidos: n - 1 }))
    .sort((a, b) => b.repetidos - a.repetidos || a.nombre.localeCompare(b.nombre));
}

/** Páginas donde se pega un cromo recién ganado (para la animación de «¡Nuevo cromo!»). */
export function paginasDeCromo(catalogo, futbolistaId) {
  const f = catalogo.futbolistas[futbolistaId];
  return f ? clubesDelAlbum(f).map((t) => ({ id: t.club, nombre: escudoDe(catalogo, t.club).nombre, escudo: escudoDe(catalogo, t.club) })) : [];
}
